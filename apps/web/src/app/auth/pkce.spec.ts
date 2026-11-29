import { challengeFrom, randomString, startGitHubSignIn } from './pkce';

const BASE64URL = /^[A-Za-z0-9_-]+$/;

describe('randomString', () => {
  it('returns 43 base64url characters (32 random bytes, no padding)', () => {
    const value = randomString();
    expect(value).toHaveLength(43);
    expect(value).toMatch(BASE64URL);
  });

  it('returns a different value each time', () => {
    expect(randomString()).not.toBe(randomString());
  });
});

describe('challengeFrom', () => {
  it('matches the S256 example from RFC 7636 Appendix B', async () => {
    await expect(challengeFrom('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).resolves.toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });
});

describe('startGitHubSignIn', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    sessionStorage.clear();
    vi.stubEnv('VITE_GITHUB_CLIENT_ID', 'test-client-id');
    // jsdom can't navigate, so swap in a plain object we can read href back from.
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { origin: 'http://localhost:4200', href: 'http://localhost:4200/' },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  it('saves the verifier and state, then redirects to GitHub with a matching challenge', async () => {
    await startGitHubSignIn();

    const verifier = sessionStorage.getItem('pkce_verifier');
    const state = sessionStorage.getItem('oauth_state');
    expect(verifier).toMatch(BASE64URL);
    expect(state).toMatch(BASE64URL);
    expect(state).not.toBe(verifier);

    const url = new URL(window.location.href);
    expect(url.origin + url.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: 'test-client-id',
      redirect_uri: 'http://localhost:4200/auth/callback',
      scope: 'read:user',
      state,
      code_challenge: await challengeFrom(verifier ?? ''),
      code_challenge_method: 'S256',
    });
  });
});
