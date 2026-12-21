import { test, expect } from '@playwright/test';

test('hero renders headline and both CTAs', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Market intelligence from your agent squad' })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start free' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'See a sample' })).toBeVisible();
});

test('carousel Researcher accessible button is present and clickable', async ({
  page,
}) => {
  await page.goto('/');
  const researcher = page.getByRole('button', { name: 'Researcher' });
  await expect(researcher).toBeVisible();
  await researcher.click();
  // No crash: heading still present after interaction
  await expect(
    page.getByRole('heading', { name: 'Market intelligence from your agent squad' })
  ).toBeVisible();
});

test('clicking Researcher pre-fills the form competitors field', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Researcher' }).click();
  await expect(
    page.locator('input[placeholder="e.g. NVIDIA, AMD, Intel"]')
  ).toHaveValue('Researcher');
});
