import { startRound, stopRound } from './main.mjs';
import { TUTORIAL, CHAPTERS, CAMPAIGN, levelUnlocked } from './levels.mjs';

import { readFarmProfile, grantWin, persistFarmProfile } from './farm-profile.mjs';
import { mountFarm } from './farm-screen.mjs';

const byId = (id) => document.getElementById(id);
const screens = {
  menu: byId('menu-screen'),
  map: byId('map-screen'),
  game: byId('game-screen'),
  farm: byId('farm-screen'),
};
let storage;
try { storage = window.localStorage; } catch {}
let profile = readFarmProfile(storage);
let durable = !!storage;
function storeProfile(nextProfile) {
  profile = nextProfile;
  durable = persistFarmProfile(storage, profile);
  byId('game-coins').textContent = String(profile.balance);
}
const drawFarm = mountFarm({ getProfile: () => profile, save: storeProfile, isDurable: () => durable });
function goFarm() {
  stopRound();
  drawFarm();
  show('farm', byId('farm-back'));
}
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
      if (!levelUnlocked(profile.progress, index)) return;
      launch(profile.progress.tutorial ? level : TUTORIAL);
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
  const active = CAMPAIGN.findIndex(({ id }) => !profile.progress.stars[id]);
  const activeChapter = active < 0 ? CHAPTERS.length - 1 : CHAPTERS.findIndex(c => c.levels.includes(CAMPAIGN[active]));
  shownChapter = chapterIndex ?? activeChapter;
  const chapter = CHAPTERS[shownChapter];
  const nodes = makeNodes(chapter);
  const sheet = trail.parentElement;
  sheet.dataset.chapter = chapter.id;
  sheet.querySelector('h1').textContent = chapter.id === 'greenhouse' ? chapter.name : 'Карта уровней';
  byId('map-chapter-label').textContent = `Глава ${shownChapter + 1} · уровней: ${chapter.levels.length}`;
  trail.setAttribute('aria-label', chapter.name);
  pageControls.hidden = CHAPTERS.length <= 1;
  prev.disabled = shownChapter === 0;
  next.disabled = shownChapter >= CHAPTERS.length - 1;
  let starCount = 0;
  let firstMissing = null;
  nodes.forEach(({ button, badge, index }) => {
    const rating = profile.progress.stars[CAMPAIGN[index].id] ?? 0;
    const locked = !levelUnlocked(profile.progress, index);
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
    : !levelUnlocked(profile.progress, firstMissing) ? `Пройди предыдущую главу · ${score}`
    : !profile.progress.tutorial && shownChapter === 0 ? 'Начни с первого задания'
    : `Уровень ${firstMissing + 1} открыт · ${score}`;
  show('map', (focusPage && !focusPage.disabled ? focusPage : null) ??
    nodes.find(n => n.index === active)?.button ?? nodes.filter(n => !n.button.disabled).at(-1)?.button ??
    (prev.disabled ? byId('map-back') : prev));
}

function launch(config) {
  show('game');
  nextLevel = config.id === TUTORIAL.id ? CAMPAIGN[0] : CAMPAIGN[CAMPAIGN.indexOf(config) + 1] ?? null;
  byId('game-coins').textContent = String(profile.balance);
  byId('result-coins').hidden = true;
  byId('modal-farm').hidden = true;
  startRound(config, ({ level, won, rating }) => {
    byId('result-coins').hidden = !won || level === TUTORIAL.id;
    byId('modal-farm').hidden = !won || level === TUTORIAL.id;
    if (!won) return;
    const result = grantWin(profile, level, rating);
    storeProfile(result.profile);
    if (level !== TUTORIAL.id) {
      byId('result-coins-label').textContent = result.reward
        ? '+' + result.reward + ' монет · всего ' + profile.balance
        : 'Рекорд не улучшен · всего ' + profile.balance;
    }
  }, nextLevel?.label);
  byId('field').focus({ preventScroll: true });
}

prev.addEventListener('click', () => goMap(shownChapter - 1, next));
next.addEventListener('click', () => goMap(shownChapter + 1, prev));
byId('menu-farm').addEventListener('click', goFarm);
byId('modal-farm').addEventListener('click', goFarm);
byId('farm-back').addEventListener('click', () => show('menu', byId('menu-farm')));
byId('farm-play').addEventListener('click', () => goMap());
byId('menu-play').addEventListener('click', () => goMap());
byId('map-back').addEventListener('click', () => show('menu', byId('menu-play')));
byId('map-tutorial').addEventListener('click', () => launch(TUTORIAL));
byId('home').addEventListener('click', () => goMap());
byId('modal-map').addEventListener('click', () => goMap());
byId('modal-next').addEventListener('click', () => { if (nextLevel) launch(nextLevel); });
stopRound();
