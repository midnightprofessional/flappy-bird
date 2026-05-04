const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;

const GRAVITY = 0.25;
const FLAP_FORCE = -5;
const PIPE_SPEED = 2;
const PIPE_WIDTH = 60;
const PIPE_GAP = 210;
const PIPE_INTERVAL = 120;
const BIRD_X = 80;
const BIRD_SIZE = 24;

let bird, pipes, score, frame, state;
let highScore = parseInt(localStorage.getItem('flappy-high-score') || '0', 10);

function init() {
  bird = { y: H / 2, vy: 0, rotation: 0 };
  pipes = [];
  score = 0;
  frame = 0;
  state = 'idle'; // idle | playing | dead
}

function flap() {
  if (state === 'dead') {
    init();
    return;
  }
  if (state === 'idle') state = 'playing';
  bird.vy = FLAP_FORCE;
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    flap();
  }
});

canvas.addEventListener('click', flap);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); flap(); }, { passive: false });

function spawnPipe() {
  const minTop = 80;
  const maxTop = H - PIPE_GAP - 80;
  const topH = Math.random() * (maxTop - minTop) + minTop;
  pipes.push({ x: W, topH, passed: false });
}

function checkCollision() {
  const bx = BIRD_X;
  const by = bird.y;
  const r = BIRD_SIZE / 2 - 3;

  if (by - r <= 0 || by + r >= H - 60) return true;

  for (const p of pipes) {
    const px = p.x;
    const pw = PIPE_WIDTH;
    if (bx + r > px && bx - r < px + pw) {
      if (by - r < p.topH || by + r > p.topH + PIPE_GAP) return true;
    }
  }
  return false;
}

function update() {
  if (state !== 'playing') return;

  frame++;

  bird.vy += GRAVITY;
  bird.y += bird.vy;
  bird.rotation = Math.min(Math.max(bird.vy * 3, -30), 90);

  if (frame % PIPE_INTERVAL === 0) spawnPipe();

  for (const p of pipes) {
    p.x -= PIPE_SPEED;
    if (!p.passed && p.x + PIPE_WIDTH < BIRD_X) {
      p.passed = true;
      score++;
    }
  }

  pipes = pipes.filter(p => p.x + PIPE_WIDTH > 0);

  if (checkCollision()) {
    state = 'dead';
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('flappy-high-score', highScore);
    }
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#FFF0BE');
  sky.addColorStop(1, '#FFD6A6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // clouds (static decorative)
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  drawCloud(60, 80, 40);
  drawCloud(220, 50, 55);
  drawCloud(330, 100, 35);

  // ground
  ctx.fillStyle = '#FFB399';
  ctx.fillRect(0, H - 60, W, 60);
  ctx.fillStyle = '#FF9A86';
  ctx.fillRect(0, H - 60, W, 15);
}

function drawCloud(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.8, y - r * 0.3, r * 0.7, 0, Math.PI * 2);
  ctx.arc(x + r * 1.5, y, r * 0.85, 0, Math.PI * 2);
  ctx.fill();
}

function drawPipes() {
  for (const p of pipes) {
    const capW = PIPE_WIDTH + 10;
    const capH = 20;
    const capX = p.x - 5;

    // top pipe body
    const topGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
    topGrad.addColorStop(0, '#FF9A86');
    topGrad.addColorStop(0.4, '#FFB399');
    topGrad.addColorStop(1, '#e8806e');
    ctx.fillStyle = topGrad;
    ctx.fillRect(p.x, 0, PIPE_WIDTH, p.topH);

    // top pipe cap
    ctx.fillRect(capX, p.topH - capH, capW, capH);

    // bottom pipe body
    const botY = p.topH + PIPE_GAP;
    ctx.fillStyle = topGrad;
    ctx.fillRect(p.x, botY, PIPE_WIDTH, H - botY);

    // bottom pipe cap
    ctx.fillRect(capX, botY, capW, capH);

    // pipe shine
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(p.x + 6, 0, 10, p.topH - capH);
    ctx.fillRect(p.x + 6, botY + capH, 10, H - botY - capH);
  }
}

function drawBird() {
  const wingOffset = state === 'playing' ? Math.sin(frame * 0.35) * 6 : 0;

  ctx.save();
  ctx.translate(BIRD_X, bird.y);
  ctx.rotate((bird.rotation * Math.PI) / 180);

  // wing (behind body, animated)
  ctx.fillStyle = '#FF9A86';
  ctx.beginPath();
  ctx.ellipse(-2, wingOffset, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // body
  ctx.fillStyle = '#FFD6A6';
  ctx.beginPath();
  ctx.ellipse(0, 0, BIRD_SIZE / 2, BIRD_SIZE / 2 - 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // belly
  ctx.fillStyle = '#FFB399';
  ctx.beginPath();
  ctx.ellipse(-4, 4, 10, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // eye
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.arc(6, -4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(7, -4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // beak
  ctx.fillStyle = '#FF9A86';
  ctx.beginPath();
  ctx.moveTo(10, -1);
  ctx.lineTo(18, 1);
  ctx.lineTo(10, 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawScore() {
  ctx.fillStyle = 'white';
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3;
  ctx.font = 'bold 40px Arial';
  ctx.textAlign = 'center';
  ctx.strokeText(score, W / 2, 60);
  ctx.fillText(score, W / 2, 60);
}

function drawOverlay() {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';

  if (state === 'idle') {
    ctx.fillStyle = 'white';
    ctx.font = 'bold 48px Arial';
    ctx.fillText('Flappy Bird', W / 2, H / 2 - 60);
    if (highScore > 0) {
      ctx.font = 'bold 24px Arial';
      const label = 'Best: ';
      const value = String(highScore);
      const totalW = ctx.measureText(label + value).width;
      const startX = W / 2 - totalW / 2;
      ctx.fillStyle = 'white';
      ctx.textAlign = 'left';
      ctx.fillText(label, startX, H / 2 - 15);
      ctx.fillStyle = '#FF9A86';
      ctx.fillText(value, startX + ctx.measureText(label).width, H / 2 - 15);
      ctx.textAlign = 'center';
    }
    ctx.fillStyle = 'white';
    ctx.font = '22px Arial';
    ctx.fillText('Press Space / Click to start', W / 2, H / 2 + 20);
  } else if (state === 'dead') {
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 48px Arial';
    ctx.fillText('Game Over', W / 2, H / 2 - 80);

    ctx.fillStyle = 'white';
    ctx.font = 'bold 28px Arial';
    ctx.fillText(`Score: ${score}`, W / 2, H / 2 - 30);
    ctx.fillText(`Best: ${highScore}`, W / 2, H / 2 + 10);

    ctx.font = '22px Arial';
    ctx.fillStyle = '#ddd';
    ctx.fillText('Press Space / Click to retry', W / 2, H / 2 + 60);
  }
}

function draw() {
  drawBackground();
  drawPipes();
  drawBird();
  if (state === 'playing') drawScore();
  if (state !== 'playing') drawOverlay();
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

if (new URLSearchParams(location.search).get('test') === '1') {
  window.__game = {
    snapshot: () => ({ state, score, highScore, frame, bird: { ...bird }, pipes: pipes.map(p => ({ ...p })) }),
    flap,
    reset: init,
  };
}

init();
loop();
