import { test, expect } from '@playwright/test';
import { mockApi, overrideOperation } from './support/mock-api';
import { expectNoA11yViolations } from './support/axe';

test.describe('Browsing destinations', () => {
  test('opens a featured destination from its card and returns home from the logo', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Destinations' })).toHaveAttribute('aria-current', 'page');

    await page.getByRole('link', { name: 'Lisbon, Portugal' }).click();

    await expect(page).toHaveURL(/\/destinations\/lisbon$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Lisbon, Portugal' })).toBeVisible();
    await expect(page.getByText('Belém Tower')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Wikivoyage' })).toBeVisible();
    // Destinations only matches the home page exactly.
    await expect(page.getByRole('link', { name: 'Destinations' })).not.toHaveAttribute('aria-current', 'page');

    await page.getByRole('link', { name: 'Trip Desk' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Destinations' })).toBeVisible();
  });

  test('says when a destination does not exist and links back home', async ({ page }) => {
    await mockApi(page);
    await page.goto('/destinations/nowhere');

    await expect(page.getByText('Destination not found.')).toBeVisible();
    await page.getByRole('link', { name: 'Back to all destinations' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('shows an error when featured destinations fail to load', async ({ page }) => {
    await mockApi(page);
    await overrideOperation(page, 'Destinations', { data: null, errors: [{ message: 'Upstream down' }] });
    await page.goto('/');

    await expect(page.getByRole('alert')).toHaveText("We couldn't load destinations. Please try again.");
    // Search still works without the featured list.
    await expect(page.getByRole('combobox', { name: 'Search destinations' })).toBeEnabled();
  });

  test('shows an error when a destination fails to load', async ({ page }) => {
    await mockApi(page);
    await overrideOperation(page, 'Destination', { data: null, errors: [{ message: 'Upstream down' }] });
    await page.goto('/destinations/lisbon');

    await expect(page.getByRole('alert')).toHaveText("We couldn't load this destination. Please try again.");
  });
});

test.describe('Mobile menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('opens from the menu button and closes after choosing a page', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Open main menu' });
    const itineraries = page.getByRole('link', { name: 'Itineraries' });

    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(itineraries).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(itineraries).toBeVisible();
    await expectNoA11yViolations(page);

    await itineraries.click();
    await expect(page).toHaveURL(/\/itineraries$/);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(itineraries).toBeHidden();
  });
});
