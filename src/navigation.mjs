import { startRound, stopRound } from './main.mjs';
import { TUTORIAL, FIRST_LEVEL, readProgress, recordWin } from './levels.mjs';

const byId = (id) => document.getElementById(id);
const screens = {
  menu: byId('menu-screen'),
  map: byId('map-screen'),
  game: byId('game-screen'),
};
let storage;
try { storage = window.localStorage; } catch {}
let progress = readProgress(storage);

function show(screen, focus) {
  for (const [name, element] of Object.entries(screens)) element.hidden = name !== screen;
  focus?.focus({ preventScroll: true });
}

function goMap() {
  stopRound();
  byId('map-level').dataset.complete = String(progress.orchard);
  byId('map-level').textContent = progress.orchard ? '1 ✓' : '1';
  byId('map-status').textContent = progress.orchard ? 'Уровень 1 пройден' :
    progress.tutorial ? 'Уровень 1 открыт' : 'Начни с первого задания';
  show('map', byId('map-level'));
}

function launch(config) {
  show('game');
  startRound(config, ({ level, won }) => {
    if (won) progress = recordWin(progress, level, storage);
  });
  byId('field').focus({ preventScroll: true });
}

byId('menu-play').addEventListener('click', goMap);
byId('map-back').addEventListener('click', () => show('menu', byId('menu-play')));
byId('map-level').addEventListener('click', () => launch(progress.tutorial ? FIRST_LEVEL : TUTORIAL));
byId('map-tutorial').addEventListener('click', () => launch(TUTORIAL));
byId('home').addEventListener('click', goMap);
byId('modal-map').addEventListener('click', goMap);
byId('modal-next').addEventListener('click', () => launch(FIRST_LEVEL));
stopRound();
