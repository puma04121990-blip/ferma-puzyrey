import { makeGoalTracker } from './goal-tracker.mjs';
import { POND_LEVELS } from './pond-levels.mjs';
import { CHICK, CRATE, FRUITS, makeBoard, neighbors, parseKey, cellFruit } from './engine.mjs';
const level = (id, label, shots, seed, current, next, rows, goal = null, bombs = 0, hint = '', rainbows = 0, fires = 0, pressure = null) =>
  Object.freeze({ id, label, shots, seed, current, next, goal: Array.isArray(goal) ? Object.freeze(goal.map(Object.freeze)) : goal && Object.freeze(goal), bombs, hint, rainbows, fires, pressure:pressure && Object.freeze(pressure), rows: Object.freeze(rows.map(Object.freeze)) });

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
const covered = (fruit) => 'glass:' + fruit + ':2';
const GREENHOUSE = Object.freeze([
  level('greenhouse-19', 'Уровень 19', 12, 719, A, O, [
    [A,A,covered(P),O,O], [A,A,P,O,O], [A,_,P,O],
  ], null, 0, 'Совпадение рядом трескает стекло. Ещё одно открывает плод.'),
  level('greenhouse-20', 'Уровень 20', 10, 720, O, A, [
    [_,_,O,O,_,A,A], [_,_,O,_,_,A], [_,_,covered(G),covered(G),_,A],
    [_,_,covered(G),_,_,A],
  ], {fruit:G,count:3}, 0, 'Сними опору: виноград под стеклом тоже падает и засчитывается.'),
  level('greenhouse-21', 'Уровень 21', 12, 721, A, P, [
    [_,A,A,C,P,P,_,O], [_,A,covered(P),P,P,_,O], [_,A,covered(P),P,_,_,O],
  ], null, 0, 'Ящик ломается сразу, стекло выдерживает два воздействия.'),
  level('greenhouse-22', 'Уровень 22', 13, 722, P, O, [
    [_,P,P,_,_,O,O], [_,P,C,_,C,O], [_,_,covered(G),G,G,covered(G)],
    [_,_,G,G,G], [_,_,_,G,G],
  ], {fruit:G,count:8}, 0, 'Есть выбор: расчисти проход или сними целую гроздь с опор.'),
  level('greenhouse-23', 'Уровень 23', 12, 723, O, P, [
    [_,O,O,covered(P),P,P,_,A], [_,O,_,P,P,_,A], [_,_,P,_,_,_,A],
  ], null, 0, 'Убери боковую опору или расчисти стекло.'),
  level('greenhouse-24', 'Уровень 24', 11, 724, A, O, [
    [_,A,A,covered(O),O,O], [_,A,_,O,O], [_,A,C,_,O], [_,_,P,P],
  ], null, 0, 'Попробуй Огонь: он выделяет до трёх клеток на пути.', 0, 1),
  level('greenhouse-25', 'Уровень 25', 12, 725, G, P, [
    [_,G,G,_,P,P], [_,G,covered(A),_,P], [_,_,A,A,covered(A),P],
    [_,_,A,A,A],
  ], {fruit:A,count:6}, 0, 'Сними яблоки с опор или открой проход к ним.'),
  level('greenhouse-26', 'Уровень 26', 12, 726, P, O, [
    [_,P,P,_,_,O,O], [_,P,C,_,covered(O),O], [_,_,CHICK,_,_,CHICK],
  ], {fruit:CHICK,count:2}, 0, 'Цыплята спустятся целыми, когда уберёшь обе опоры.'),
  level('greenhouse-27', 'Уровень 27', 8, 727, G, O, [
    [_,G,G,_,O,O], [_,G,_,O], [_,_,_,O],
  ], null, 0, 'Передышка: две короткие грозди.'),
  level('greenhouse-28', 'Уровень 28', 15, 728, P, O, [
    [_,P,P,_,_,O,O], [_,P,covered(A),_,C,O], [_,_,A,A,A,covered(A)],
    [_,_,A,C,A], [_,_,A,A,A],
  ], {fruit:A,count:9}, 0, 'Финальный сбор: проверь опоры, ящики и стекло.', 0, 1),
]);
const POND = Object.freeze(POND_LEVELS.map(c =>
  level(c.id,c.label,c.shots,c.seed,c.current,c.next,c.rows,c.goal,0,c.hint)));
