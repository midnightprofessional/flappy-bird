import { test, expect } from '@playwright/test';

test.describe('Flappy Bird (black-box)', () => {
  test('page loads with canvas and no console errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/Flappy Bird/i);

    const canvas = page.locator('#canvas');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('width', '400');
    await expect(canvas).toHaveAttribute('height', '600');

    expect(errors).toEqual([]);
  });

  test('canvas accepts Space without errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.locator('#canvas').focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(200);

    expect(errors).toEqual([]);
  });

  test('canvas accepts click without errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.locator('#canvas').click();
    await page.waitForTimeout(200);

    expect(errors).toEqual([]);
  });

  test('renders pixels (canvas is not blank)', async ({ page }) => {
    await page.goto('/');

    await page.waitForFunction(() => {
      const c = document.getElementById('canvas');
      const ctx = c.getContext('2d');
      const { data } = ctx.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] !== 0) return true;
      }
      return false;
    }, null, { timeout: 5000 });
  });

  test('survives a short play session (rapid input + idle)', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.locator('#canvas').focus();

    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Space');
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(2000);

    expect(errors).toEqual([]);
  });
});
