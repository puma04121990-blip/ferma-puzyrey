import { steerKeyboard, targetForKeyboard } from './keyboard-aim.mjs';
import { mechanicCue } from './mechanic-cues.mjs';
import { activateGameAudio, farmSound } from './sound-browser.mjs';
import { BubbleGame, ORIGIN, COLS, FIELD_HEIGHT, cellCenter, parseKey, pathPoint, MAX_ROWS, snapCell, bombCenter, bombCells, rainbowChoice, CHICK, glassAt } from './engine.mjs';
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
const rainbowButton = document.getElementById('rainbow');
const rainbowCount = document.getElementById('rainbow-count');
const fireButton = document.getElementById('fireball');
const fireCount = document.getElementById('fire-count');
const bombButton = document.getElementById('bomb');
const bombCount = document.getElementById('bomb-count');
const objective = document.querySelector('.objective');
const objectivePanel = document.getElementById('level-objective');
const objectiveAction = document.getElementById('objective-action');
let objectiveEmphasis;
const objectiveHelp = document.getElementById('objective-help');
const objectiveHelpText = document.getElementById('objective-help-text');
function showObjectiveHelp(open) {
  objectivePanel.setAttribute('aria-expanded', String(open));
  objectiveHelp.hidden = !open;
}
objectivePanel.addEventListener('click', () => showObjectiveHelp(objectiveHelp.hidden));
document.addEventListener('pointerdown', event => {
  if (!objectiveHelp.hidden && !objectivePanel.contains(event.target) && !objectiveHelp.contains(event.target)) {
    showObjectiveHelp(false);
  }
}, true);
document.addEventListener('keydown', event => {
  if (!objectiveHelp.hidden && event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    showObjectiveHelp(false);
    objectivePanel.focus({preventScroll:true});
  }
}, true);

const precisionButton = document.getElementById('precision');
const precisionCount = document.getElementById('precision-count');
const precisionHint = document.getElementById('precision-hint');
const hint = document.getElementById('field-hint');

