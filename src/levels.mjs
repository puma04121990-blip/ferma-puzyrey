import { CHICK, CRATE, FRUITS, makeBoard, neighbors, parseKey } from './engine.mjs';
const level = (id, label, shots, seed, current, next, rows, goal = null, bombs = 0, hint = '', rainbows = 0) =>
  Object.freeze({ id, label, shots, seed, current, next, goal: goal && Object.freeze(goal), bombs, hint, rainbows, rows: Object.freeze(rows.map(Object.freeze)) });

export const TUTORIAL = level('tutorial', 'Обучение', 1, 142, 'apple', 'apple', [
  [null, null, null, 'apple', 'apple'],
]);
export const FIRST_LEVEL = level('orchard-1', 'Уровень 1', 12, 663, 'apple', 'pear', [
  ['apple', 'apple', 'pear', 'pear', 'grape', 'grape', 'orange', 'orange'],
  ['apple', 'apple', 'pear', 'pear', 'grape', 'grape', 'orange'],
  [null, 'apple', 'pear', null, 'grape', 'grape', 'orange'],
]);
const A = 'apple', P = 'pear', G = 'grape', O = 'orange', W = 'watermelon', _ = null;
export const CHAPTER = Object.freeze([
  FIRST_LEVEL,
  // Long bands expose a different run on each side.
  level('orchard-2', 'Уровень 2', 12, 731, P, A, [
    [A,A,A,P,P,O,O,O], [A,A,P,P,P,O,O], [A,_,P,P,_,O,O], [_,A,_,P,_,O],
  ]),
  // Remove the stem above the grapes and the whole bunch comes down.
  level('orchard-3', 'Уровень 3', 13, 1441, P, A, [
    [A,A,_,P,P,_,O,O], [A,_,_,P,_,_,O], [A,A,_,G,G,_,O,O], [_,_,G,G,G], [_,_,_,G,G],
  ], { fruit: G, count: 6 }, 0, 'Сними виноград: упавшие грозди тоже считаются.'),
  level('orchard-4', 'Уровень 4', 15, 908, W, G, [
    [P,P,G,G,O,O,A,A], [P,G,G,O,O,A,A], [P,P,G,_,O,_,A,A], [W,W,G,_,O,A,A], [_,W,W,_,_,_,A],
  ], null, 0, 'Нужен другой плод? Нажми обмен рядом с пушкой.'),
  level('orchard-5', 'Уровень 5', 15, 651, O, W, [
    [O,O,_,A,A,_,W,W], [O,O,_,A,_,W,W], [P,P,_,A,A,_,G,G], [P,P,_,A,_,G,G], [_,P,_,W,W,_,G],
  ], { fruit: A, count: 5 }, 1, 'Нажми бомбу, затем целься. Она не обязательна.'),
  level('orchard-6', 'Уровень 6', 16, 1532, G, P, [
    [A,A,P,P,G,G,W,W], [A,P,P,G,G,W,W], [A,O,O,P,_,G,W,W], [O,O,P,_,G,G,W],
    [_,O,O,_,A,A,W,W], [_,_,O,_,A],
  ]),
  level('orchard-7', 'Уровень 7', 17, 9571, W, P, [
    [G,G,A,A,O,O,P,P], [G,A,A,O,O,P,P], [G,W,W,A,_,O,P,P], [G,W,A,A,O,P,P],
    [_,W,W,_,O,O,_,P], [_,W,_,O,O,_,P],
  ]),
  level('orchard-8', 'Уровень 8', 18, 2204, O, G, [
    [A,A,P,P,G,G,W,W], [A,P,P,G,G,W,W], [O,O,A,A,G,G,P,P], [O,O,A,A,G,P,P],
    [_,O,O,A,_,G,P,P], [_,O,A,A,G,P,P], [_,_,A,_,G,G,_,P],
  ]),
]);