const MILL = Object.freeze([
  level('mill-39','Уровень 39',12,1039,A,O,[
    [_,A,A,_,_,O,O], [_,A,C,_,C,O], [_,_,P,P,P,P], [_,_,P,P],
  ], null, 0, 'Убери длинную опору, чтобы освободить нижний ряд.'),
  level('mill-40','Уровень 40',12,1040,P,O,[
    [_,P,P,_,_,O,O], [_,P,C,_,C,O], [_,_,G,G,G,G], [_,_,G,G],
  ], {fruit:G,count:6}, 0, 'Следи за счётчиком: поле опускается после выстрелов.', 0, 0, {every:1,maxRows:1}),
  level('mill-41','Уровень 41',13,1041,O,A,[
    [_,O,O,_,_,A,A], [_,O,C,_,C,A], [_,_,CHICK,_,_,CHICK],
    [_,G,G,_,P,P],
  ], {fruit:CHICK,count:2}, 0, 'Сними обе опоры, пока поле не опустилось.', 0, 0, {every:2,maxRows:2}),
  level('mill-42','Уровень 42',10,1042,G,W,[
    [_,G,G,_,_,W,W], [_,G,_,_,W,W], [_,_,_,_,_,W],
  ], null, 0, 'Короткая передышка. На этом уровне поле не опускается.'),
  level('mill-43','Уровень 43',13,1043,O,P,[
    [_,O,O,_,_,P,P], [_,O,C,_,C,P], [_,_,covered(A),A,A,covered(A)], [_,_,A,A,A],
  ], {fruit:A,count:6}, 0, 'Можно снять урожай с опоры вместе со стеклом.', 0, 0, {every:1,maxRows:1}),
  level('mill-44','Уровень 44',14,1044,A,O,[
    [_,A,A,P,P,O,O], [_,A,C,P,C,O], [_,_,CHICK,_,CHICK,_,_],
    [_,G,G,_,P,P],
  ], {fruit:CHICK,count:2}, 0, 'Поле опускается. Сначала определи, какая опора держит каждого цыплёнка.', 0, 0, {every:2,maxRows:2}),
  level('mill-45','Уровень 45',10,1045,P,W,[
    [_,P,P,_,W,W], [_,P,_,W,W], [_,P,_,_,W],
  ], null, 0, 'Два края, два цвета. Поле не опускается.'),
  level('mill-46','Уровень 46',14,1046,G,A,[
    [_,G,G,_,_,A,A], [_,G,covered(O),_,C,A], [_,_,O,O,O,covered(O)],
    [_,_,O,O,O],
  ], {fruit:O,count:7}, 0, 'Поле может опуститься дважды. Подготовь выход к обеим опорам.', 0, 0, {every:2,maxRows:2}),
  level('mill-47','Уровень 47',9,1047,A,P,[
    [_,A,A,_,_,P,P], [_,A,C,_,P,P], [_,_,A,_,_,P],
  ], null, 0, 'Короткая чистка перед финалом.'),
  level('mill-48','Уровень 48',12,1048,P,O,[
    [P,P,_,A,A,_,O,O], [P,_,_,A,_,_,O], [C,_,_,covered(A),_,_,C,O], [CHICK,_,_,CHICK,_,_,CHICK],
  ], {fruit:CHICK,count:3}, 0, 'Освободи троих до нижней линии. Выигрышный выстрел отменяет сдвиг.', 0, 0, {every:2,maxRows:2}),
]);
const collect = (...targets) => targets.map(([fruit,count])=>({fruit,count}));
const FESTIVAL = Object.freeze([
  level('festival-49','Уровень 49',11,1149,A,G,[
    [_,A,A,_,_,G,G],[_,A,_,_,G,G],
  ], collect([A,3],[G,4]), 0, 'Собери оба вида. Одного заполненного счётчика недостаточно.'),
  level('festival-50','Уровень 50',12,1150,P,O,[
    [_,P,P,_,_,O,O],[_,P,C,_,C,O],[_,_,CHICK,_,_,CHICK],[_,_,A,_,G,G],
  ], {fruit:CHICK,count:2}, 0, 'У каждого цыплёнка своя опора.'),
  level('festival-51','Уровень 51',12,1151,O,W,[
    [_,O,O,_,W,W],[_,O,C,W,W],[_,_,O,_,W],
  ], null, 0, 'Расчисти обе стороны. Поле один раз опустится.',0,0,{every:1,maxRows:1}),
  level('festival-52','Уровень 52',13,1152,P,O,[
    [_,P,P,_,_,O,O],[_,P,C,_,covered(G),O],[_,_,A,A,_,G,G],[_,_,A,_,G,G],
  ], collect([A,3],[G,5]), 0, 'Открой два пути к урожаю: через ящик и через стекло.'),
  level('festival-53','Уровень 53',8,1153,A,W,[
    [_,A,A,_,W,W],[_,A,_,W,W],
  ], null, 0, 'Передышка: две короткие грозди.'),
  level('festival-54','Уровень 54',14,1154,A,O,[
    [_,A,A,_,_,O,O],[_,A,C,_,C,O],[_,_,P,_,_,G,G],[_,_,P,_,G,G],
  ], collect([P,2],[G,4]), 0, 'Выбери, какой урожай собрать первым.'),
  level('festival-55','Уровень 55',12,1155,G,A,[
    [_,G,G,A,A,_,O,O],[_,G,_,A,A,O,O],[_,G,_,_,A,O],
  ], null, 0, 'Радуга поможет, но поле можно очистить обычными выстрелами.',1),
  level('festival-56','Уровень 56',14,1156,P,A,[
    [P,P,_,A,A,_,O,O],[P,_,_,A,_,_,O],[C,_,_,covered(A),_,_,C,O],[CHICK,_,_,CHICK,_,_,CHICK],
  ], {fruit:CHICK,count:3}, 0, 'Убери опоры, не обязательно разбивать каждый плод.'),
  level('festival-57','Уровень 57',14,1157,A,P,[
    [_,A,A,_,_,P,P],[_,A,C,_,covered(W),P],[_,_,O,O,_,W,W],[_,_,O,_,W,W],
  ], collect([O,3],[W,5]), 0, 'Оба счётчика должны заполниться. Следи за сдвигом.',0,0,{every:1,maxRows:1}),
  level('festival-58','Уровень 58',9,1158,G,O,[
    [_,G,G,_,O,O],[_,G,C,_,O],[_,_,G,_,O],
  ], null, 0, 'Срежь опору у края ящика.'),
  level('festival-59','Уровень 59',13,1159,O,P,[
    [_,O,O,covered(P),P,P],[_,O,C,P,P],[_,O,_,P,P],[_,_,G,G],
  ], null, 0, 'Огонь может помочь расчистить путь. Он не обязателен.',0,1),
  level('festival-60','Уровень 60',15,1160,P,O,[
    [_,P,P,_,_,O,O],[_,P,C,_,C,O],[_,_,covered(A),A,_,covered(G),G],[_,_,A,A,_,G,G],
  ], collect([A,4],[G,4]), 0, 'К празднику нужны яблоки и виноград. Порядок выбираешь ты.'),
]);
const orchardStops = [[38,87.6], [22,74], [49,67], [74,57], [49,51.8], [31,38.5], [57,34.4], [74,20.8]];
const berryStops = [[23,80], [70,80], [76,65], [30,65], [22,50], [71,50], [75,35], [28,35], [23,20], [71,20]];
const glassStops = [[23,80], [69,80], [76,65], [27,65], [23,50], [70,50], [73,35], [30,35], [22,20], [69,20]];
const pondStops = [[28,80], [72,80], [76,65], [28,65], [22,50], [68,50], [74,35], [30,35], [24,20], [70,20]];
const millStops = [[22,80], [70,80], [73,65], [28,65], [23,50], [70,50], [76,35], [30,35], [23,20], [70,20]];
const festivalStops = [[18,77],[48,77],[82,77],[81,58],[49,58],[18,58],[18,40],[50,40],[82,40],[80,21],[49,21],[18,21]];
const chapter = (id, name, levels, stops) => Object.freeze({id, name, levels, stops: Object.freeze(stops.map(Object.freeze))});
export const CHAPTERS = Object.freeze([chapter('orchard', 'Сад', CHAPTER, orchardStops),
  chapter('berry', 'Ягодные ряды', BERRY, berryStops),
  chapter('greenhouse', 'Теплица', GREENHOUSE, glassStops),
  chapter('pond', 'Пруд', POND, pondStops),
  chapter('mill', 'Мельница', MILL, millStops),
  chapter('festival', 'Праздник урожая', FESTIVAL, festivalStops)]);
