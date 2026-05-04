import { test, expect } from '@playwright/test';

const goto = async (page) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => !!window.__game);
};
const snap = (page) => page.evaluate(() => window.__game.snapshot());

test.describe('Flappy Bird (gray-box via window.__game)', () => {
  test('starts in idle with no pipes and zero score', async ({ page }) => {
    await goto(page);
    const s = await snap(page);
    expect(s.state).toBe('idle');
    expect(s.score).toBe(0);
    expect(s.pipes).toEqual([]);
  });

  test('Space transitions idle -> playing with upward velocity', async ({ page }) => {
    await goto(page);
    await page.locator('#canvas').focus();
    await page.keyboard.press('Space');
    const s = await snap(page);
    expect(s.state).toBe('playing');
    expect(s.bird.vy).toBeLessThan(0);
  });

  test('gravity pulls the bird down over time', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    const before = await snap(page);
    await page.waitForTimeout(500);
    const after = await snap(page);
    expect(after.bird.y).toBeGreaterThan(before.bird.y);
    expect(after.bird.vy).toBeGreaterThan(0);
  });

  test('mid-play flap re-applies upward velocity', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => {
      window.__game.flap();
      return window.__game.snapshot();
    });
    expect(s.state).toBe('playing');
    expect(s.bird.vy).toBe(-5);
  });

  test('bird falling into the ground transitions to dead', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    await page.waitForFunction(() => window.__game.snapshot().state === 'dead', null, { timeout: 10000 });
    const s = await snap(page);
    expect(s.state).toBe('dead');
  });

  test('Space on dead resets to a fresh idle state', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    await page.waitForFunction(() => window.__game.snapshot().state === 'dead', null, { timeout: 10000 });

    await page.locator('#canvas').focus();
    await page.keyboard.press('Space');
    const s = await snap(page);
    expect(s.state).toBe('idle');
    expect(s.score).toBe(0);
    expect(s.pipes).toEqual([]);
  });

  test('high score persists across reload', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => localStorage.setItem('flappy-high-score', '42'));
    await page.reload();
    await page.waitForFunction(() => !!window.__game);
    const s = await snap(page);
    expect(s.highScore).toBe(42);
  });
});
