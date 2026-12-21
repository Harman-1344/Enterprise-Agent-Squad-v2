import { test, expect } from '@playwright/test';
import fs from 'fs';

test('submit form advances stages and export downloads Markdown', async ({ page }) => {
  await page.goto('/');

  await page.locator('input[placeholder="e.g. NVIDIA, AMD, Intel"]').fill('NVIDIA, AMD');
  await page.locator('input[placeholder="e.g. GPU market"]').fill('GPU market');
  await page.getByRole('button', { name: /start research/i }).click();

  await expect(page.getByTestId('research-stage')).toHaveText('complete');
  await expect(page.getByRole('button', { name: /export/i })).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /export/i }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  const text = downloadPath ? fs.readFileSync(downloadPath, 'utf-8') : '';
  expect(text).toContain('Research Report');
});
