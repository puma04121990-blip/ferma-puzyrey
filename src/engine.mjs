import { makeGoalTracker } from './goal-tracker.mjs';
import { pressureAfter, offsetCellCenter } from './pressure.mjs';
import { fireHits } from './fire-cells.mjs';
import { readGlass, hitGlass } from './glass.mjs';
/** Deterministic, DOM-independent Bubble Shooter geometry and rules. Units: fruit diameter = 1. */
export const FRUITS = Object.freeze(['apple', 'pear', 'grape', 'orange', 'watermelon']);
export const CRATE = 'crate';
export const CHICK = 'chick';
export const COLS = 8;
export const MAX_ROWS = 9;
export const RADIUS = 0.5;
export const ROW_STEP = Math.sqrt(3) / 2;
export const FIELD_HEIGHT = 9.8;
export const ORIGIN = Object.freeze({ x: COLS / 2, y: 9.08 });
export const MAX_AIM_ANGLE = 1.23;
export const SHOT_SPEED = 13; // fruit diameters per second
const EPS = 1e-8;

export const cellKey = (row, col) => `${row}:${col}`;
export const parseKey = (key) => key.split(':').map(Number);
export const rowColumns = (row) => row % 2 === 0 ? COLS : COLS - 1;
export function validCell(row, col) {
  return Number.isInteger(row) && row >= 0 && row < MAX_ROWS &&
    Number.isInteger(col) && col >= 0 && col < rowColumns(row);
}
export function cellCenter(row, col, pressureRows = 0) {
  if (!validCell(row, col)) throw new RangeError(`Invalid cell ${row},${col}`);
  return offsetCellCenter({ x: col + 0.5 + (row % 2) * 0.5, y: RADIUS + row * ROW_STEP }, pressureRows, ROW_STEP);
}
export function neighbors(row, col) {
  if (!validCell(row, col)) return [];
  const offsets = row % 2 === 0
    ? [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]
    : [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]];
  return offsets.map(([dr, dc]) => [row + dr, col + dc])
    .filter(([r, c]) => validCell(r, c)).map(([r, c]) => cellKey(r, c));
}
export const glassAt = (value) => readGlass(value, FRUITS);
export const cellFruit = (value) => glassAt(value)?.fruit ?? value;

export function makeBoard(layout) {
  if (!Array.isArray(layout) || layout.length > MAX_ROWS) throw new TypeError('Invalid level rows');
  const board = new Map();
  layout.forEach((row, r) => {
    if (!Array.isArray(row) || row.length > rowColumns(r)) throw new TypeError(`Invalid row ${r}`);
    row.forEach((fruit, c) => {
      if (fruit == null) return;
      if (!FRUITS.includes(fruit) && fruit !== CRATE && fruit !== CHICK && !glassAt(fruit)) throw new TypeError(`Unknown fruit ${fruit}`);
      board.set(cellKey(r, c), fruit);
    });
  });
  return board;
}
export function groupFrom(board, startKey, match = (fruit, first) => fruit === first) {
  const first = board.get(startKey);
  if (!first) return [];
  const seen = new Set([startKey]), queue = [startKey];
  for (let i = 0; i < queue.length; ++i) {
    const [r, c] = parseKey(queue[i]);
    for (const key of neighbors(r, c)) {
      if (!seen.has(key) && board.has(key) && match(board.get(key), first)) {
        seen.add(key); queue.push(key);
      }
    }
  }
  return queue;
}
export function resolvePlacement(board, key, fruit) {
  if (!FRUITS.includes(fruit) || board.has(key)) throw new Error('Invalid placement');
  const [r, c] = parseKey(key);
  if (!validCell(r, c)) throw new RangeError('Outside grid');
  const next = new Map(board);
  next.set(key, fruit);
  const matched = groupFrom(next, key);
  const popped = matched.length >= 3 ? [...new Set(matched.flatMap(k => [
    k, ...neighbors(...parseKey(k)).filter(n => next.get(n) === CRATE)
  ]))] : [];
  const damaged = hitGlass(next, matched.length >= 3 ? matched.flatMap(k => neighbors(...parseKey(k))) : [], FRUITS);
  for (const k of popped) next.delete(k);
  return settleBoard(next, popped, damaged);
}

// The same helper drives the preview and the resolved shot. Ties follow FRUITS order.
export function rainbowChoice(board, cell) {
  if (!cell || board.has(cell) || !validCell(...parseKey(cell))) return null;
  let best = null, size = 0;
  for (const fruit of FRUITS) {
    const next = new Map(board);
    next.set(cell, fruit);
    const group = groupFrom(next, cell);
    if (group.length > size && group.length > 1) {
      size = group.length;
      best = { fruit, group };
    }
  }
  return best;
}

