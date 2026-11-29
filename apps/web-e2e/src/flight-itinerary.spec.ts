import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockApi } from './support/mock-api';
import { expectNoA11yViolations } from './support/axe';

async function searchFlights(page: Page) {
  await page.getByLabel('Date', { exact: true }).fill('2026-12-10');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText('2 flights found.')).toBeAttached();
}

test.describe('Flights on the destination page', () => {
  test('destination is prefilled from the airport code', async ({ page }) => {
    await mockApi(page);
    await page.goto('/destinations/lisbon');
    await expect(page.getByLabel('To (airport code)')).toHaveValue('LIS');
    await expect(page.getByText("We don't have an airport code")).toHaveCount(0);
  });

  test('destination is blank and editable when the city has no airport code', async ({ page }) => {
    await mockApi(page);
    await page.goto('/destinations/geo-place-123');
    const to = page.getByLabel('To (airport code)');
    await expect(to).toHaveValue('');
    await expect(to).toHaveAccessibleDescription(/don't have an airport code/);
    await to.fill('opo');
    await expect(to).toHaveValue('opo');
  });

  test('signed-out visitors see results and a sign-in prompt, not add controls', async ({ page }) => {
    await mockApi(page);
    await page.goto('/destinations/lisbon');
    await searchFlights(page);

    await expect(page.getByText('TAP Air Portugal · Nonstop')).toBeVisible();
    await expect(page.getByText('Delta Air Lines · 1 stop')).toBeVisible();
    await expect(page.getByRole('button', { name: /Add to itinerary/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Sign in with GitHub' }).last()).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('swaps From and To for a return trip', async ({ page }) => {
    await mockApi(page);
    await page.goto('/destinations/lisbon');
    const from = page.getByLabel('From (airport code)');
    const to = page.getByLabel('To (airport code)');
    await expect(from).toHaveValue('ATL');
    await expect(to).toHaveValue('LIS');

    await page.getByRole('button', { name: 'Swap From and To airports' }).click();
    await expect(from).toHaveValue('LIS');
    await expect(to).toHaveValue('ATL');
  });
});

test.describe('Saved flights (signed in)', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page, { signedIn: true });
  });

  test('adds a flight to an itinerary, shows it on the itineraries page, and removes it', async ({ page }) => {
    await page.goto('/destinations/lisbon');
    await searchFlights(page);

    // Add the one-stop offer (two segments) to the itinerary
    const picker = page.getByLabel('Itinerary for DL412 ATL → JFK → LIS');
    await picker.selectOption({ label: 'Lisbon weekend' });
    await page.getByRole('button', { name: 'Add to itinerary: DL412 ATL → JFK → LIS' }).click();

    await expect(page.getByText('Saved DL412 ATL → JFK → LIS to Lisbon weekend.')).toBeVisible();
    // Saved itineraries can't be picked twice for the same flight
    await expect(picker.getByRole('option', { name: 'Lisbon weekend (saved)' })).toBeDisabled();
    await expectNoA11yViolations(page);

    // It shows up on the itineraries page
    await page.getByRole('link', { name: 'Itineraries' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'My itineraries' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);

    const flight = page.getByRole('listitem').filter({ hasText: 'ATL → JFK → LIS · 1 stop' }).first();
    await expect(flight).toBeVisible();
    await expect(flight.getByText('Sample fare')).toBeVisible();
    await expect(flight.getByText('389.00 USD')).toBeVisible();
    await expect(flight.getByText('DL412')).toBeVisible();
    await expect(flight.getByText('DL124')).toBeVisible();
    await expectNoA11yViolations(page);

    // Remove it
    await page
      .getByRole('button', { name: 'Remove flight ATL → JFK → LIS on 2026-12-10 from Lisbon weekend' })
      .click();
    await expect(page.getByText('Removed flight ATL → JFK → LIS on 2026-12-10.')).toBeVisible();
    await expect(page.getByText('No flights yet.')).toBeVisible();
    await expect(page.getByText('ATL → JFK → LIS · 1 stop')).toHaveCount(0);
    await expectNoA11yViolations(page);
  });
});