export const CAMPAIGN = Object.freeze(CHAPTERS.flatMap(entry => entry.levels));
export function validateCampaign(chapters = CHAPTERS) {
  const ids = new Set([TUTORIAL.id]), chapterIds = new Set();
  for (const { id, levels, stops } of chapters) {
    if (!id || chapterIds.has(id) || !levels.length || levels.length !== stops.length ||
        stops.some(s => s.length !== 2 || s.some(n => !Number.isFinite(n) || n < 10 || n > 90))) throw new Error('Invalid chapter: ' + id);
    chapterIds.add(id);
    for (const data of levels) {
      if (data.pressure && (!Number.isInteger(data.pressure.every) || data.pressure.every < 1 ||
          !Number.isInteger(data.pressure.maxRows) || data.pressure.maxRows < 1 || data.pressure.maxRows > 3)) {
        throw new Error('Invalid pressure rule: ' + data.id);
      }
      if (!data.id || ids.has(data.id) || !Number.isInteger(data.shots) || data.shots < 1 ||
          !Number.isInteger(data.seed) || !Number.isInteger(data.rainbows) || data.rainbows < 0 || !Number.isInteger(data.fires) || data.fires < 0 || ![data.current, data.next].every(type => FRUITS.includes(type))) throw new Error('Invalid level: ' + data.id);
      ids.add(data.id);
      const board = makeBoard(data.rows);
      const values = [...board.values()].map(cellFruit);
      if (!values.some(type => FRUITS.includes(type))) throw new Error('Invalid objective: ' + data.id);
      if (data.goal) {
        const goals = Array.isArray(data.goal) ? data.goal : [data.goal];
        if (!goals.length || goals.some(entry => !entry || !(FRUITS.includes(entry.fruit) || entry.fruit === CHICK))) {
          throw new Error('Invalid objective: ' + data.id);
        }
        try { makeGoalTracker(board,goals,cellFruit); } catch { throw new Error('Invalid objective: ' + data.id); }
      }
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
