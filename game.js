
function drawFruit(f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#201744';
  ctx.fillStyle = f.color;

  if (f.bomb) {
    // Bomb drawing
    ctx.beginPath();
    ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Fuse
    ctx.beginPath();
    ctx.moveTo(0, -f.radius);
    ctx.quadraticCurveTo(10, -f.radius - 15, 20, -f.radius - 10);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f7c23c';
    ctx.stroke();
    // Spark
    ctx.fillStyle = '#f7c23c';
    ctx.beginPath();
    ctx.arc(20, -f.radius - 10, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Fruit drawing
    ctx.beginPath();
    ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner detail / highlight / leaf
    ctx.fillStyle = '#fff1d2';
    ctx.beginPath();
    ctx.arc(-f.radius * 0.3, -f.radius * 0.3, f.radius * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Leaf on top
    ctx.fillStyle = '#2ed573';
    ctx.beginPath();
    ctx.ellipse(0, -f.radius - 4, 8, 14, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}


const menuOverlay = document.getElementById('menu-overlay');
const scoresOverlay = document.getElementById('scores-overlay');
const btnPlay = document.getElementById('btn-play');
const btnScores = document.getElementById('btn-scores');
const btnBackMenu = document.getElementById('btn-back-menu');
const bestScoreDisplay = document.getElementById('best-score-display');

let gameState = 'MENU'; // MENU, PLAYING, SCORES, GAMEOVER

btnPlay.addEventListener('click', () => {
  menuOverlay.classList.remove('show');
  scoresOverlay.classList.remove('show');
  gameState = 'PLAYING';
  reset();
});

btnScores.addEventListener('click', () => {
  const best = localStorage.getItem('fruitninja_best') || 0;
  bestScoreDisplay.textContent = best;
  menuOverlay.classList.remove('show');
  scoresOverlay.classList.add('show');
  gameState = 'SCORES';
});

btnBackMenu.addEventListener('click', () => {
  scoresOverlay.classList.remove('show');
  menuOverlay.classList.add('show');
  gameState = 'MENU';
});

/* ============================================================
   Corta Frutas - Reglas basicas clasicas
   ============================================================ */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreVal = document.getElementById('score-val');
const livesVal = document.getElementById('lives-val');
const timeVal = document.getElementById('time-val');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const finalScore = document.getElementById('final-score');
const btnRestart = document.getElementById('btn-restart');

const W = canvas.width,
  H = canvas.height;

let fruits = [];
let slices = [];
let particles = [];
let score = 0;
let lives = 3;
let timeLeft = 60;
let gameOver = false;
let timer = null;
let lastTime = 0;
let spawnAccum = 0;

const FRUITS = [
  { name: '🍎', color: '#ff4757', points: 10, weight: 30 },
  { name: '🍐', color: '#a2d2ff', points: 10, weight: 25 },
  { name: '🍊', color: '#f79f1f', points: 10, weight: 20 },
  { name: '🍉', color: '#2ed573', points: 15, weight: 15 },
  { name: '🍇', color: '#a55eea', points: 15, weight: 12 },
  { name: '💣', color: '#57606f', points: -25, weight: 18, bomb: true },
];

function randomFruit() {
  const total = FRUITS.reduce((a, f) => a + f.weight, 0);
  let r = Math.random() * total;
  for (const f of FRUITS) {
    r -= f.weight;
    if (r <= 0) return f;
  }
  return FRUITS[0];
}

function spawnFruit() {
  if (gameOver) return;
  const f = randomFruit();
  fruits.push({
    x: 80 + Math.random() * (W - 160),
    y: H + 60,
    vx: (Math.random() - 0.5) * 5,
    vy: -(9 + Math.random() * 6),
    ...f,
    radius: 26 + Math.random() * 10,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.2,
  });
}

function updateSlices() {
  for (let i = slices.length - 1; i >= 0; i--) {
    slices[i].life--;
    if (slices[i].life <= 0) slices.splice(i, 1);
  }
}

function addSlice(x, y) {
  slices.push({ x, y, life: 20 });
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function updateFruits(dt) {
  let cuts = 0;
  for (let i = fruits.length - 1; i >= 0; i--) {
    const f = fruits[i];
    f.x += f.vx;
    f.y += f.vy;
    f.vy += 0.35;
    f.angle += f.spin;

    let sliced = false;
    for (const s of slices) {
      const d = Math.hypot(f.x - s.x, f.y - s.y);
      if (d < f.radius + 12) {
        sliced = true;
        break;
      }
    }

    if (sliced) {
      if (!f.bomb) cuts++;
      cutFruit(f, i);
      if (gameOver) return;
      continue;
    }

    if (f.y > H + 120) {
      if (!f.bomb) {
        // Fruta caida sin cortar: no se penaliza en version basica
      }
      fruits.splice(i, 1);
      continue;
    }
  }
  // Combo: 3 o mas frutas de un solo tajo dan bono.
  if (cuts >= 3) {
    score += cuts * 5;
    scoreVal.textContent = score;
  }
  spawnAccum += dt;
  if (spawnAccum > 500 && fruits.length < 8) {
    spawnAccum = 0;
    spawnFruit();
  }
}

function cutFruit(f, i) {
  if (f.bomb) {
    lives--;
    livesVal.textContent = lives;
    createParticles(f.x, f.y, f.color, 15);
    fruits.splice(i, 1);
    if (lives <= 0) {
      gameOver = true;
      clearInterval(timer);
      endGame();
    }
    return;
  }
  score += f.points;
  scoreVal.textContent = score;
  createParticles(f.x, f.y, f.color, 12);
  fruits.splice(i, 1);
}

function createParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8 - 2,
      life: 20 + Math.random() * 20,
      color,
      size: 2 + Math.random() * 4,
    });
  }
}

function endGame() { gameState = 'GAMEOVER';
  gameOver = true;
  overlayTitle.textContent = 'Fin del juego';
  overlayMsg.textContent = 'Score final: ';
  finalScore.textContent = score;
  overlay.classList.add('show');
  let best = localStorage.getItem('fruitninja_best') || 0; if (score > best) localStorage.setItem('fruitninja_best', score);
}


function reset() { gameState = 'PLAYING';
  clearInterval(timer);
  fruits = [];
  slices = [];
  particles = [];
  score = 0;
  lives = 3;
  timeLeft = 60;
  gameOver = false;
  spawnAccum = 0;
  scoreVal.textContent = '0';
  livesVal.textContent = '3';
  timeVal.textContent = '60';
  overlay.classList.remove('show');
  timer = setInterval(() => {
    if (gameOver) return;
    timeLeft--;
    timeVal.textContent = timeLeft;
    if (timeLeft <= 0) {
      gameOver = true;
      clearInterval(timer);
      endGame();
    }
  }, 1000);
}

let slicing = false;

// Pasa el puntero a coordenadas internas del lienzo (que puede estar escalado).
function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (gameOver) return;
  slicing = true;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
  const p = canvasPoint(e);
  addSlice(p.x, p.y);
});

