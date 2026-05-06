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

  test('ArrowUp key triggers flap from idle', async ({ page }) => {
    await goto(page);
    await page.locator('#canvas').focus();
    await page.keyboard.press('ArrowUp');
    const s = await snap(page);
    expect(s.state).toBe('playing');
    expect(s.bird.vy).toBeLessThan(0);
  });

  test('canvas click transitions idle to playing', async ({ page }) => {
    await goto(page);
    await page.locator('#canvas').click();
    const s = await snap(page);
    expect(s.state).toBe('playing');
    expect(s.bird.vy).toBeLessThan(0);
  });

  test('canvas click on dead resets to idle', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    await page.waitForFunction(() => window.__game.snapshot().state === 'dead', null, { timeout: 10000 });
    await page.locator('#canvas').click();
    const s = await snap(page);
    expect(s.state).toBe('idle');
    expect(s.score).toBe(0);
    expect(s.pipes).toEqual([]);
  });

  test('bird rotation is negative (nose-up) immediately after flap', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    const s = await snap(page);
    expect(s.bird.rotation).toBeLessThan(0);
  });

  test('bird rotation becomes positive (nose-down) after falling for 500ms', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    await page.waitForTimeout(500);
    const s = await snap(page);
    expect(s.state).toBe('playing');
    expect(s.bird.rotation).toBeGreaterThan(0);
  });

  test('pipes appear in game state during play', async ({ page }) => {
    await goto(page);
    // Flap repeatedly to keep the bird alive until the first pipe spawns (~120 frames @ 60fps)
    await page.evaluate(() => {
      window.__game.flap();
      window.__keepFlapping = setInterval(() => window.__game.flap(), 300);
    });
    await page.waitForFunction(
      () => window.__game.snapshot().pipes.length > 0,
      null,
      { timeout: 8000 }
    );
    await page.evaluate(() => clearInterval(window.__keepFlapping));
    const s = await snap(page);
    expect(s.pipes.length).toBeGreaterThan(0);
    expect(s.pipes[0]).toMatchObject({
      x: expect.any(Number),
      topH: expect.any(Number),
      passed: expect.any(Boolean),
    });
  });

  test('spawned pipe topH is within valid bounds', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => {
      window.__game.flap();
      window.__keepFlapping = setInterval(() => window.__game.flap(), 300);
    });
    await page.waitForFunction(
      () => window.__game.snapshot().pipes.length > 0,
      null,
      { timeout: 8000 }
    );
    await page.evaluate(() => clearInterval(window.__keepFlapping));
    const s = await snap(page);
    const topH = s.pipes[0].topH;
    expect(topH).toBeGreaterThanOrEqual(80);    // PIPE_MIN_TOP
    expect(topH).toBeLessThanOrEqual(310);       // H - PIPE_GAP - PIPE_EDGE_PAD = 600-210-80
  });

  test('frame counter increments during play and is static in idle', async ({ page }) => {
    await goto(page);
    const idleBefore = await snap(page);
    await page.waitForTimeout(300);
    const idleAfter = await snap(page);
    expect(idleAfter.frame).toBe(0);
    expect(idleAfter.frame).toBe(idleBefore.frame);

    await page.evaluate(() => window.__game.flap());
    const playBefore = await snap(page);
    await page.waitForTimeout(500);
    const playAfter = await snap(page);
    expect(playAfter.frame).toBeGreaterThan(playBefore.frame);
  });

  test('reset() API returns game to clean idle state mid-play', async ({ page }) => {
    await goto(page);
    await page.evaluate(() => window.__game.flap());
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__game.reset());
    const s = await snap(page);
    expect(s.state).toBe('idle');
    expect(s.score).toBe(0);
    expect(s.frame).toBe(0);
    expect(s.pipes).toEqual([]);
    expect(s.bird.vy).toBe(0);
  });
});
