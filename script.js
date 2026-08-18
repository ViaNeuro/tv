const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#bestScore');
const livesEl = document.querySelector('#lives');
const overlay = document.querySelector('#overlay');
const overlayTitle = document.querySelector('#overlayTitle');
const overlayText = document.querySelector('#overlayText');
const startButton = document.querySelector('#startButton');

const keys = new Set();
const bestKey = 'cosmoDashBestScore';

let bestScore = Number(localStorage.getItem(bestKey) || 0);
let state;
let animationId;

bestEl.textContent = bestScore;

function resetGame() {
  state = {
    running: true,
    score: 0,
    lives: 3,
    speed: 3.2,
    player: { x: 110, y: canvas.height / 2, radius: 20, vx: 0, vy: 0, invulnerable: 0 },
    stars: Array.from({ length: 90 }, makeStar),
    hazards: [],
    crystals: [],
    hazardTimer: 0,
    crystalTimer: 0,
    lastTime: performance.now(),
  };
  updateHud();
}

function makeStar() {
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: Math.random() * 2 + 0.4,
    speed: Math.random() * 2 + 0.6,
  };
}

function startGame() {
  resetGame();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(loop);
}

function updateHud() {
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;
  bestEl.textContent = bestScore;
}

function loop(now) {
  const delta = Math.min((now - state.lastTime) / 16.67, 2);
  state.lastTime = now;
  update(delta);
  draw();
  if (state.running) animationId = requestAnimationFrame(loop);
}

function update(delta) {
  moveStars(delta);
  movePlayer(delta);
  spawnObjects(delta);
  moveObjects(delta);
  checkCollisions();
  state.speed += 0.0015 * delta;
}

function moveStars(delta) {
  for (const star of state.stars) {
    star.x -= (star.speed + state.speed * 0.18) * delta;
    if (star.x < 0) Object.assign(star, makeStar(), { x: canvas.width });
  }
}

function movePlayer(delta) {
  const player = state.player;
  const thrust = 0.78;
  const friction = 0.88;
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');

  player.vx += (right - left) * thrust * delta;
  player.vy += (down - up) * thrust * delta;
  player.vx *= friction;
  player.vy *= friction;
  player.x = clamp(player.x + player.vx * delta, player.radius, canvas.width * 0.72);
  player.y = clamp(player.y + player.vy * delta, player.radius, canvas.height - player.radius);
  player.invulnerable = Math.max(0, player.invulnerable - delta);
}

function spawnObjects(delta) {
  state.hazardTimer -= delta;
  state.crystalTimer -= delta;
  if (state.hazardTimer <= 0) {
    state.hazards.push({ x: canvas.width + 40, y: rand(40, canvas.height - 40), radius: rand(18, 34), spin: rand(-0.08, 0.08) });
    state.hazardTimer = Math.max(18, 58 - state.speed * 4) * rand(0.65, 1.1);
  }
  if (state.crystalTimer <= 0) {
    state.crystals.push({ x: canvas.width + 30, y: rand(36, canvas.height - 36), radius: 15, pulse: 0 });
    state.crystalTimer = rand(75, 120);
  }
}

function moveObjects(delta) {
  for (const hazard of state.hazards) hazard.x -= state.speed * 2.05 * delta;
  for (const crystal of state.crystals) {
    crystal.x -= state.speed * 1.65 * delta;
    crystal.pulse += 0.12 * delta;
  }
  state.hazards = state.hazards.filter((hazard) => hazard.x > -80);
  state.crystals = state.crystals.filter((crystal) => crystal.x > -60);
}

function checkCollisions() {
  const player = state.player;
  state.crystals = state.crystals.filter((crystal) => {
    if (distance(player, crystal) < player.radius + crystal.radius) {
      state.score += 10;
      bestScore = Math.max(bestScore, state.score);
      localStorage.setItem(bestKey, bestScore);
      updateHud();
      return false;
    }
    return true;
  });

  if (player.invulnerable > 0) return;
  for (const hazard of state.hazards) {
    if (distance(player, hazard) < player.radius + hazard.radius * 0.82) {
      state.lives -= 1;
      player.invulnerable = 80;
      updateHud();
      if (state.lives <= 0) endGame();
      break;
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawSpace();
  drawCrystals();
  drawHazards();
  drawPlayer();
}

function drawSpace() {
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#070915');
  gradient.addColorStop(1, '#130d2c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255,255,255,.82)';
  for (const star of state.stars) {
    ctx.globalAlpha = Math.min(1, star.size / 2);
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  const p = state.player;
  if (p.invulnerable > 0 && Math.floor(p.invulnerable / 6) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = '#55f4ff';
  ctx.shadowColor = '#55f4ff';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-18, -17);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-18, 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.moveTo(-19, -8);
  ctx.lineTo(-36 - Math.random() * 10, 0);
  ctx.lineTo(-19, 8);
  ctx.fill();
  ctx.restore();
}

function drawHazards() {
  for (const hazard of state.hazards) {
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(hazard.x * hazard.spin);
    ctx.fillStyle = '#ff4f69';
    ctx.shadowColor = '#ff4f69';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let i = 0; i < 9; i += 1) {
      const angle = (Math.PI * 2 * i) / 9;
      const radius = hazard.radius * (i % 2 ? 0.72 : 1);
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawCrystals() {
  for (const crystal of state.crystals) {
    const radius = crystal.radius + Math.sin(crystal.pulse) * 3;
    ctx.save();
    ctx.translate(crystal.x, crystal.y);
    ctx.fillStyle = '#55f4ff';
    ctx.shadowColor = '#55f4ff';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function endGame() {
  state.running = false;
  overlayTitle.textContent = 'Игра окончена';
  overlayText.textContent = `Ты набрал ${state.score} очков. Рекорд: ${bestScore}. Нажми Space, чтобы попробовать снова.`;
  startButton.textContent = 'Играть снова';
  overlay.classList.remove('hidden');
}

function clamp(value, min, max) { return Math.min(Math.max(value, min), max); }
function rand(min, max) { return Math.random() * (max - min) + min; }
function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  if (event.code === 'Space' && (!state || !state.running)) startGame();
  keys.add(event.code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
startButton.addEventListener('click', startGame);

resetGame();
draw();
