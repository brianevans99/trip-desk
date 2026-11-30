import { createHash } from 'node:crypto';
import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockApi } from './support/mock-api';
import { expectNoA11yViolations } from './support/axe';

// Stand in for GitHub's consent screen so the redirect can be inspected without leaving the test.
async function stubGitHub(page: Page) {
  await page.route('https://github.com/login/oauth/authorize**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>GitHub</title>' }),
  );
}

// Click "Sign in with GitHub" and return the authorize URL the app sent the browser to.
async function startSignIn(page: Page) {
  await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
  await page.waitForURL(/^https:\/\/github\.com\/login\/oauth\/authorize/);
  return new URL(page.url());
}

test.describe('Signing in with GitHub', () => {
  test('completes the PKCE round trip and lands on the visitor’s itineraries', async ({ page }) => {
    const api = await mockApi(page);
    await stubGitHub(page);
    await page.goto('/itineraries');
    await expect(page.getByRole('alert')).toHaveText('Sign in to see your itineraries.');

    const authorize = await startSignIn(page);
    const params = authorize.searchParams;
    expect(params.get('redirect_uri')).toMatch(/^http:\/\/localhost:\d+\/auth\/callback$/);
    expect(params.get('scope')).toBe('read:user');
    expect(params.get('code_challenge_method')).toBe('S256');
    const state = params.get('state') ?? '';
    const challenge = params.get('code_challenge') ?? '';
    expect(state).not.toBe('');
    expect(challenge).not.toBe('');

    // GitHub sends the visitor back with a one-time code and the same state.
    await page.goto(`/auth/callback?code=gh-code&state=${encodeURIComponent(state)}`);

    await expect(page).toHaveURL(/\/itineraries$/);
    await expect(page.getByText('tester')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Lisbon weekend' })).toBeVisible();

    // The app sent the verifier whose hash it gave GitHub, which is what makes PKCE work.
    expect(api.authRequests).toHaveLength(1);
    const { code, codeVerifier = '' } = api.authRequests[0];
    expect(code).toBe('gh-code');
    expect(createHash('sha256').update(codeVerifier).digest('base64url')).toBe(challenge);
  });

  test('refuses a callback whose state does not match', async ({ page }) => {
    const api = await mockApi(page);
    await stubGitHub(page);
    await page.goto('/');
    await startSignIn(page);

    await page.goto('/auth/callback?code=gh-code&state=forged');

    await expect(page.getByRole('status')).toHaveText('Sign-in was interrupted. Please try again.');
    expect(api.authRequests).toHaveLength(0);
    await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('refuses a callback that was not started from this browser', async ({ page }) => {
    const api = await mockApi(page);
    await page.goto('/auth/callback?code=gh-code&state=anything');

    await expect(page.getByRole('status')).toHaveText('Sign-in was interrupted. Please try again.');
    expect(api.authRequests).toHaveLength(0);
  });

  test('says so when the API rejects the code', async ({ page }) => {
    await mockApi(page);
    await stubGitHub(page);
    // Registered after mockApi, so it wins.
    await page.route('**/api/auth/github', (route) => route.fulfill({ status: 401, json: { message: 'Bad code' } }));
    await page.goto('/');
    const state = (await startSignIn(page)).searchParams.get('state') ?? '';

    await page.goto(`/auth/callback?code=gh-code&state=${encodeURIComponent(state)}`);

    await expect(page.getByRole('status')).toHaveText('GitHub sign-in failed. Please try again.');
    await expect(page).toHaveURL(/\/auth\/callback/);
  });
});

test.describe('Signing out', () => {
  test('ends the session and hides private data', async ({ page }) => {
    const api = await mockApi(page, { signedIn: true });
    await page.goto('/itineraries');
    await expect(page.getByText('tester')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Lisbon weekend' })).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();

    await expect(page.getByRole('button', { name: 'Sign in with GitHub' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveText('Sign in to see your itineraries.');
    await expect(page.getByText('Lisbon weekend')).toHaveCount(0);
    expect(api.signedIn).toBe(false);
  });
});
