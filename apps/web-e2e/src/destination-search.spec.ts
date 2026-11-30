import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockApi, overrideOperation } from './support/mock-api';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test.describe('Destination search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('types lis, lists Lisbon, and keyboard-selects through to the detail page', async ({ page }) => {
    const input = page.getByRole('combobox', { name: 'Search destinations' });
    await input.fill('lis');

    const lisbon = page.getByRole('option', { name: 'Lisbon, Portugal' });
    await expect(lisbon).toBeVisible();
    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Featured' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const summary = results.violations.map(
      (v) => `${v.id}: ${v.help} (${v.nodes.length} element${v.nodes.length === 1 ? '' : 's'})`,
    );
    expect(summary).toEqual([]);

    await input.press('ArrowDown');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/destinations\/lisbon$/);
    await expect(page.getByRole('heading', { level: 1, name: /Lisbon/ })).toBeVisible();
  });

  test('opens a result with the mouse', async ({ page }) => {
    await page.getByRole('combobox', { name: 'Search destinations' }).fill('lis');
    await page.getByRole('option', { name: 'Lisbon, Portugal' }).click();

    await expect(page).toHaveURL(/\/destinations\/lisbon$/);
    await expect(page.getByRole('heading', { level: 1, name: /Lisbon/ })).toBeVisible();
  });

  test('waits for two characters before searching', async ({ page }) => {
    const input = page.getByRole('combobox', { name: 'Search destinations' });
    await input.fill('l');

    // Longer than the 300ms debounce, so a search would have started by now.
    await page.waitForTimeout(500);
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });

  test('says when nothing matches', async ({ page }) => {
    const input = page.getByRole('combobox', { name: 'Search destinations' });
    await input.fill('zz');

    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('No destinations found.').first()).toBeVisible();
    await expect(page.getByRole('option')).toHaveCount(0);
  });

  test('closes the results with Escape and keeps the typed text', async ({ page }) => {
    const input = page.getByRole('combobox', { name: 'Search destinations' });
    await input.fill('lis');
    await expect(page.getByRole('listbox')).toBeVisible();

    await input.press('Escape');

    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).toHaveValue('lis');
  });

  test('says when the search fails', async ({ page }) => {
    await overrideOperation(page, 'SearchDestinations', { data: null, errors: [{ message: 'Geoapify is down' }] });
    await page.getByRole('combobox', { name: 'Search destinations' }).fill('lis');

    await expect(page.getByText("We couldn't search destinations. Please try again.").first()).toBeVisible();
  });
});
