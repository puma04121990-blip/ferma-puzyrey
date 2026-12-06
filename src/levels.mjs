const level = (id, label, shots, seed, current, next, rows) =>
  Object.freeze({ id, label, shots, seed, current, next, rows: Object.freeze(rows.map(Object.freeze)) });

export const TUTORIAL = level('tutorial', 'Обучение', 1, 142, 'apple', 'apple', [
  [null, null, null, 'apple', 'apple'],
]);
export const FIRST_LEVEL = level('orchard-1', 'Уровень 1', 12, 663, 'apple', 'pear', [
  ['apple', 'apple', 'pear', 'pear', 'grape', 'grape', 'orange', 'orange'],
  ['apple', 'apple', 'pear', 'pear', 'grape', 'grape', 'orange'],
  [null, 'apple', 'pear', null, 'grape', 'grape', 'orange'],
]);
export const PROGRESS_KEY = 'babyl-farms:campaign:v1';

function normalize(value) {
  return {
    tutorial: value?.tutorial === true,
    orchard: value?.tutorial === true && value?.orchard === true,
  };
}

export function readProgress(storage) {
  try {
    return normalize(JSON.parse(storage?.getItem(PROGRESS_KEY) ?? 'null'));
  } catch {
    return normalize(null);
  }
}

export function recordWin(progress, id, storage) {
  const next = normalize(progress);
  if (id === TUTORIAL.id) next.tutorial = true;
  if (id === FIRST_LEVEL.id && next.tutorial) next.orchard = true;
  try { storage?.setItem(PROGRESS_KEY, JSON.stringify(next)); } catch {}
  return next;
}
