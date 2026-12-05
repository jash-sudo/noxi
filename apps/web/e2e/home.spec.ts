import { expect, test } from '@playwright/test';

test('home page shows seeded worlds and community navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /your next favorite world/i })).toBeVisible();
  await expect(page.getByText('Featured worlds')).toBeVisible();
  await expect(page.getByRole('link', { name: /welcome hall/i }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Catalog' })).toBeVisible();
});