const C = CRATE;
const BERRY = Object.freeze([
  level('berry-9', 'Уровень 9', 12, 405, P, A, [
    [A,A,_,P,P,_,O,O], [_,_,_,P,_,_,O], [_,_,_,G,G,_,O], [_,_,G,G,G], [_,_,_,G,G],
  ], { fruit: G, count: 7 }, 0, 'Сними опору — гроздь упадёт целиком.'),
  level('berry-10', 'Уровень 10', 10, 290, A, P, [
    [A,A,_,_,_,P,P,P], [_,P,P,P,P,P,P], [_,P,P,P,P,_,_], [_,_,P,P],
  ], { fruit: A, count: 2 }, 0, 'Обменяй плод. Убери груши, затем попробуй отскок слева.'),
  level('berry-11', 'Уровень 11', 9, 511, P, A, [
    [_,_,P,C,P], [_,P,P,_,P], [_,_,P,_,P],
  ], null, 0, 'Собери совпадение рядом с ящиком, чтобы его разбить.'),
  level('berry-12', 'Уровень 12', 12, 655, P, A, [
    [_,_,P,P,A,A], [_,_,P,C,A], [_,_,G,G,G,A], [_,_,G,G,G,A],
  ], { fruit: G, count: 6 }, 0, 'Убери ящик или отрежь опору у винограда.'),
  level('berry-13', 'Уровень 13', 8, 181, A, P, [
    [_,A,A,_,_,P,P], [_,A,_,_,P,P],
  ], null, 0, 'Короткая передышка: очисти обе грозди.'),
  level('berry-14', 'Уровень 14', 10, 314, G, P, [
    [_,_,P,P,_,G,G], [_,_,P,_,G,G], [_,_,P,_,G],
  ], null, 0, 'Попробуй радугу: она подбирает цвет соседней группы.', 1),
  level('berry-15', 'Уровень 15', 12, 215, O, P, [
    [_,O,O,_,_,P,P], [_,O,C,_,C,P], [_,_,G,G,G,G], [_,_,G,G,G],
  ], {fruit:G, count:6}, 0, 'Выбери, с какого края снять опору.'),
  level('berry-16', 'Уровень 16', 10, 416, A, P, [
    [_,_,A,A,_,_,P,P], [_,_,A,_,_,_,P], [_,_,_,CHICK,_,_,P],
  ], {fruit:CHICK, count:1}, 0, 'Сними опору над цыплёнком, чтобы он спустился.'),
  level('berry-17', 'Уровень 17', 9, 217, G, O, [
    [_,_,O,O], [_,_,C,O], [_,_,G,G,_,_,G], [_,_,G,_,_,G,G], [_,_,G,G,G,G],
  ], null, 0, 'Короткая чистка: поищи общую опору.'),
  level('berry-18', 'Уровень 18', 15, 618, P, O, [
    [_,P,P,_,_,O,O], [_,P,C,_,C,O], [_,_,CHICK,_,_,CHICK], [_,_,G,_,G,G],
  ], {fruit:CHICK, count:2}, 0, 'Освободи обоих цыплят: убери опоры над ними.'),
]);
const orchardStops = [[38,87.6], [22,74], [49,67], [74,57], [49,51.8], [31,38.5], [57,34.4], [74,20.8]];
const berryStops = [[23,80], [70,80], [76,65], [30,65], [22,50], [71,50], [75,35], [28,35], [23,20], [71,20]];
const chapter = (id, name, levels, stops) => Object.freeze({id, name, levels, stops: Object.freeze(stops.map(Object.freeze))});
export const CHAPTERS = Object.freeze([chapter('orchard', 'Сад', CHAPTER, orchardStops),
  chapter('berry', 'Ягодные ряды', BERRY, berryStops)]);
export const CAMPAIGN = Object.freeze(CHAPTERS.flatMap(entry => entry.levels));
export function validateCampaign(chapters = CHAPTERS) {
  const ids = new Set([TUTORIAL.id]), chapterIds = new Set();
  for (const { id, levels, stops } of chapters) {
    if (!id || chapterIds.has(id) || !levels.length || levels.length !== stops.length ||
        stops.some(s => s.length !== 2 || s.some(n => !Number.isFinite(n) || n < 10 || n > 90))) throw new Error('Invalid chapter: ' + id);
    chapterIds.add(id);
    for (const data of levels) {
      if (!data.id || ids.has(data.id) || !Number.isInteger(data.shots) || data.shots < 1 ||
          !Number.isInteger(data.seed) || !Number.isInteger(data.rainbows) || data.rainbows < 0 || ![data.current, data.next].every(type => FRUITS.includes(type))) throw new Error('Invalid level: ' + data.id);
      ids.add(data.id);
      const board = makeBoard(data.rows);
      const values = [...board.values()];
      if (!values.some(type => FRUITS.includes(type)) || (data.goal &&
          (!(FRUITS.includes(data.goal.fruit) || data.goal.fruit === CHICK) || !Number.isInteger(data.goal.count) || data.goal.count < 1 ||
           values.filter(type => type === data.goal.fruit).length < data.goal.count))) throw new Error('Invalid objective: ' + data.id);
      const connected = new Set([...board.keys()].filter(k => parseKey(k)[0] === 0));
      for (const key of connected) for (const n of neighbors(...parseKey(key))) if (board.has(n)) connected.add(n);
      if (connected.size !== board.size) throw new Error('Unsupported cells: ' + data.id);
    }
  }
  return true;
}

export const PROGRESS_KEY = 'babyl-farms:campaign:v1';

function normalize(value) {
  const tutorial = value?.tutorial === true;
  const stars = {};
  if (tutorial) {
    for (const { id } of CAMPAIGN) {
      const rating = value?.stars?.[id] ?? (id === FIRST_LEVEL.id && value?.orchard === true ? 1 : 0);
      if (!Number.isInteger(rating) || rating < 1 || rating > 3) break;
      stars[id] = rating;
    }
  }
  return { tutorial, orchard: !!stars[FIRST_LEVEL.id], stars };
}

export function readProgress(storage) {
  try {
    return normalize(JSON.parse(storage?.getItem(PROGRESS_KEY) ?? 'null'));
  } catch {
    return normalize(null);
  }
}

export function levelUnlocked(progress, index) {
  return index === 0 || !!(CAMPAIGN[index - 1] && progress.stars[CAMPAIGN[index - 1].id]);
}

export function ratingFor(shots, remaining) {
  return remaining >= Math.ceil(shots / 2) ? 3 : remaining >= Math.ceil(shots / 4) ? 2 : 1;
}

export function recordWin(progress, id, storage, rating = 1) {
  let next = normalize(progress);
  const index = CAMPAIGN.findIndex((entry) => entry.id === id);
  if (id === TUTORIAL.id) next.tutorial = true;
  if (index >= 0 && next.tutorial && levelUnlocked(next, index) && Number.isInteger(rating) && rating >= 1 && rating <= 3) {
    next.stars[id] = Math.max(next.stars[id] ?? 0, rating);
    next = normalize(next);
  }
  try { storage?.setItem(PROGRESS_KEY, JSON.stringify(next)); } catch {}
  return next;
}