function settleBoard(next, popped, damaged = []) {
  const attached = new Set();
  const queue = [];
  for (const k of next.keys()) {
    if (parseKey(k)[0] === 0) { attached.add(k); queue.push(k); }
  }
  for (let i = 0; i < queue.length; i++) {
    const [row, col] = parseKey(queue[i]);
    for (const k of neighbors(row, col)) {
      if (next.has(k) && !attached.has(k)) { attached.add(k); queue.push(k); }
    }
  }
  const dropped = [];
  for (const k of next.keys()) if (!attached.has(k)) { dropped.push(k); next.delete(k); }
  return { board: next, popped, dropped, damaged, removed: popped.length + dropped.length };
}

export function bombCells(board, cell) {
  return cell ? [cell, ...neighbors(...parseKey(cell))].filter((k) => board.has(k) && board.get(k) !== CHICK) : [];
}
export function bombCenter(board, contact, pressureRows = 0) {
  return contact.kind === 'fruit' && board.has(contact.hitKey) ? contact.hitKey : snapCell(board, contact, pressureRows);
}
function resolveBomb(board, cell) {
  const next = new Map(board);
  const affected = bombCells(board, cell);
  const popped = affected.filter(key => !glassAt(board.get(key)));
  const damaged = hitGlass(next, affected, FRUITS);
  for (const k of popped) next.delete(k);
  return settleBoard(next, popped, damaged);
}

export function traceFire(board, target, pressureRows = 0) {
  const trace = traceShot(new Map(), target, ORIGIN, pressureRows);
  const cells = [...board].map(([key, value]) => ({
    key, ...cellCenter(...parseKey(key), pressureRows), protected: value === CHICK
  }));
  return { ...trace, targets: fireHits(trace.segments, cells), powerFire: true };
}

function resolveFire(board, targets) {
  const next = new Map(board);
  const popped = targets.filter(key => !glassAt(board.get(key)));
  const damaged = hitGlass(next, targets, FRUITS);
  for (const key of popped) next.delete(key);
  return settleBoard(next, popped, damaged);
}

