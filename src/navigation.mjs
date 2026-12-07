import { startRound, stopRound } from './main.mjs';
import { TUTORIAL, CHAPTER, levelUnlocked, readProgress, recordWin } from './levels.mjs';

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

const stops = [[38,87.6], [22,74], [49,67], [74,57], [49,51.8], [31,38.5], [57,34.4], [74,20.8]];
const nodes = CHAPTER.map((level, index) => {
  const item = document.createElement('li');
  item.className = 'map-stop';
  item.style.setProperty('--x', stops[index][0] + '%');
  item.style.setProperty('--y', stops[index][1] + '%');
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
  byId('map-trail').append(item);
  button.addEventListener('click', () => {
    if (!levelUnlocked(progress, index)) return;
    launch(progress.tutorial ? level : TUTORIAL);
  });
  return { button, badge };
});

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

function goMap() {
  stopRound();
  const active = CHAPTER.findIndex(({ id }) => !progress.stars[id]);
  let starCount = 0;
  nodes.forEach(({ button, badge }, index) => {
    const rating = progress.stars[CHAPTER[index].id] ?? 0;
    const locked = !levelUnlocked(progress, index);
    starCount += rating;
    button.disabled = locked;
    button.dataset.state = locked ? 'locked' : rating ? 'complete' : 'current';
    if (index === active) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.setAttribute('aria-label', `Уровень ${index + 1}${locked ? ': закрыт' : rating ? `: ${rating} из 3 звёзд` : ': доступен'}`);
    badge.replaceChildren(...(locked ? [img('lock-gold')] :
      rating ? Array.from({ length: 3 }, (_, i) => img(i < rating ? 'star-filled' : 'star-empty')) : []));
  });
  byId('map-status').textContent = !progress.tutorial ? 'Начни с первого задания'
    : active === -1 ? `Глава пройдена · ★ ${starCount}/24`
    : `Уровень ${active + 1} открыт · ★ ${starCount}/24`;
  show('map', nodes[active < 0 ? nodes.length - 1 : active].button);
}

function launch(config) {
  show('game');
  nextLevel = config.id === TUTORIAL.id ? CHAPTER[0] : CHAPTER[CHAPTER.indexOf(config) + 1] ?? null;
  startRound(config, ({ level, won, rating }) => {
    if (won) progress = recordWin(progress, level, storage, rating);
  }, nextLevel?.label);
  byId('field').focus({ preventScroll: true });
}

byId('menu-play').addEventListener('click', goMap);
byId('map-back').addEventListener('click', () => show('menu', byId('menu-play')));
byId('map-tutorial').addEventListener('click', () => launch(TUTORIAL));
byId('home').addEventListener('click', goMap);
byId('modal-map').addEventListener('click', goMap);
byId('modal-next').addEventListener('click', () => { if (nextLevel) launch(nextLevel); });
stopRound();