canvas.addEventListener('pointermove', (e) => {
  if (!slicing || gameOver) return;
  e.preventDefault();
  const p = canvasPoint(e);
  addSlice(p.x, p.y);
});

['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
  canvas.addEventListener(ev, () => {
    slicing = false;
  });
});

btnRestart.addEventListener('click', reset);

function draw() {
  ctx.clearRect(0, 0, W, H);

  fruits.forEach((f) => {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    ctx.font = `${f.radius * 1.5}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.name, 0, 0);
    ctx.restore();
  });

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i < slices.length; i++) {
    const a = slices[i - 1],
      b = slices[i];
    const alpha = a.life / 20;
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.lineWidth = 6 * alpha;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  particles.forEach((p) => {
    ctx.globalAlpha = p.life / 40;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

// Paso fijo de 60 Hz: la velocidad del juego no depende de la pantalla (60/90/120 Hz).
const STEP = 1000 / 60;
let stepAcc = 0;
function loop(time) {
  const dt = Math.min(time - lastTime, 100);
  lastTime = time;
  stepAcc += dt;
  let steps = 0;
  while (stepAcc >= STEP && steps < 6) {
    stepAcc -= STEP;
    steps++;
    if (!gameOver) updateFruits(STEP);
    updateSlices();
    updateParticles();
  }
  if (steps === 6) stepAcc = 0;
  draw();
  requestAnimationFrame(loop);
}

reset();
requestAnimationFrame(loop);
