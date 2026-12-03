import { expect, test } from '@playwright/test';

test('walk, alter local history, and resume the correct timeline after reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await expect(page.getByRole('button', { name: 'Offer aid' })).toBeEnabled();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#location')).toContainText('9, 5');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#location')).toContainText('9, 5');
  await page.getByRole('button', { name: 'Fork' }).click();
  await expect(page.locator('#branch')).toHaveValue('t1');
  await page.getByRole('button', { name: 'Offer aid' }).click();
  await expect(page.locator('#history')).toContainText('help');
  for (let day = 90; day <= 270; day += 90) {
    await page.getByRole('button', { name: 'Wait 90 days' }).click();
    await expect(page.locator('#status')).toContainText(`Day ${day}`);
  }
  await expect(page.locator('#history')).toContainText('crisis averted');
  await page.reload();
  await expect(page.locator('#branch')).toHaveValue('t1');
  await expect(page.locator('#status')).toContainText('Day 270');
  await page.locator('#branch').selectOption('root');
  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('#branch')).toHaveValue('root');
  await expect(page.locator('#history')).toContainText('crisis');
  await expect(page.locator('#history')).not.toContainText('crisis averted');
});

test('a v0.1 browser save migrates on mobile and direction buttons work', async ({ page }) => {
  const { create, command } = await import('../../packages/simulation/index.ts');
  const legacy = command(create(), { type: 'train', days: 30 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(payload => {
    if (!localStorage.getItem('infinity-production-v1')) localStorage.setItem('infinity-production-v1', payload);
  }, JSON.stringify(legacy));
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('Imported the previous browser save');
  await expect(page.locator('#status')).toContainText('Soul XP 30');
  await page.getByRole('button', { name: 'Walk east' }).click();
  await expect(page.locator('#location')).toContainText('10, 6');
  await page.reload();
  await expect(page.locator('#location')).toContainText('10, 6');
});