const paths = {
  apple:'assets/fruits/apple.png', pear:'assets/fruits/pear.png', grape:'assets/fruits/grape.png',
  orange:'assets/fruits/orange.png', watermelon:'assets/fruits/watermelon.png',
  chick:'assets/characters/chick.webp',
  cannonBase:'assets/cannon/cannon-base.png', cannonBarrel:'assets/cannon/cannon-barrel.png',
  bomb:'assets/boosters/bomb.png', fireball:'assets/boosters/fireball.png', rainbow:'assets/boosters/rainbow.png', aimDot:'assets/effects/aim-dot.png', aimContact:'assets/effects/aim-contact.png'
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
let rainbowArmed = false;
let fireArmed = false;
const harvestNames = { apple: 'Яблоки', pear: 'Груши', grape: 'Виноград', orange: 'Апельсины', watermelon: 'Арбузы', chick: 'Цыплята' };
const reduceEffects = window.matchMedia('(prefers-reduced-motion: reduce)');
const harvestWords = {
  apple:['яблоко','яблока','яблок'], pear:['грушу','груши','груш'],
  grape:['гроздь винограда','грозди винограда','гроздей винограда'],
  orange:['апельсин','апельсина','апельсинов'], watermelon:['арбуз','арбуза','арбузов'],
};
function harvestAmount({fruit,count}) {
  const ones = count % 10, tens = count % 100;
  const form = tens >= 11 && tens <= 14 ? 2 : ones === 1 ? 0 : ones >= 2 && ones <= 4 ? 1 : 2;
  return count + ' ' + harvestWords[fruit][form];
}
const fruitColors = { 'glass-shard': '#cbfaff', apple: '#ff592c', pear: '#d3ef43', grape: '#ec90ff', orange: '#ffbf32', watermelon: '#81d845' };
let active = false;

export function startRound(config, onResult, followingLabel) {
  stopRound();
  currentLevel = config;
  keyboardAngle = 0;
  precision = config?.id && config.id !== 'tutorial' ? 1 : 0;
  precisionArmed = false;
  bombArmed = false;
  rainbowArmed = false;
  fireArmed = false;
  nextLabel = followingLabel;
  effects = [];
  resultHandler = onResult;
  resultSent = false;
  game = new BubbleGame(config);
  active = true;
  uiSnapshot = '';
  updateUI();
  if (!reduceEffects.matches && typeof objectivePanel.animate === 'function') {
    // Draw the eye to the goal without covering or disabling the field.
    objectiveEmphasis = objectivePanel.animate([
      {filter:'drop-shadow(0 0 7px #ffdc61)'},
      {filter:'drop-shadow(0 2px 1px #51290e77)'},
    ], {duration:1850,easing:'ease-out'});
  }

  render();
  requestFrame();
}

export function stopRound() {
  objectiveEmphasis?.cancel();
  showObjectiveHelp(false);
  farmSound.silence();
  active = false;
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
  lastTime = 0;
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
let keyboardAngle = 0;
let lastTime = 0;
let uiSnapshot = '';
let frameId = null;
let painted = null;

function paintSprite(name, x, y, size, height = size) {
  const glass = glassAt(name);
  if (glass) {
    paintSprite(glass.fruit, x, y, size * .82, height * .82);
    ctx.save(); ctx.translate(x, y); ctx.scale(size, height);
    ctx.fillStyle = '#b1f5ff4d';
    ctx.strokeStyle = glass.hp === 2 ? '#208b9f' : '#1c6b7c';
    ctx.lineWidth = .065;
    ctx.beginPath();
    for (let i=0;i<6;i++) {
      const t = Math.PI * (i / 3 + .5);
      const px = .48 * Math.cos(t), py = .48 * Math.sin(t);
      if (i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ebfeff'; ctx.lineWidth = .041;
    ctx.beginPath(); ctx.moveTo(-.31,-.17); ctx.lineTo(-.16,-.33); ctx.lineTo(.11,-.34); ctx.stroke();
    if (glass.hp === 1) {
      ctx.strokeStyle = '#216678'; ctx.lineWidth = .045;
      ctx.beginPath(); ctx.moveTo(.35,-.23); ctx.lineTo(.05,-.10); ctx.lineTo(.13,.05); ctx.lineTo(-.14,.20);
      ctx.moveTo(.13,.05); ctx.lineTo(.30,.23); ctx.stroke();
    }
    ctx.restore(); return;
  }
  if (name === CHICK) {
    const chick = sprites.chick;
    if (chick?.complete && chick.naturalWidth) {
      ctx.drawImage(chick, x-size/2, y-height/2, size, height);
      return;
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(size, height);
    ctx.strokeStyle = '#713a19'; ctx.lineWidth = .055;
    ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.ellipse(-.07, .11, .38, .30, -.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe787'; ctx.beginPath(); ctx.arc(.12, -.18, .24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff9b43'; ctx.beginPath(); ctx.moveTo(.30, -.17); ctx.lineTo(.46, -.09); ctx.lineTo(.30, -.04); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#502d19'; ctx.beginPath(); ctx.arc(.16, -.20, .04, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); return;
  }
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
function drawMechanicFocus(pos, support = false) {
  ctx.save();
  ctx.strokeStyle = support ? '#dcff9b' : '#fff3a7';
  ctx.shadowColor = '#48290d';
  ctx.shadowBlur = 4;
  ctx.lineWidth = .064;
  ctx.setLineDash([.16,.09]);
  ctx.beginPath();
  ctx.arc(pos.x,pos.y,.48,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
}
function paintState() {
  return [game,game.board,game.phase,game.aimPath,game.current,game.pressureState.rows,
    precisionArmed,bombArmed,rainbowArmed,fireArmed,effects.length];
}
function paintIfChanged() {
  const state = paintState();
  const moving = game.phase === 'flying' || (effects.length && game.phase !== 'paused');
  if (moving || !painted || state.some((value,i) => value !== painted[i])) render(state);
}
function render(state = paintState()) {
  if (!active) return;
  painted = state;
  resizeCanvas();
  if (!canvas.width || !canvas.height) return;
  const sx = canvas.width / COLS, sy = canvas.height / FIELD_HEIGHT;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.clearRect(0, 0, COLS, FIELD_HEIGHT);
  if (game.pressure) {
    const line = cellCenter(MAX_ROWS - 1, 0).y;
    ctx.save(); ctx.strokeStyle = '#db7230'; ctx.lineWidth = .045; ctx.setLineDash([.15,.12]);
    ctx.beginPath(); ctx.moveTo(.12,line); ctx.lineTo(COLS-.12,line); ctx.stroke(); ctx.restore();
  }
  const cue = mechanicCue(currentLevel?.id,game);
  const focus = cue?.kind;
  if (cue?.links?.every(key => game.board.has(key))) {
    ctx.save();
    ctx.strokeStyle = '#d4fc90';
    ctx.lineWidth = .12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    cue.links.forEach((key,i) => {
      const pos = cellCenter(...parseKey(key));
      if (i===0) ctx.moveTo(pos.x,pos.y); else ctx.lineTo(pos.x,pos.y);
    });
    ctx.stroke();
    ctx.restore();
  }
  for (const [key, fruit] of game.board) {
    const [row, col] = parseKey(key);
    const pos = cellCenter(row, col, game.pressureState.rows);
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
    if (focus && (focus === fruit || (focus === 'glass' && glassAt(fruit)))) drawMechanicFocus(pos);
    if (cue?.support?.includes(key)) drawMechanicFocus(pos,true);
  }
  for (const effect of effects) {
    const { x, y, age, fruit, falling } = effect;
    ctx.save();
    const t = age / (falling ? .59 : .34);
    ctx.globalAlpha = Math.max(0, 1 - t);
    if (falling && fruit === CHICK) {
      // The chick descends safely on a visible leaf instead of popping.
      ctx.fillStyle = '#5e9f39';
      ctx.beginPath(); ctx.ellipse(x, y + age * age * 6 + .30, .58, .12, -.15, 0, Math.PI * 2); ctx.fill();
      paintSprite(fruit, x, y + age * age * 6, .88);
    } else if (falling) {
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
    if (fireArmed) {
      ctx.save();
      ctx.strokeStyle = '#ff9925';
      ctx.lineWidth = .075;
      for (const cell of aim.targets ?? []) {
        const pos = cellCenter(...parseKey(cell), game.pressureState.rows);
        ctx.beginPath(); ctx.arc(pos.x,pos.y,.48,0,Math.PI*2); ctx.stroke();
      }
      ctx.restore();
    }
    if (rainbowArmed) {
      const match = rainbowChoice(game.board, snapCell(game.board, aim.contact, game.pressureState.rows));
      if (match) {
        const pos = cellCenter(...parseKey(match.group[0]), game.pressureState.rows);
        paintSprite(match.fruit, pos.x, pos.y, .64);
      }
    }
    if (bombArmed) {
      const center = bombCenter(game.board, aim.contact, game.pressureState.rows);
      for (const cell of bombCells(game.board, center)) {
        const { x, y } = cellCenter(...parseKey(cell), game.pressureState.rows);
        ctx.save();
        ctx.strokeStyle = '#ffdb69';
        ctx.lineWidth = .075;
        ctx.beginPath();
        ctx.arc(x, y, .49, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (precisionArmed) {
      const cell = snapCell(game.board, aim.contact, game.pressureState.rows);
      if (cell) {
        const { x, y } = cellCenter(...parseKey(cell), game.pressureState.rows);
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
    paintSprite(bombArmed ? 'bomb' : rainbowArmed ? 'rainbow' : fireArmed ? 'fireball' : game.current, x, y, LOADED_SIZE);
  }
  ctx.restore();
}
function updateUI() {
  const signature = [game.phase,game.shots,game.score,game.current,game.next,game.board.size,precision,precisionArmed,game.harvested,game.goalTracker?.summary().map(goal => goal.have).join(','),game.bombs,bombArmed,game.rainbows,rainbowArmed,game.fires,fireArmed,game.pressureState.rows,game.pressureState.inShots].join('|');
  if (signature === uiSnapshot) return;
  uiSnapshot = signature;
  const tutorial = currentLevel?.id === 'tutorial';
  document.getElementById('level-label').textContent = currentLevel?.label ?? 'Уровень 1';
  document.getElementById('tutorial-banner').hidden = !tutorial || !['ready', 'aiming'].includes(game.phase);
  shotsLabel.textContent = String(game.shots);
  const pressureStatus = document.getElementById('pressure-status');
  const nextShift = game.pressureState.inShots;
  pressureStatus.hidden = !game.pressure || ['lost','won'].includes(game.phase);
  if (!pressureStatus.hidden) {
    pressureStatus.dataset.warning = String(nextShift === 1);
    pressureStatus.textContent = nextShift === null ? 'Поле больше не опустится' :
      nextShift === 1 ? 'Поле опустится после выстрела' : 'Выстрелов до сдвига: ' + nextShift;
  }
  scoreLabel.textContent = String(game.score);
  const goalRows = game.goalTracker?.summary() ?? [];
  const harvest = goalRows.map(({fruit,have,count}) => harvestNames[fruit] + ' ' + Math.min(have,count) + '/' + count).join(' · ');
  const rescue = goalRows.some(({fruit}) => fruit === 'chick');
  objectiveAction.textContent = tutorial ? 'Собери 3 одинаковых плода' : rescue ? 'Спаси цыплят'
    : goalRows.length ? (goalRows.length > 1 ? 'Собери оба вида плодов' : 'Собери ' + harvestAmount(goalRows[0]))
    : 'Убери все плоды';
  objective.textContent = harvest;
  objective.hidden = !harvest;
  objectiveHelpText.textContent = tutorial ? 'Направь яблоко на пару таких же и отпусти.'
    : rescue ? 'Убери плоды, на которых держатся цыплята. Стрелять в самих цыплят не нужно.'
    : goalRows.length ? 'Сбивай плоды, указанные в задании. Упавшие тоже считаются. Заполни все счётчики.'
    : 'Соединяй по три одинаковых плода или больше. Убери с поля все плоды до конца выстрелов.';
  nextFruit.src = `./assets/fruits/${game.next}.png`;
  const readyToShoot = ['ready','aiming'].includes(game.phase);
  swapButton.disabled = !readyToShoot || bombArmed || rainbowArmed || fireArmed;
  precisionButton.disabled = !precision || !readyToShoot;
  precisionButton.setAttribute('aria-pressed', String(precisionArmed));
  precisionCount.textContent = String(precision);
  bombButton.disabled = !game.bombs || !['ready','aiming'].includes(game.phase);
  bombButton.setAttribute('aria-pressed', String(bombArmed));
  bombCount.textContent = currentLevel?.bombs ? String(game.bombs) : '🔒';
  rainbowButton.disabled = !game.rainbows || !readyToShoot;
  rainbowButton.setAttribute('aria-pressed', String(rainbowArmed));
  rainbowCount.textContent = currentLevel?.rainbows ? String(game.rainbows) : '🔒';
  fireButton.disabled = !game.fires || !readyToShoot;
  fireButton.setAttribute('aria-pressed', String(fireArmed));
  fireCount.textContent = currentLevel?.fires ? String(game.fires) : '🔒';
  precisionHint.textContent = fireArmed ? 'Огонь заряжен: выделяет первые три цели на пути'
    : game.fires && !precisionArmed && !bombArmed && !rainbowArmed ? 'Огонь ×1: пробивает до трёх клеток'
    : rainbowArmed ? 'Радуга заряжена: показывает выбранный цвет'
    : game.rainbows && !precisionArmed && !bombArmed ? 'Радуга ×1: подбирает цвет соседней группы'
    : bombArmed ? 'Бомба заряжена: уберёт выделенные плоды'
    : game.bombs && !precisionArmed ? 'Бомба ×1: убирает цель и соседей' : tutorial ? 'Точный прицел откроется после обучения'
    : precisionArmed ? 'Точный прицел включён: наведись и стреляй'
    : precision ? 'Прицел ×1: показывает клетку попадания' : 'Точный прицел использован';
  const paused = game.phase === 'paused';
  const won = game.phase === 'won';
  if (!won) {
    document.getElementById('result-coins').hidden = true;
    document.getElementById('modal-farm').hidden = true;
  }
  const ended = won || game.phase === 'lost';
  modal.dataset.phase = game.phase;
  modal.classList.toggle('hidden', !(paused || ended));
  resumeButton.hidden = !paused;
  document.getElementById('pause-sound').hidden = !paused;
  document.getElementById('pause-music').hidden = !paused;
  const nextButton = document.getElementById('modal-next');
  nextButton.hidden = !(nextLabel && game.phase === 'won');
  if (nextLabel) nextButton.textContent = tutorial || currentLevel?.id === 'festival-60' ? nextLabel : 'Дальше: ' + nextLabel.toLowerCase();
  const rating = game.phase === 'won' && !tutorial && currentLevel ? ratingFor(currentLevel.shots, game.shots) : 0;
  const resultStars = document.getElementById('result-stars');
  resultStars.hidden = !rating;
  if (rating) {
    resultStars.setAttribute('aria-label', `${rating} из 3 звёзд`);
    resultStars.replaceChildren(...Array.from({ length: 3 }, (_, i) => {
      const star = new Image();
      star.alt = '';
      star.src = `./assets/ui/result/star-${i < rating ? 'gold' : 'muted'}.svg`;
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
  if (game.goal) resultFruit.src = game.goal.fruit === CHICK
    ? './assets/characters/chick.webp' : `./assets/fruits/${game.goal.fruit}.png`;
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
    resultHandler?.({ level: currentLevel?.id, won: game.phase === 'won', rating, score:game.score,
      fruit: game.goal?.fruit, summary: harvest || 'Поле очищено' });
    (nextButton.hidden ? (game.phase === 'won' ? document.getElementById('modal-map') : restartButton) : nextButton).focus?.();
  }
  const standingGlass = game.lastResolution?.damaged?.filter(hit => game.board.has(hit.cell)) ?? [];
  const intro = mechanicCue(currentLevel?.id,game);
  hint.dataset.mechanic = intro?.kind ?? '';
  hint.dataset.support = intro?.support?.join(' ') ?? '';
  hint.textContent = intro?.text ?? (standingGlass.some(hit => !hit.cracked) ? 'Стекло разбито. Теперь плод можно собрать.'
    : standingGlass.some(hit => hit.cracked) ? 'Стекло треснуло. Собери рядом ещё одно совпадение.'
    : tutorial ? 'Наведи яблоко на пару и отпусти' : (currentLevel?.hint || (rescue ? 'Убери плоды, на которых держатся цыплята' : 'Наведи на плоды и отпусти')));
  hint.hidden = (!intro && game.phase !== 'ready') || game.shots < 1;
}
function toGamePoint(event) {
  const r = canvas.getBoundingClientRect();
  return {x:(event.clientX - r.left) * COLS / r.width,
    y:(event.clientY - r.top) * FIELD_HEIGHT / r.height};
}
function fire(target) {
  if (!game.fire(target, bombArmed, rainbowArmed, fireArmed)) { game.cancelAim(); return; }
  farmSound.play('shot');
  bombArmed = false;
  rainbowArmed = false;
  fireArmed = false;
  if (precisionArmed) {
    precision -= 1;
    precisionArmed = false;
  }
}
precisionButton.addEventListener('click', () => {
  if (!active || !precision || !['ready', 'aiming'].includes(game.phase)) return;
  precisionArmed = !precisionArmed;
  if (precisionArmed) { bombArmed = false; rainbowArmed = false; fireArmed = false; }
  game.cancelAim();
  updateUI();
});
bombButton.addEventListener('click', () => {
  if (!active || !game.bombs || !['ready','aiming'].includes(game.phase)) return;
  bombArmed = !bombArmed;
  if (bombArmed) { precisionArmed = false; rainbowArmed = false; fireArmed = false; }
  game.cancelAim();
  updateUI();
});
rainbowButton.addEventListener('click', () => {
  if (!active || !game.rainbows || !['ready','aiming'].includes(game.phase)) return;
  rainbowArmed = !rainbowArmed;
  if (rainbowArmed) { precisionArmed = false; bombArmed = false; fireArmed = false; }
  game.cancelAim();
  updateUI();
});
fireButton.addEventListener('click', () => {
  if (!active || !game.fires || !['ready','aiming'].includes(game.phase)) return;
  fireArmed = !fireArmed;
  if (fireArmed) { precisionArmed = false; bombArmed = false; rainbowArmed = false; }
  game.cancelAim();
  updateUI();
});
canvas.addEventListener('pointerdown', e => {
  if (!active || pointerId !== null || !['ready','aiming'].includes(game.phase)) return;
  pointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  game.aim(toGamePoint(e), fireArmed);
  e.preventDefault();
});
canvas.addEventListener('pointermove', e => {
  if (!active) return;
  if (pointerId === e.pointerId || (pointerId === null && e.pointerType === 'mouse')) {
    if (['ready','aiming'].includes(game.phase)) game.aim(toGamePoint(e), fireArmed);
  }
});
canvas.addEventListener('pointerup', e => {
  if (pointerId !== e.pointerId) return;
  pointerId = null;
  fire(toGamePoint(e));
  e.preventDefault();
});
function interruptPointer(e) {
  if (pointerId === e.pointerId) { pointerId = null; game.cancelAim(); }
}
canvas.addEventListener('pointercancel', interruptPointer);
canvas.addEventListener('lostpointercapture', interruptPointer);
canvas.addEventListener('pointerleave', e => {
  if (pointerId === null && e.pointerType === 'mouse') game.cancelAim();
});
canvas.addEventListener('keydown', e => {
  if (!active || e.altKey || e.ctrlKey || e.metaKey || pointerId !== null) return;
  if (e.key === 'Escape' && !e.repeat && ['ready','aiming','flying'].includes(game.phase)) {
    e.preventDefault();
    pauseButton.click();
    return;
  }
  if (!['ready','aiming'].includes(game.phase)) return;
  const next = steerKeyboard(keyboardAngle,e.key,e.shiftKey);
  if (next !== null) {
    e.preventDefault();
    keyboardAngle = next;
    game.aim(targetForKeyboard(keyboardAngle),fireArmed);
    return;
  }
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) fire(targetForKeyboard(keyboardAngle));
  }
});
modal.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.repeat && game.phase === 'paused') {
    e.preventDefault();
    resumeButton.click();
  }
});
swapButton.addEventListener('click', () => game.swap());
pauseButton.addEventListener('click', () => {
  if (!active) return;
  cancelTouch();
  game.pause();
  farmSound.silence();
  updateUI();
  resumeButton.focus?.();
});
resumeButton.addEventListener('click', () => {
  if (!game.resume()) return;
  updateUI();
  if (farmSound.musicOn) void activateGameAudio();
  canvas.focus?.();
});
restartButton.addEventListener('click', () => {
  startRound(currentLevel ?? undefined, resultHandler, nextLabel);
  canvas.focus?.();
});
function pauseForBackground() {
  if (!active) return;
  cancelTouch();
  game.pause();
  farmSound.silence();
  updateUI();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForBackground();
});
// Some host WebViews detach the page before visibilitychange arrives.
window.addEventListener('pagehide', pauseForBackground);
function reflow() {
  if (active && game.phase === 'aiming') {
    // The old release coordinates no longer describe what the player aimed at.
    cancelTouch();
    updateUI();
  }
  render();
}
window.addEventListener('resize', reflow);
window.visualViewport?.addEventListener('resize', reflow);
function requestFrame() {
  if (active && frameId === null) frameId = requestAnimationFrame(frame);
}
function frame(timestamp) {
  frameId = null;
  const dt = lastTime ? (timestamp - lastTime) / 1000 : 0;
  lastTime = timestamp;
  if (active) {
    const previousBoard = game.board;
    const wasFlying = game.phase === 'flying';
    const previousPressure = game.pressureState.rows;
    const flightFruit = game.flight?.fruit;
    game.step(dt);
    if (wasFlying && game.phase !== 'flying') {
      const resolved = game.lastResolution;
      if (game.phase === 'won') farmSound.play('won');
      else if (game.phase === 'lost') farmSound.play('lost');
      else if (resolved?.damaged?.length) farmSound.play('glass');
      else if (resolved?.dropped.length) farmSound.play('drop');
      else if (resolved?.popped.length) farmSound.play('pop');
    }
    if (reduceEffects.matches) {
      if (effects.length) effects = [];
    } else if (game.phase !== 'paused') {
      if (effects.length) effects = effects.filter((effect) => (effect.age += Math.min(.1, dt)) < (effect.falling ? .59 : .34));
      if (previousBoard !== game.board) {
        const { popped, dropped, damaged = [] } = game.lastResolution;
        for (const {cell} of damaged) {
          if (game.board.has(cell)) effects.push({ ...cellCenter(...parseKey(cell), game.pressureState.rows), age: 0, fruit: 'glass-shard', falling: false });
        }
        for (const [keys, falling] of [[popped, false], [dropped, true]]) {
          for (const key of keys) {
            effects.push({ ...cellCenter(...parseKey(key), previousPressure), age: 0, fruit: previousBoard.get(key) ?? flightFruit, falling });
          }
        }
      }
    }
    updateUI();
    paintIfChanged();
  }
  requestFrame();
}
