import { BubbleGame, ORIGIN, COLS, FIELD_HEIGHT, cellCenter, parseKey, pathPoint } from './engine.mjs';
import { loadedFruitCenter, fruitInFlight, LOADED_SIZE } from './presentation.mjs';

const canvas = document.getElementById('field');
const ctx = canvas.getContext('2d');
const arena = document.getElementById('arena');
const modal = document.getElementById('modal');
const pauseButton = document.getElementById('pause');
const swapButton = document.getElementById('swap');
const restartButton = document.getElementById('restart');
const resumeButton = document.getElementById('resume');
const shotsLabel = document.getElementById('shots');
const scoreLabel = document.getElementById('score');
const nextFruit = document.getElementById('next-fruit');
const hint = document.getElementById('field-hint');

const paths = {
  apple:'assets/fruits/apple.png', pear:'assets/fruits/pear.png', grape:'assets/fruits/grape.png',
  orange:'assets/fruits/orange.png', watermelon:'assets/fruits/watermelon.png',
  cannonBase:'assets/cannon/cannon-base.png', cannonBarrel:'assets/cannon/cannon-barrel.png',
  aimDot:'assets/effects/aim-dot.png', aimContact:'assets/effects/aim-contact.png'
};
const sprites = {};
for (const [name, path] of Object.entries(paths)) {
  const image = new Image();
  image.src = `./${path}`;
  image.onload = () => render();
  image.onerror = () => { hint.textContent = 'Не удалось загрузить ресурс: ' + path; };
  sprites[name] = image;
}
let game = new BubbleGame();
let pointerId = null;
let lastTime = 0;
let uiSnapshot = '';

function paintSprite(name, x, y, size, height = size) {
  const img = sprites[name];
  if (img?.complete && img.naturalWidth) ctx.drawImage(img, x - size / 2, y - height / 2, size, height);
}
function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(rect.width * dpr), height = Math.round(rect.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}
function render() {
  resizeCanvas();
  const sx = canvas.width / COLS, sy = canvas.height / FIELD_HEIGHT;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.clearRect(0, 0, COLS, FIELD_HEIGHT);
  for (const [key, fruit] of game.board) {
    const [row, col] = parseKey(key);
    const pos = cellCenter(row, col);
    paintSprite(fruit, pos.x, pos.y, .98);
  }
  const aim = game.phase === 'aiming' ? game.aimPath
    : game.phase === 'paused' && game.pauseFrom === 'aiming' ? game.aimPath : null;
  if (aim) {
    for (let d = 0.6; d < aim.totalLength - .25; d += .45) {
      const p = pathPoint(aim, d);
      paintSprite('aimDot', p.x, p.y, .23);
    }
    paintSprite('aimContact', aim.contact.x, aim.contact.y, .48);
  }
  const a = game.flight?.angle ?? aim?.angle ?? 0;
  paintSprite('cannonBase', ORIGIN.x, ORIGIN.y + .08, 2.01, 1.24);
  ctx.save();
  ctx.translate(ORIGIN.x, ORIGIN.y);
  ctx.rotate(a);
  paintSprite('cannonBarrel', 0, -.38, 1.8);
  ctx.restore();
  if (game.flight) {
    const { x, y, size } = fruitInFlight(game.flight);
    paintSprite(game.flight.fruit, x, y, size);
  } else {
    const { x, y } = loadedFruitCenter(a);
    paintSprite(game.current, x, y, LOADED_SIZE);
  }
}
function updateUI() {
  const signature = [game.phase,game.shots,game.score,game.current,game.next,game.board.size].join('|');
  if (signature === uiSnapshot) return;
  uiSnapshot = signature;
  shotsLabel.textContent = String(game.shots);
  scoreLabel.textContent = String(game.score);
  nextFruit.src = `./assets/fruits/${game.next}.png`;
  swapButton.disabled = !['ready','aiming'].includes(game.phase);
  const paused = game.phase === 'paused';
  const ended = game.phase === 'won' || game.phase === 'lost';
  modal.classList.toggle('hidden', !(paused || ended));
  resumeButton.hidden = !paused;
  document.getElementById('modal-title').textContent = paused ? 'Пауза' : game.phase === 'won' ? 'Победа!' : 'Попробуй ещё';
  document.getElementById('modal-description').textContent = paused ? 'Продолжить игру?' :
    ended ? `Убрано плодов: ${game.score}. Осталось выстрелов: ${game.shots}.` : '';
  hint.hidden = game.phase !== 'ready' || game.shots < 1;
}
function toGamePoint(event) {
  const r = canvas.getBoundingClientRect();
  return {x:(event.clientX - r.left) * COLS / r.width,
    y:(event.clientY - r.top) * FIELD_HEIGHT / r.height};
}
canvas.addEventListener('pointerdown', e => {
  if (pointerId !== null || !['ready','aiming'].includes(game.phase)) return;
  pointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  game.aim(toGamePoint(e));
  e.preventDefault();
});
canvas.addEventListener('pointermove', e => {
  if (pointerId === e.pointerId || (pointerId === null && e.pointerType === 'mouse')) {
    if (['ready','aiming'].includes(game.phase)) game.aim(toGamePoint(e));
  }
});
canvas.addEventListener('pointerup', e => {
  if (pointerId !== e.pointerId) return;
  pointerId = null;
  game.fire(toGamePoint(e));
  e.preventDefault();
});
canvas.addEventListener('pointercancel', e => {
  if (pointerId === e.pointerId) { pointerId = null; game.cancelAim(); }
});
canvas.addEventListener('pointerleave', e => {
  if (pointerId === null && e.pointerType === 'mouse') game.cancelAim();
});
canvas.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (['ready','aiming'].includes(game.phase)) game.fire({x:4,y:0});
  }
});
swapButton.addEventListener('click', () => game.swap());
pauseButton.addEventListener('click', () => game.pause());
resumeButton.addEventListener('click', () => game.resume());
restartButton.addEventListener('click', () => { game = new BubbleGame(); uiSnapshot = ''; });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  // Cancel the unfinished gesture before pause records the phase to resume.
  const interruptedPointer = pointerId;
  pointerId = null;
  game.cancelAim();
  if (interruptedPointer !== null && canvas.hasPointerCapture(interruptedPointer)) {
    canvas.releasePointerCapture(interruptedPointer);
  }
  game.pause();
});
window.addEventListener('resize', render);
function frame(timestamp) {
  const dt = lastTime ? (timestamp - lastTime) / 1000 : 0;
  lastTime = timestamp;
  game.step(dt);
  updateUI();
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
