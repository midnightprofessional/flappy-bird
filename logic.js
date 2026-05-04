export const CONSTANTS = {
  W: 400,
  H: 600,
  GRAVITY: 0.25,
  FLAP_FORCE: -5,
  PIPE_SPEED: 2,
  PIPE_WIDTH: 60,
  PIPE_GAP: 210,
  PIPE_INTERVAL: 120,
  BIRD_X: 80,
  BIRD_SIZE: 24,
  GROUND_H: 60,
  PIPE_MIN_TOP: 80,
  PIPE_EDGE_PAD: 80,
};

export function createState(C = CONSTANTS) {
  return {
    bird: { y: C.H / 2, vy: 0, rotation: 0 },
    pipes: [],
    score: 0,
    frame: 0,
    state: 'idle',
  };
}

export function flap(s, C = CONSTANTS) {
  if (s.state === 'dead') return createState(C);
  if (s.state === 'idle') s.state = 'playing';
  s.bird.vy = C.FLAP_FORCE;
  return s;
}

export function spawnPipe(s, rng = Math.random, C = CONSTANTS) {
  const minTop = C.PIPE_MIN_TOP;
  const maxTop = C.H - C.PIPE_GAP - C.PIPE_EDGE_PAD;
  const topH = rng() * (maxTop - minTop) + minTop;
  s.pipes.push({ x: C.W, topH, passed: false });
  return s;
}

export function checkCollision(s, C = CONSTANTS) {
  const bx = C.BIRD_X;
  const by = s.bird.y;
  const r = C.BIRD_SIZE / 2 - 3;

  if (by - r <= 0 || by + r >= C.H - C.GROUND_H) return true;

  for (const p of s.pipes) {
    if (bx + r > p.x && bx - r < p.x + C.PIPE_WIDTH) {
      if (by - r < p.topH || by + r > p.topH + C.PIPE_GAP) return true;
    }
  }
  return false;
}

export function update(s, rng = Math.random, C = CONSTANTS) {
  if (s.state !== 'playing') return s;

  s.frame++;
  s.bird.vy += C.GRAVITY;
  s.bird.y += s.bird.vy;
  s.bird.rotation = Math.min(Math.max(s.bird.vy * 3, -30), 90);

  if (s.frame % C.PIPE_INTERVAL === 0) spawnPipe(s, rng, C);

  for (const p of s.pipes) {
    p.x -= C.PIPE_SPEED;
    if (!p.passed && p.x + C.PIPE_WIDTH < C.BIRD_X) {
      p.passed = true;
      s.score++;
    }
  }

  s.pipes = s.pipes.filter(p => p.x + C.PIPE_WIDTH > 0);

  if (checkCollision(s, C)) s.state = 'dead';

  return s;
}
