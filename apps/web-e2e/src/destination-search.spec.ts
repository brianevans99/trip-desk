import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockApi } from './support/mock-api';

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
});
