import { startRound, stopRound } from './main.mjs';
import { TUTORIAL, CHAPTERS, CAMPAIGN, levelUnlocked, readProgress, recordWin } from './levels.mjs';

const byId = (id) => document.getElementById(id);
const screens = {
  menu: byId('menu-screen'),
  map: byId('map-screen'),
  game: byId('game-screen'),
};
let storage;
try { storage = window.localStorage; } catch {}
let progress = readProgress(storage);
let nextLevel = null;

let shownChapter = 0;
const trail = byId('map-trail');
const pageControls = byId('map-pages');
const prev = byId('map-prev');
const next = byId('map-next-page');
function makeNodes(chapter) {
  trail.replaceChildren();
  return chapter.levels.map((level, localIndex) => {
    const index = CAMPAIGN.indexOf(level);
    const stops = chapter.stops;
    const item = document.createElement('li');
    item.className = 'map-stop';
    item.style.setProperty('--x', stops[localIndex][0] + '%');
    item.style.setProperty('--y', stops[localIndex][1] + '%');
    const button = document.createElement('button');
    button.type = 'button';
    button.id = index === 0 ? 'map-level' : 'map-level-' + (index + 1);
    button.className = 'map-medal';
    const face = document.createElement('span');
    face.className = 'map-medal-face';
    face.textContent = String(index + 1);
    const badge = document.createElement('span');
    badge.className = 'map-badge';
    badge.setAttribute('aria-hidden', 'true');
    button.append(face, badge);
    item.append(button);
    trail.append(item);
    button.addEventListener('click', () => {
      if (!levelUnlocked(progress, index)) return;
      launch(progress.tutorial ? level : TUTORIAL);
    });
    return { button, badge, index };
  });
}

function img(name) {
  const image = new Image();
  image.src = './assets/ui/icons/' + name + '.png';
  image.alt = '';
  return image;
}

function show(screen, focus) {
  for (const [name, element] of Object.entries(screens)) element.hidden = name !== screen;
  focus?.focus({ preventScroll: true });
}

function goMap(chapterIndex = null, focusPage = null) {
  stopRound();
  const active = CAMPAIGN.findIndex(({ id }) => !progress.stars[id]);
  const activeChapter = active < 0 ? CHAPTERS.length - 1 : CHAPTERS.findIndex(c => c.levels.includes(CAMPAIGN[active]));
  shownChapter = chapterIndex ?? activeChapter;
  const chapter = CHAPTERS[shownChapter];
  const nodes = makeNodes(chapter);
  const sheet = trail.parentElement;
  sheet.dataset.chapter = chapter.id;
  byId('map-chapter-label').textContent = `Глава ${shownChapter + 1} · уровней: ${chapter.levels.length}`;
  trail.setAttribute('aria-label', chapter.name);
  pageControls.hidden = CHAPTERS.length <= 1;
  prev.disabled = shownChapter === 0;
  next.disabled = shownChapter >= CHAPTERS.length - 1;
  let starCount = 0;
  let firstMissing = null;
  nodes.forEach(({ button, badge, index }) => {
    const rating = progress.stars[CAMPAIGN[index].id] ?? 0;
    const locked = !levelUnlocked(progress, index);
    if (!rating && firstMissing == null) firstMissing = index;
    starCount += rating;
    button.disabled = locked;
    button.dataset.state = locked ? 'locked' : rating ? 'complete' : 'current';
    if (index === active) button.setAttribute('aria-current', 'step');
    button.setAttribute('aria-label', `Уровень ${index + 1}${locked ? ': закрыт' : rating ? `: ${rating} из 3 звёзд` : ': доступен'}`);
    badge.replaceChildren(...(locked ? [img('lock-gold')] :
      rating ? Array.from({ length: 3 }, (_, i) => img(i < rating ? 'star-filled' : 'star-empty')) : []));
  });
  const score = `★ ${starCount}/${chapter.levels.length * 3}`;
  byId('map-status').textContent = firstMissing == null ? `Глава пройдена · ${score}`
    : !levelUnlocked(progress, firstMissing) ? `Пройди предыдущую главу · ${score}`
    : !progress.tutorial && shownChapter === 0 ? 'Начни с первого задания'
    : `Уровень ${firstMissing + 1} открыт · ${score}`;
  show('map', (focusPage && !focusPage.disabled ? focusPage : null) ??
    nodes.find(n => n.index === active)?.button ?? nodes.filter(n => !n.button.disabled).at(-1)?.button ??
    (prev.disabled ? byId('map-back') : prev));
}

function launch(config) {
  show('game');
  nextLevel = config.id === TUTORIAL.id ? CAMPAIGN[0] : CAMPAIGN[CAMPAIGN.indexOf(config) + 1] ?? null;
  startRound(config, ({ level, won, rating }) => {
    if (won) progress = recordWin(progress, level, storage, rating);
  }, nextLevel?.label);
  byId('field').focus({ preventScroll: true });
}

prev.addEventListener('click', () => goMap(shownChapter - 1, next));
next.addEventListener('click', () => goMap(shownChapter + 1, prev));
byId('menu-play').addEventListener('click', () => goMap());
byId('map-back').addEventListener('click', () => show('menu', byId('menu-play')));
byId('map-tutorial').addEventListener('click', () => launch(TUTORIAL));
byId('home').addEventListener('click', () => goMap());
byId('modal-map').addEventListener('click', () => goMap());
byId('modal-next').addEventListener('click', () => { if (nextLevel) launch(nextLevel); });
stopRound();
