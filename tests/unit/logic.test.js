import { describe, it, expect } from 'vitest';
import {
  CONSTANTS as C,
  createState,
  flap,
  spawnPipe,
  checkCollision,
  update,
} from '../../logic.js';

const fixedRng = (v) => () => v;

describe('createState', () => {
  it('starts idle, centered, no pipes, zero score', () => {
    const s = createState();
    expect(s.state).toBe('idle');
    expect(s.bird).toEqual({ y: C.H / 2, vy: 0, rotation: 0 });
    expect(s.pipes).toEqual([]);
    expect(s.score).toBe(0);
    expect(s.frame).toBe(0);
  });
});

describe('flap', () => {
  it('idle -> playing and applies FLAP_FORCE', () => {
    const s = flap(createState());
    expect(s.state).toBe('playing');
    expect(s.bird.vy).toBe(C.FLAP_FORCE);
  });

  it('playing stays playing and resets vy upward', () => {
    const s = createState();
    s.state = 'playing';
    s.bird.vy = 4;
    flap(s);
    expect(s.state).toBe('playing');
    expect(s.bird.vy).toBe(C.FLAP_FORCE);
  });

  it('dead returns a fresh state', () => {
    const dead = createState();
    dead.state = 'dead';
    dead.score = 9;
    const fresh = flap(dead);
    expect(fresh.state).toBe('idle');
    expect(fresh.score).toBe(0);
  });
});

describe('update', () => {
  it('is a no-op when not playing', () => {
    const s = createState();
    const before = JSON.parse(JSON.stringify(s));
    update(s);
    expect(s).toEqual(before);
  });

  it('applies gravity to vy and y', () => {
    const s = flap(createState());
    const y0 = s.bird.y;
    const vy0 = s.bird.vy;
    update(s, fixedRng(0.5));
    expect(s.bird.vy).toBeCloseTo(vy0 + C.GRAVITY);
    expect(s.bird.y).toBeCloseTo(y0 + vy0 + C.GRAVITY);
  });

  it('spawns a pipe every PIPE_INTERVAL frames', () => {
    const s = flap(createState());
    for (let i = 0; i < C.PIPE_INTERVAL - 1; i++) {
      update(s, fixedRng(0.5));
      s.bird.y = C.H / 2;
      s.bird.vy = 0;
    }
    expect(s.pipes.length).toBe(0);
    update(s, fixedRng(0.5));
    expect(s.pipes.length).toBe(1);
  });

  it('increments score when a pipe passes the bird', () => {
    const s = createState();
    s.state = 'playing';
    s.pipes.push({ x: C.BIRD_X - C.PIPE_WIDTH + 1, topH: 100, passed: false });
    update(s, fixedRng(0.5));
    expect(s.pipes[0].passed).toBe(true);
    expect(s.score).toBe(1);
  });

  it('only scores once per pipe', () => {
    const s = createState();
    s.state = 'playing';
    s.pipes.push({ x: C.BIRD_X - C.PIPE_WIDTH - 10, topH: 100, passed: false });
    update(s, fixedRng(0.5));
    update(s, fixedRng(0.5));
    expect(s.score).toBe(1);
  });

  it('prunes pipes once fully off-screen', () => {
    const s = createState();
    s.state = 'playing';
    s.pipes.push({ x: -C.PIPE_WIDTH + 1, topH: 100, passed: true });
    update(s, fixedRng(0.5));
    expect(s.pipes).toEqual([]);
  });

  it('transitions to dead on collision', () => {
    const s = createState();
    s.state = 'playing';
    s.bird.y = C.H - C.GROUND_H - 1;
    s.bird.vy = 50;
    update(s, fixedRng(0.5));
    expect(s.state).toBe('dead');
  });
});

describe('checkCollision', () => {
  const playing = (overrides = {}) => ({ ...createState(), state: 'playing', ...overrides });

  it('ceiling collision', () => {
    const s = playing({ bird: { y: 0, vy: 0, rotation: 0 } });
    expect(checkCollision(s)).toBe(true);
  });

  it('ground collision', () => {
    const s = playing({ bird: { y: C.H - C.GROUND_H, vy: 0, rotation: 0 } });
    expect(checkCollision(s)).toBe(true);
  });

  it('safe in mid-air, no pipes', () => {
    const s = playing();
    expect(checkCollision(s)).toBe(false);
  });

  it('hits top pipe', () => {
    const s = playing({ bird: { y: 50, vy: 0, rotation: 0 } });
    s.pipes.push({ x: C.BIRD_X - 5, topH: 100, passed: false });
    expect(checkCollision(s)).toBe(true);
  });

  it('hits bottom pipe', () => {
    const s = playing({ bird: { y: 400, vy: 0, rotation: 0 } });
    s.pipes.push({ x: C.BIRD_X - 5, topH: 100, passed: false });
    expect(checkCollision(s)).toBe(true);
  });

  it('passes safely through the gap', () => {
    const topH = 150;
    const s = playing({ bird: { y: topH + C.PIPE_GAP / 2, vy: 0, rotation: 0 } });
    s.pipes.push({ x: C.BIRD_X - 5, topH, passed: false });
    expect(checkCollision(s)).toBe(false);
  });

  it('ignores pipes the bird is not horizontally overlapping', () => {
    const s = playing({ bird: { y: 50, vy: 0, rotation: 0 } });
    s.pipes.push({ x: C.BIRD_X + 200, topH: 100, passed: false });
    expect(checkCollision(s)).toBe(false);
  });
});

describe('spawnPipe', () => {
  it('spawns at the right edge with passed=false', () => {
    const s = createState();
    spawnPipe(s, fixedRng(0));
    expect(s.pipes[0].x).toBe(C.W);
    expect(s.pipes[0].passed).toBe(false);
  });

  it('topH stays within [minTop, maxTop] across the RNG range', () => {
    const minTop = C.PIPE_MIN_TOP;
    const maxTop = C.H - C.PIPE_GAP - C.PIPE_EDGE_PAD;
    for (const r of [0, 0.25, 0.5, 0.75, 0.999]) {
      const s = createState();
      spawnPipe(s, fixedRng(r));
      expect(s.pipes[0].topH).toBeGreaterThanOrEqual(minTop);
      expect(s.pipes[0].topH).toBeLessThanOrEqual(maxTop);
    }
  });
});
