import { test, expect } from '@playwright/test';

test('hero renders headline and both CTAs', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Market intelligence from your agent squad' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start free' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'See a sample' })).toBeVisible();
});
