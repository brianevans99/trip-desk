import { test, expect } from '@playwright/test';
import { mockApi, overrideOperation } from './support/mock-api';
import { expectNoA11yViolations } from './support/axe';

// Date ranges are formatted with the browser's locale.
test.use({ locale: 'en-US' });

test.describe('Managing itineraries (signed in)', () => {
  test('creates an itinerary with dates, then deletes it', async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.goto('/itineraries');
    await expect(page.getByRole('heading', { level: 2, name: 'Lisbon weekend' })).toBeVisible();

    await page.getByLabel('Itinerary name').fill('  Porto trip  ');
    await page.getByLabel('Start date').fill('2026-12-10');
    await expect(page.getByLabel('End date')).toHaveAttribute('min', '2026-12-10');
    await page.getByLabel('End date').fill('2026-12-17');
    await page.getByRole('button', { name: 'Create' }).click();

    const porto = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Porto trip' }) });
    await expect(porto).toBeVisible();
    await expect(porto.getByText('Dec 10, 2026 – Dec 17, 2026')).toBeVisible();
    await expect(porto.getByText('No destinations yet.')).toBeVisible();
    await expect(page.getByLabel('Itinerary name')).toHaveValue('');
    await expectNoA11yViolations(page);

    await page.getByRole('button', { name: 'Delete itinerary Porto trip' }).click();

    await expect(page.getByText('Deleted itinerary.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Porto trip' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Lisbon weekend' })).toBeVisible();
  });

  test('ignores a blank name', async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.goto('/itineraries');
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);

    await page.getByLabel('Itinerary name').fill('   ');
    await page.getByRole('button', { name: 'Create' }).click();

    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
  });

  test('saves a destination from its page, opens it from the itinerary, and removes it', async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.goto('/destinations/lisbon');

    await page.getByLabel('Save to').selectOption({ label: 'Lisbon weekend' });
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved Lisbon to Lisbon weekend.')).toBeVisible();

    await page.getByRole('link', { name: 'Itineraries' }).click();
    const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Lisbon weekend' }) });
    await expect(card.getByRole('img', { name: 'Sample photo 1' })).toBeVisible();
    await expectNoA11yViolations(page);

    await card.getByRole('link', { name: 'Lisbon' }).click();
    await expect(page).toHaveURL(/\/destinations\/lisbon$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Lisbon, Portugal' })).toBeVisible();

    await page.goBack();
    await page.getByRole('button', { name: 'Remove Lisbon from Lisbon weekend' }).click();
    await expect(card.getByText('No destinations yet.')).toBeVisible();
    await expect(card.getByRole('link', { name: 'Lisbon' })).toHaveCount(0);
  });

  test('sends a visitor with no itineraries to create one, then lets them save', async ({ page }) => {
    await mockApi(page, { signedIn: true, itineraries: 'none' });
    await page.goto('/destinations/lisbon');

    await page.getByRole('link', { name: 'Create an itinerary' }).click();
    await expect(page).toHaveURL(/\/itineraries$/);
    await page.getByLabel('Itinerary name').fill('Lisbon weekend');
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Lisbon weekend' })).toBeVisible();

    // Back on the destination, the new itinerary is offered rather than the stale empty list.
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Lisbon, Portugal' })).toBeVisible();
    await page.getByLabel('Save to').selectOption({ label: 'Lisbon weekend' });
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved Lisbon to Lisbon weekend.')).toBeVisible();
  });

  test('shows a general error when itineraries fail to load', async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await overrideOperation(page, 'Itineraries', { data: null, errors: [{ message: 'Database is down' }] });
    await page.goto('/itineraries');

    await expect(page.getByRole('alert')).toHaveText('Something went wrong loading your itineraries. Please try again.');
  });
});
