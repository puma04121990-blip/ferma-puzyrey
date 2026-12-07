import { BubbleGame, ORIGIN, COLS, FIELD_HEIGHT, cellCenter, parseKey, pathPoint, snapCell, bombCenter, bombCells } from './engine.mjs';
import { ratingFor } from './levels.mjs';
import { loadedFruitCenter, fruitInFlight, LOADED_SIZE, MUZZLE_OFFSET } from './presentation.mjs';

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
const bombButton = document.getElementById('bomb');
const bombCount = document.getElementById('bomb-count');
const objective = document.querySelector('.objective');
const objectivePanel = document.querySelector('.objective-panel');
const precisionButton = document.getElementById('precision');
const precisionCount = document.getElementById('precision-count');
const precisionHint = document.getElementById('precision-hint');
const hint = document.getElementById('field-hint');

const paths = {
  apple:'assets/fruits/apple.png', pear:'assets/fruits/pear.png', grape:'assets/fruits/grape.png',
  orange:'assets/fruits/orange.png', watermelon:'assets/fruits/watermelon.png',
  cannonBase:'assets/cannon/cannon-base.png', cannonBarrel:'assets/cannon/cannon-barrel.png',
  bomb:'assets/boosters/bomb.png', aimDot:'assets/effects/aim-dot.png', aimContact:'assets/effects/aim-contact.png'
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
let currentLevel = null;
let resultHandler = null;
let resultSent = false;
let nextLabel;
let effects = [];
let precision = 0;
let precisionArmed = false;
let bombArmed = false;
const harvestNames = { apple: 'Яблоки', pear: 'Груши', grape: 'Виноград', orange: 'Апельсины', watermelon: 'Арбузы' };
const reduceEffects = window.matchMedia('(prefers-reduced-motion: reduce)');
const fruitColors = { apple: '#ff592c', pear: '#d3ef43', grape: '#ec90ff', orange: '#ffbf32', watermelon: '#81d845' };
let active = true;

export function startRound(config, onResult, followingLabel) {
  stopRound();
  currentLevel = config;
  precision = config?.id && config.id !== 'tutorial' ? 1 : 0;
  precisionArmed = false;
  bombArmed = false;
  nextLabel = followingLabel;
  effects = [];
  resultHandler = onResult;
  resultSent = false;
  game = new BubbleGame(config);
  active = true;
  uiSnapshot = '';
  updateUI();
  render();
}

export function stopRound() {
  active = false;
  cancelTouch();
}

function cancelTouch() {
  const interruptedPointer = pointerId;
  pointerId = null;
  game.cancelAim();
  if (interruptedPointer !== null && canvas.hasPointerCapture(interruptedPointer)) {
    canvas.releasePointerCapture(interruptedPointer);
  }
}

let pointerId = null;
let lastTime = 0;
let uiSnapshot = '';

function paintSprite(name, x, y, size, height = size) {
  if (name === 'crate') {
    ctx.save(); ctx.translate(x, y); ctx.scale(size, height);
    ctx.fillStyle = '#713a19'; ctx.fillRect(-.46, -.44, .92, .88);
    ctx.fillStyle = '#c17a3b'; ctx.fillRect(-.40, -.38, .80, .76);
    ctx.strokeStyle = '#78431f'; ctx.lineWidth = .045;
    for (const yy of [-.15, .12]) { ctx.beginPath(); ctx.moveTo(-.39, yy); ctx.lineTo(.39, yy); ctx.stroke(); }
    ctx.strokeStyle = '#edb76b'; ctx.lineWidth = .12; ctx.beginPath(); ctx.moveTo(-.34, .33); ctx.lineTo(.34, -.33); ctx.stroke();
    ctx.restore(); return;
  }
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
  if (!active) return;
  resizeCanvas();
  if (!canvas.width || !canvas.height) return;
  const sx = canvas.width / COLS, sy = canvas.height / FIELD_HEIGHT;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.clearRect(0, 0, COLS, FIELD_HEIGHT);
  for (const [key, fruit] of game.board) {
    const [row, col] = parseKey(key);
    const pos = cellCenter(row, col);
    if (currentLevel?.id === 'tutorial') {
      ctx.save();
      ctx.strokeStyle = '#fff4af';
      ctx.lineWidth = .05;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, .48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    paintSprite(fruit, pos.x, pos.y, .98);
  }
  for (const effect of effects) {
    const { x, y, age, fruit, falling } = effect;
    ctx.save();
    const t = age / (falling ? .59 : .34);
    ctx.globalAlpha = Math.max(0, 1 - t);
    if (falling) {
      paintSprite(fruit, x + Math.sin(age * 5 + x) * t * .45, y + age * age * 10, .96);
    } else {
      ctx.fillStyle = fruitColors[fruit] || '#fff5ae';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + x;
        const radius = .22 + t * .55;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * radius, y + Math.sin(a) * radius, .085 * (1 - t / 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  const aim = game.phase === 'aiming' ? game.aimPath
    : game.phase === 'paused' && game.pauseFrom === 'aiming' ? game.aimPath : null;
  if (aim) {
    for (let d = 0.6; d < aim.totalLength - .25; d += .45) {
      const p = pathPoint(aim, d);
      paintSprite('aimDot', p.x, p.y, .23);
    }
    paintSprite('aimContact', aim.contact.x, aim.contact.y, .48);
    if (bombArmed) {
      const center = bombCenter(game.board, aim.contact);
      for (const cell of bombCells(game.board, center)) {
        const { x, y } = cellCenter(...parseKey(cell));
        ctx.save();
        ctx.strokeStyle = '#ffdb69';
        ctx.lineWidth = .075;
        ctx.beginPath();
        ctx.arc(x, y, .49, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (precisionArmed) {
      const cell = snapCell(game.board, aim.contact);
      if (cell) {
        const { x, y } = cellCenter(...parseKey(cell));
        ctx.save();
        ctx.globalAlpha = .45;
        paintSprite(game.current, x, y, .94);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#b1ffed';
        ctx.lineWidth = .065;
        ctx.beginPath();
        ctx.arc(x, y, .49, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  const a = game.flight?.angle ?? aim?.angle ?? 0;
  paintSprite('cannonBase', ORIGIN.x, ORIGIN.y + .08, 2.01, 1.24);
  ctx.save();
  ctx.translate(ORIGIN.x, ORIGIN.y);
  ctx.rotate(a);
  paintSprite('cannonBarrel', 0, -.38, 1.8);
  // Mask the lower half of the fruit behind the original sprite's front lip.
  // Local coordinates rotate with the barrel; the fruit itself stays upright.
  if (!game.flight || game.flight.travel < .46) {
    ctx.beginPath();
    ctx.moveTo(-1.6, -2.35);
    ctx.lineTo(1.6, -2.35);
    ctx.lineTo(1.6, -MUZZLE_OFFSET);
    ctx.lineTo(.45, -MUZZLE_OFFSET);
    ctx.ellipse(0, -MUZZLE_OFFSET, .45, .29, 0, 0, Math.PI);
    ctx.lineTo(-1.6, -MUZZLE_OFFSET);
    ctx.closePath();
    ctx.clip();
  }
  ctx.rotate(-a);
  ctx.translate(-ORIGIN.x, -ORIGIN.y);
  if (game.flight) {
    const { x, y, size } = fruitInFlight(game.flight);
    paintSprite(game.flight.fruit, x, y, size);
  } else {
    const { x, y } = loadedFruitCenter(a);
    paintSprite(bombArmed ? 'bomb' : game.current, x, y, LOADED_SIZE);
  }
  ctx.restore();
}
function updateUI() {
  const signature = [game.phase,game.shots,game.score,game.current,game.next,game.board.size,precision,precisionArmed,game.harvested,game.bombs,bombArmed].join('|');
  if (signature === uiSnapshot) return;
  uiSnapshot = signature;
  const tutorial = currentLevel?.id === 'tutorial';
  document.getElementById('level-label').textContent = currentLevel?.label ?? 'Уровень 1';
  document.getElementById('tutorial-banner').hidden = !tutorial || !['ready', 'aiming'].includes(game.phase);
  shotsLabel.textContent = String(game.shots);
  scoreLabel.textContent = String(game.score);
  const harvest = game.goal && `${harvestNames[game.goal.fruit]} ${Math.min(game.harvested, game.goal.count)}/${game.goal.count}`;
  objective.textContent = harvest || 'Очистить поле';
  objectivePanel.dataset.harvest = String(!!harvest);
  nextFruit.src = `./assets/fruits/${game.next}.png`;
  const readyToShoot = ['ready','aiming'].includes(game.phase);
  swapButton.disabled = !readyToShoot || bombArmed;
  precisionButton.disabled = !precision || !readyToShoot;
  precisionButton.setAttribute('aria-pressed', String(precisionArmed));
  precisionCount.textContent = String(precision);
  bombButton.disabled = !game.bombs || !['ready','aiming'].includes(game.phase);
  bombButton.setAttribute('aria-pressed', String(bombArmed));
  bombCount.textContent = currentLevel?.bombs ? String(game.bombs) : '🔒';
  precisionHint.textContent = bombArmed ? 'Бомба заряжена: уберёт выделенные плоды'
    : game.bombs && !precisionArmed ? 'Бомба ×1: убирает цель и соседей' : tutorial ? 'Точный прицел откроется после обучения'
    : precisionArmed ? 'Точный прицел включён: наведись и стреляй'
    : precision ? 'Прицел ×1: показывает клетку попадания' : 'Точный прицел использован';
  const paused = game.phase === 'paused';
  const won = game.phase === 'won';
  const ended = won || game.phase === 'lost';
  modal.dataset.phase = game.phase;
  modal.classList.toggle('hidden', !(paused || ended));
  resumeButton.hidden = !paused;
  const nextButton = document.getElementById('modal-next');
  nextButton.hidden = !(nextLabel && game.phase === 'won');
  if (nextLabel) nextButton.textContent = tutorial ? nextLabel : 'Дальше: ' + nextLabel.toLowerCase();
  const rating = game.phase === 'won' && !tutorial && currentLevel ? ratingFor(currentLevel.shots, game.shots) : 0;
  const resultStars = document.getElementById('result-stars');
  resultStars.hidden = !rating;
  if (rating) {
    resultStars.setAttribute('aria-label', `${rating} из 3 звёзд`);
    resultStars.replaceChildren(...Array.from({ length: 3 }, (_, i) => {
      const star = new Image();
      star.alt = '';
      star.src = `./assets/ui/icons/star-${i < rating ? 'filled' : 'empty'}.png`;
      return star;
    }));
  }
  restartButton.hidden = !!(tutorial && game.phase === 'won');
  const goalStrip = document.getElementById('result-goal');
  goalStrip.hidden = !ended;
  document.getElementById('result-goal-text').textContent = won
    ? (harvest ? 'Цель выполнена · ' + harvest : 'Цель выполнена')
    : (harvest || `Осталось плодов: ${game.board.size}`);
  const resultFruit = document.getElementById('result-fruit');
  resultFruit.hidden = !game.goal || !ended;
  if (game.goal) resultFruit.src = `./assets/fruits/${game.goal.fruit}.png`;
  document.getElementById('result-harvest').hidden = !won;
  for (const id of ['game-top', 'game-arena', 'game-bottom']) {
    document.getElementById(id).inert = paused || ended;
  }
  document.getElementById('modal-title').textContent = paused ? 'Пауза' : game.phase === 'won' ? (tutorial ? 'Обучение пройдено!' : 'Уровень пройден!') : 'Попробуй ещё!';
  const reason = game.lastResolution?.blocked ? 'Нет места для нового плода.'
    : game.shots === 0 ? 'Выстрелы закончились.' : 'Плоды опустились слишком низко.';
  document.getElementById('modal-description').textContent = paused ? 'Продолжить игру?' : !ended ? ''
    : !won ? reason
    : `${!tutorial && currentLevel ? currentLevel.label + ' · ' : ''}Убрано плодов: ${game.score}. Осталось выстрелов: ${game.shots}.${!tutorial && !nextLabel && currentLevel ? ' Доступные уровни пройдены.' : ''}`;
  if (ended && !resultSent) {
    resultSent = true;
    resultHandler?.({ level: currentLevel?.id, won: game.phase === 'won', rating });
    (nextButton.hidden ? (game.phase === 'won' ? document.getElementById('modal-map') : restartButton) : nextButton).focus?.();
  }
  hint.textContent = tutorial ? 'Наведи яблоко на пару и отпусти' : (currentLevel?.hint || 'Наведи на плоды и отпусти');
  hint.hidden = game.phase !== 'ready' || game.shots < 1;
}
function toGamePoint(event) {
  const r = canvas.getBoundingClientRect();
  return {x:(event.clientX - r.left) * COLS / r.width,
    y:(event.clientY - r.top) * FIELD_HEIGHT / r.height};
}
function fire(target) {
  if (!game.fire(target, bombArmed)) return;
  bombArmed = false;
  if (precisionArmed) {
    precision -= 1;
    precisionArmed = false;
  }
}
precisionButton.addEventListener('click', () => {
  if (!active || !precision || !['ready', 'aiming'].includes(game.phase)) return;
  precisionArmed = !precisionArmed;
  if (precisionArmed) bombArmed = false;
  updateUI();
});
bombButton.addEventListener('click', () => {
  if (!active || !game.bombs || !['ready','aiming'].includes(game.phase)) return;
  bombArmed = !bombArmed;
  if (bombArmed) precisionArmed = false;
  updateUI();
});
canvas.addEventListener('pointerdown', e => {
  if (!active || pointerId !== null || !['ready','aiming'].includes(game.phase)) return;
  pointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  game.aim(toGamePoint(e));
  e.preventDefault();
});
canvas.addEventListener('pointermove', e => {
  if (!active) return;
  if (pointerId === e.pointerId || (pointerId === null && e.pointerType === 'mouse')) {
    if (['ready','aiming'].includes(game.phase)) game.aim(toGamePoint(e));
  }
});
canvas.addEventListener('pointerup', e => {
  if (pointerId !== e.pointerId) return;
  pointerId = null;
  fire(toGamePoint(e));
  e.preventDefault();
});
canvas.addEventListener('pointercancel', e => {
  if (pointerId === e.pointerId) { pointerId = null; game.cancelAim(); }
});
canvas.addEventListener('pointerleave', e => {
  if (pointerId === null && e.pointerType === 'mouse') game.cancelAim();
});
canvas.addEventListener('keydown', e => {
  if (active && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    if (['ready','aiming'].includes(game.phase)) fire({x:4,y:0});
  }
});
swapButton.addEventListener('click', () => game.swap());
pauseButton.addEventListener('click', () => {
  if (!active) return;
  cancelTouch();
  game.pause();
  updateUI();
  resumeButton.focus?.();
});
resumeButton.addEventListener('click', () => {
  if (!game.resume()) return;
  updateUI();
  canvas.focus?.();
});
restartButton.addEventListener('click', () => {
  startRound(currentLevel ?? undefined, resultHandler, nextLabel);
  canvas.focus?.();
});
document.addEventListener('visibilitychange', () => {
  if (!active || !document.hidden) return;
  cancelTouch();
  game.pause();
});
window.addEventListener('resize', render);
function frame(timestamp) {
  const dt = lastTime ? (timestamp - lastTime) / 1000 : 0;
  lastTime = timestamp;
  if (active) {
    const previousBoard = game.board;
    const flightFruit = game.flight?.fruit;
    game.step(dt);
    if (reduceEffects.matches) effects = [];
    else if (game.phase !== 'paused') {
      effects = effects.filter((effect) => (effect.age += Math.min(.1, dt)) < (effect.falling ? .59 : .34));
      if (previousBoard !== game.board) {
        const { popped, dropped } = game.lastResolution;
        for (const [keys, falling] of [[popped, false], [dropped, true]]) {
          for (const key of keys) {
            effects.push({ ...cellCenter(...parseKey(key)), age: 0, fruit: previousBoard.get(key) ?? flightFruit, falling });
          }
        }
      }
    }
    updateUI();
    render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