function directionFor(target, origin) {
  if (!Number.isFinite(target?.x) || !Number.isFinite(target?.y)) throw new TypeError('Invalid aim target');
  // angle is measured from the upward vertical axis.
  const upAngle = Math.atan2(target.x - origin.x, Math.max(origin.y - target.y, 0.01));
  const a = Math.min(MAX_AIM_ANGLE, Math.max(-MAX_AIM_ANGLE, upAngle));
  return { x: Math.sin(a), y: -Math.cos(a), angle: a };
}
function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
/** Continuous ray / circle intersection: the projectile radius is included. */
function fruitHit(board, from, dir, limit, pressureRows) {
  let first = null;
  for (const key of board.keys()) {
    const [row, col] = parseKey(key);
    const center = cellCenter(row, col, pressureRows);
    const ox = center.x - from.x, oy = center.y - from.y;
    const along = ox * dir.x + oy * dir.y;
    const perpSq = ox * ox + oy * oy - along * along;
    if (perpSq > 4 * RADIUS * RADIUS + EPS) continue;
    const t = along - Math.sqrt(Math.max(0, 4 * RADIUS * RADIUS - perpSq));
    if (t > EPS && t <= limit + EPS && (!first || t < first.t)) first = { key, t };
  }
  return first;
}
/** An identical path drives both aiming preview and actual projectile animation. */
export function traceShot(board, target, origin = ORIGIN, pressureRows = 0) {
  const ceiling = RADIUS + pressureRows * ROW_STEP;
  const initial = directionFor(target, origin);
  const dir = { x: initial.x, y: initial.y };
  let from = { x: origin.x, y: origin.y };
  const segments = [];
  for (let bounce = 0; bounce <= 40; bounce++) {
    const left = RADIUS, right = COLS - RADIUS;
    const wallT = dir.x > EPS ? (right - from.x) / dir.x : dir.x < -EPS ? (left - from.x) / dir.x : Infinity;
    const ceilingT = (ceiling - from.y) / dir.y;
    const boundary = Math.min(wallT, ceilingT);
    if (!Number.isFinite(boundary) || boundary <= EPS) throw new Error('Invalid trajectory');
    const collision = fruitHit(board, from, dir, boundary, pressureRows);
    const kind = collision ? 'fruit' : ceilingT <= wallT + EPS ? 'ceiling' : 'wall';
    const t = collision?.t ?? boundary;
    const to = { x: from.x + dir.x * t, y: from.y + dir.y * t };
    if (kind === 'wall') to.x = dir.x < 0 ? left : right;
    if (kind === 'ceiling') to.y = ceiling;
    segments.push({ from, to, kind, hitKey: collision?.key ?? null, length: distance(from, to) });
    if (kind !== 'wall') {
      const totalLength = segments.reduce((n, s) => n + s.length, 0);
      return { segments, totalLength, contact: { ...to, kind, hitKey: collision?.key ?? null }, angle: initial.angle };
    }
    from = to;
    dir.x *= -1;
  }
  throw new Error('Too many bounces');
}
export function pathPoint(trace, travel) {
  let remaining = Math.max(0, travel);
  for (const segment of trace.segments) {
    if (remaining <= segment.length) {
      const t = segment.length ? remaining / segment.length : 1;
      return { x: segment.from.x + (segment.to.x - segment.from.x) * t,
        y: segment.from.y + (segment.to.y - segment.from.y) * t };
    }
    remaining -= segment.length;
  }
  return { x: trace.contact.x, y: trace.contact.y };
}
export function snapCell(board, contact, pressureRows = 0) {
  const candidates = [];
  if (contact.kind === 'fruit' && contact.hitKey && board.has(contact.hitKey)) {
    const [r, c] = parseKey(contact.hitKey);
    for (const key of neighbors(r, c)) if (!board.has(key)) candidates.push(key);
  } else if (contact.kind === 'ceiling') {
    for (let c = 0; c < COLS; c++) {
      const key = cellKey(0, c);
      if (!board.has(key)) candidates.push(key);
    }
  }
  candidates.sort((a, b) => {
    const da = distance(cellCenter(...parseKey(a), pressureRows), contact);
    const db = distance(cellCenter(...parseKey(b), pressureRows), contact);
    return da - db || a.localeCompare(b);
  });
  return candidates[0] ?? null;
}
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const DEMO_LEVEL = Object.freeze({
  label: 'Демонстрационный уровень',
  shots: 19,
  seed: 20261206,
  rows: [
    ['apple', 'apple', 'grape', 'grape', 'pear', 'pear', 'orange', 'orange'],
    ['apple', 'grape', 'grape', 'pear', 'pear', 'orange', 'watermelon'],
    ['grape', 'grape', 'pear', 'pear', 'orange', 'watermelon', 'watermelon', 'orange'],
    ['grape', 'pear', 'pear', 'orange', 'watermelon', 'watermelon', 'orange'],
    [null, null, null, 'apple', 'apple', null, null, null]
  ]
});
export class BubbleGame {
  constructor({ rows = DEMO_LEVEL.rows, shots = DEMO_LEVEL.shots,
    seed = DEMO_LEVEL.seed, current, next, goal = null, bombs = 0, rainbows = 0, fires = 0, pressure = null } = {}) {
    if (!Number.isInteger(shots) || shots <= 0) throw new RangeError('shots must be positive');
    this.board = makeBoard(rows);
    const goals = Array.isArray(goal) ? goal : goal ? [goal] : [];
    if ((Array.isArray(goal) && !goals.length) || goals.some(entry =>
      !entry || !(FRUITS.includes(entry.fruit) || entry.fruit === CHICK))) {
      throw new RangeError('Impossible harvest goal');
    }
    try { this.goalTracker = goals.length ? makeGoalTracker(this.board, goals, cellFruit) : null; }
    catch { throw new RangeError('Impossible harvest goal'); }
    if (!Number.isInteger(bombs) || bombs < 0) throw new RangeError('Invalid bomb count');
    this.goal = goals.length === 1 ? {...goals[0]} : null;
    this.harvested = 0;
    this.bombs = bombs;
    if (!Number.isInteger(rainbows) || rainbows < 0) throw new RangeError('Invalid rainbow count');
    this.rainbows = rainbows;
    if (!Number.isInteger(fires) || fires < 0) throw new RangeError('Invalid fire count');
    this.fires = fires;
    this.random = seededRandom(seed);
    this.shots = shots;
    this.initialShots = shots;
    if (pressure && pressure.maxRows > 3) throw new RangeError('Pressure may lower the field at most three rows');
    this.pressure = pressure ? {...pressure} : null;
    this.pressureState = pressure ? pressureAfter({...pressure,shots:0}) : {rows:0,shifted:false,inShots:null};
    this.phase = this.board.size === 0 ? 'won' : 'ready';
    this.score = 0;
    this.current = current ?? this.chooseFruit();
    this.next = next ?? this.chooseFruit();
    this.aimPath = null;
    this.flight = null;
    this.lastResolution = null;
    this.pauseFrom = null;
  }
  availableFruits(includeCovered = false) {
    const exposed = new Set();
    const covered = new Set();
    for (const cell of this.board.values()) {
      if (FRUITS.includes(cell)) exposed.add(cell);
      else {
        const glass = glassAt(cell);
        if (glass) covered.add(glass.fruit);
      }
    }
    return [...(includeCovered ? new Set([...exposed, ...covered]) : exposed.size ? exposed : covered)].sort();
  }
  chooseFruit(available = this.availableFruits()) {
    const types = available.length ? available : FRUITS;
    return types[Math.floor(this.random() * types.length)];
  }
  reconcileQueue() {
    const available = this.availableFruits(true);
    if (!available.length) return;
    if (!available.includes(this.current)) this.current = this.chooseFruit();
    if (!available.includes(this.next)) this.next = this.chooseFruit();
  }
  aim(target, powerFire = false) {
    if (this.phase !== 'ready' && this.phase !== 'aiming') return null;
    this.aimPath = powerFire ? traceFire(this.board, target, this.pressureState.rows) : traceShot(this.board, target, ORIGIN, this.pressureState.rows);
    this.phase = 'aiming';
    return this.aimPath;
  }
  cancelAim() {
    if (this.phase === 'aiming') { this.aimPath = null; this.phase = 'ready'; return true; }
    return false;
  }
  swap() {
    if (this.phase !== 'ready' && this.phase !== 'aiming') return false;
    [this.current, this.next] = [this.next, this.current];
    return true;
  }
  fire(target, bomb = false, rainbow = false, powerFire = false) {
    if (this.phase !== 'ready' && this.phase !== 'aiming') return false;
    if (Number(bomb) + Number(rainbow) + Number(powerFire) > 1 ||
        (bomb && !this.bombs) || (rainbow && !this.rainbows) || (powerFire && !this.fires)) return false;
    const path = target ? (powerFire ? traceFire(this.board, target, this.pressureState.rows) : traceShot(this.board, target, ORIGIN, this.pressureState.rows)) : this.aimPath;
    if (!path || Boolean(path.powerFire) !== powerFire || (powerFire && !path.targets.length)) return false;
    const rainbowFruit = rainbow ? rainbowChoice(this.board, snapCell(this.board, path.contact, this.pressureState.rows))?.fruit : null;
    if (rainbow && !rainbowFruit) return false;
    this.flight = { ...path, travel: 0, fruit: bomb ? 'bomb' : rainbow ? 'rainbow' : powerFire ? 'fireball' : this.current,
      bomb, rainbowFruit, position: { ...ORIGIN } };
    this.shots -= 1;
    if (bomb) this.bombs -= 1;
    else if (rainbow) this.rainbows -= 1;
    else if (powerFire) this.fires -= 1;
    else {
      this.current = this.next;
      this.next = this.chooseFruit();
    }
    this.aimPath = null;
    this.phase = 'flying';
    return true;
  }
  step(seconds) {
    if (this.phase !== 'flying') return false;
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('Invalid dt');
    this.flight.travel += Math.min(seconds, 0.1) * SHOT_SPEED;
    this.flight.position = pathPoint(this.flight, this.flight.travel);
    if (this.flight.travel < this.flight.totalLength) return true;
    this.phase = 'resolving';
    const cell = this.flight.powerFire ? this.flight.targets[0] : this.flight.bomb ? bombCenter(this.board, this.flight.contact, this.pressureState.rows) : snapCell(this.board, this.flight.contact, this.pressureState.rows);
    if (!cell) {
      this.lastResolution = { blocked: true, popped: [], dropped: [], removed: 0 };
      this.phase = 'lost';
    } else {
      const resolved = this.flight.powerFire ? resolveFire(this.board, this.flight.targets) : this.flight.bomb ? resolveBomb(this.board, cell) : resolvePlacement(this.board, cell, this.flight.rainbowFruit ?? this.flight.fruit);
      this.goalTracker?.remove([...resolved.popped, ...resolved.dropped]);
      this.harvested = this.goalTracker?.summary().reduce((sum, item) => sum + item.have, 0) ?? 0;
      this.score += [...resolved.popped, ...resolved.dropped].filter(k => ![CRATE, CHICK].includes(this.board.get(k))).length;
      this.board = resolved.board;
      this.lastResolution = { ...resolved, cell, blocked: false };
      const won = this.goalTracker ? this.goalTracker.complete : this.board.size === 0;
      if (this.pressure) this.pressureState = pressureAfter({
        ...this.pressure, shots: this.initialShots-this.shots, won
      });
      this.phase = won ? 'won'
        : (this.shots === 0 || [...this.board.keys()].some(k =>
          parseKey(k)[0] + this.pressureState.rows >= MAX_ROWS - 1)) ? 'lost' : 'ready';
      if (this.phase === 'ready') this.reconcileQueue();
    }
    this.flight = null;
    return true;
  }
  pause() {
    if (this.phase === 'paused' || this.phase === 'won' || this.phase === 'lost') return false;
    this.pauseFrom = this.phase;
    this.phase = 'paused';
    return true;
  }
  resume() {
    if (this.phase !== 'paused') return false;
    this.phase = this.pauseFrom;
    this.pauseFrom = null;
    return true;
  }
}
