const level = (id, label, shots, seed, current, next, rows, goal = null, bombs = 0) =>
  Object.freeze({ id, label, shots, seed, current, next, goal: goal && Object.freeze(goal), bombs, rows: Object.freeze(rows.map(Object.freeze)) });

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
  ], { fruit: G, count: 6 }),
  level('orchard-4', 'Уровень 4', 15, 908, W, G, [
    [P,P,G,G,O,O,A,A], [P,G,G,O,O,A,A], [P,P,G,_,O,_,A,A], [W,W,G,_,O,A,A], [_,W,W,_,_,_,A],
  ]),
  level('orchard-5', 'Уровень 5', 15, 651, O, W, [
    [O,O,_,A,A,_,W,W], [O,O,_,A,_,W,W], [P,P,_,A,A,_,G,G], [P,P,_,A,_,G,G], [_,P,_,W,W,_,G],
  ], { fruit: A, count: 5 }, 1),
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

export const PROGRESS_KEY = 'babyl-farms:campaign:v1';

function normalize(value) {
  const tutorial = value?.tutorial === true;
  const stars = {};
  if (tutorial) {
    for (const { id } of CHAPTER) {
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
  return index === 0 || !!(CHAPTER[index - 1] && progress.stars[CHAPTER[index - 1].id]);
}

export function ratingFor(shots, remaining) {
  return remaining >= Math.ceil(shots / 2) ? 3 : remaining >= Math.ceil(shots / 4) ? 2 : 1;
}

export function recordWin(progress, id, storage, rating = 1) {
  let next = normalize(progress);
  const index = CHAPTER.findIndex((entry) => entry.id === id);
  if (id === TUTORIAL.id) next.tutorial = true;
  if (index >= 0 && next.tutorial && levelUnlocked(next, index) && Number.isInteger(rating) && rating >= 1 && rating <= 3) {
    next.stars[id] = Math.max(next.stars[id] ?? 0, rating);
    next = normalize(next);
  }
  try { storage?.setItem(PROGRESS_KEY, JSON.stringify(next)); } catch {}
  return next;
}
