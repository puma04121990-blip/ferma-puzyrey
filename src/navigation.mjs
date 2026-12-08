import { revealBackdrop } from './backgrounds.mjs';
import { farmSound } from './sound-browser.mjs';
import { startRound, stopRound } from './main.mjs';
import { TUTORIAL, CHAPTERS, CAMPAIGN, levelUnlocked } from './levels.mjs';

import { readFarmProfile, grantWin, persistFarmProfile, COSMETICS, cosmeticsUnlocked, chooseCosmetic, encodeBackup, importBackup } from './farm-profile.mjs';
import { collectionCards } from './collection.mjs';
import { mountFarm } from './farm-screen.mjs';

const byId = (id) => document.getElementById(id);
const chapterScenes = Object.freeze({berry:'Ягодные ряды',greenhouse:'Теплица',pond:'Пруд',mill:'Мельница',festival:'Фестиваль'});
const orchardReady = revealBackdrop('orchard', 'high');
const screens = {
  menu: byId('menu-screen'),
  map: byId('map-screen'),
  game: byId('game-screen'),
  farm: byId('farm-screen'),
  backup: byId('backup-screen'),
  shop: byId('shop-screen'),
  harvest: byId('harvest-screen'),
  collection: byId('collection-screen'),
  finale: byId('finale-screen'),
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
const drawFarm = mountFarm({ getProfile: () => profile, save: storeProfile, isDurable: () => durable, onUpgrade: () => farmSound.play('purchase') });
function goFarm() {
  stopRound();
  drawFarm();
  show('farm', byId('farm-back'));
}
const backupCode = byId('backup-code');
const backupStatus = byId('backup-status');
function drawBackup() {
  const hasProgress = profile.progress.tutorial;
  backupCode.readOnly = hasProgress;
  backupCode.value = hasProgress ? encodeBackup(profile) : '';
  byId('backup-copy').hidden = !hasProgress;
  byId('backup-import').hidden = hasProgress;
}
byId('farm-backup').addEventListener('click', () => {
  backupStatus.textContent = '';
  drawBackup();
  show('backup', byId('backup-back'));
});
byId('backup-back').addEventListener('click', () => {
  goFarm();
  byId('farm-backup').focus();
});
byId('backup-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(backupCode.value);
    backupStatus.textContent = 'Код скопирован.';
  } catch {
    backupCode.focus();
    backupCode.select();
    backupStatus.textContent = 'Код выделен. Скопируй его через меню телефона или Ctrl+C.';
  }
});
byId('backup-import').addEventListener('click', () => {
  const result = importBackup(backupCode.value, profile, storage);
  if (!result.profile) {
    backupStatus.textContent = {
      invalid:'Не получилось прочитать код. Проверь, что скопировал его целиком.',
      existing:'На этом адресе уже есть прогресс. Мы его не заменили.',
      storage:'Браузер не разрешил записать сохранение. Попробуй снова, не закрывая страницу.',
    }[result.reason];
    return;
  }
  profile = result.profile;
  durable = true;
  drawBackup();
  backupStatus.textContent = 'Прогресс восстановлен.';
  byId('backup-back').focus();
});
let recentHarvest = null;
const cardArt = path => './assets/' + path;

function campaignComplete() {
  return CAMPAIGN.every(entry => profile.progress.stars[entry.id] > 0);
}
function showMenu(focus = byId('menu-play')) {
  byId('menu-finale').hidden = !campaignComplete();
  show('menu', focus);
}
function goFinale() {
  if (!campaignComplete()) return;
  void revealBackdrop('festival');
  stopRound();
  const stars = Object.values(profile.progress.stars).reduce((sum, n) => sum + n, 0);
  const cards = collectionCards(profile.progress.stars);
  byId('finale-levels').textContent = 'Пройдено ' + CAMPAIGN.length + ' из ' + CAMPAIGN.length + ' уровней';
  byId('finale-stars').textContent = 'Звёзды: ' + stars + '/' + CAMPAIGN.length * 3;
  byId('finale-cards').textContent = 'Карточки: ' + cards.filter(card => card.unlocked).length + '/' + cards.length;
  show('finale', byId('finale-title'));
}
function goCollection() {
  const cards = collectionCards(profile.progress.stars);
  byId('collection-count').textContent = cards.filter(entry => entry.unlocked).length + '/' + cards.length;
  const nodes = cards.map(entry => {
    const item = document.createElement('li');
    item.className = 'collection-card';
    item.dataset.unlocked = String(entry.unlocked);
    const art = new Image();
    art.src = cardArt(entry.art); art.alt = '';
    const title = document.createElement('strong');
    title.textContent = entry.title;
    const hint = document.createElement('span');
    hint.textContent = entry.unlocked ? 'Получено' : 'Победи на уровне ' + entry.levelNumber;
    item.append(art,title,hint);
    return item;
  });
  byId('collection-cards').replaceChildren(...nodes);
  show('collection', byId('collection-back'));
}

function goHarvest() {
  if (!recentHarvest) return;
  const result = recentHarvest;
  byId('harvest-level').textContent = result.label;
  byId('harvest-goal').textContent = result.summary;
  byId('harvest-fruits').textContent = 'Убрано плодов: ' + result.score;
  byId('harvest-reward').textContent = result.reward ? '+' + result.reward + ' монет' : 'Рекорд не улучшен, новых монет нет';
  byId('harvest-wallet').textContent = String(profile.balance);
  byId('harvest-art').src = cardArt(result.fruit === 'chick' ? 'characters/chick.webp'
    : result.fruit ? 'fruits/' + result.fruit + '.png' : 'ui/logo-farm.webp');
  const card = byId('harvest-card');
  card.hidden = !result.card;
  card.textContent = result.card ? 'Новая карточка: «' + result.card + '»' : '';
  byId('harvest-next').textContent = nextLevel ? 'Дальше' : campaignComplete() ? 'Праздник' : 'К уровням';
  show('harvest', byId('harvest-next'));
}
function drawShop() {
  const available = cosmeticsUnlocked(profile);
  byId('shop-wallet').textContent = String(profile.balance);
  byId('shop-guide').textContent = available ? 'Только за игровые монеты. Украшения не влияют на прохождение.'
    : 'Витрина откроется после ящиков, грядки и украшения сада. Играть можно и без них.';
  const rows = COSMETICS.map(item => {
    const row = document.createElement('article');
    row.className = 'farm-card shop-card';
    const title = document.createElement('h2');
    title.textContent = item.title;
    const owned = Object.hasOwn(profile.cosmetics,item.id);
    const shown = profile.cosmetics[item.id] === true;
    const action = document.createElement('button');
    action.type='button';
    action.id='shop-buy-'+item.id;
    action.className='farm-action';
    action.disabled=!available || (!owned && profile.balance < item.price);
    action.textContent=owned ? shown ? 'Убрать' : 'Поставить' : 'Купить · ' + item.price;
    action.setAttribute('aria-label', action.textContent + ': ' + item.title);
    const status = document.createElement('span');
    status.className='farm-card-status';
    status.textContent=owned ? shown ? 'На ферме' : 'Куплено, снято'
      : !available ? 'Закрыто' : profile.balance < item.price ? 'Не хватает: '+(item.price-profile.balance) : 'Игровые монеты';
    action.addEventListener('click', () => {
      const result = chooseCosmetic(profile,item.id);
      if (result.reason) return;
      storeProfile(result.profile);
      if (result.purchased) farmSound.play('purchase');
      byId('shop-notice').textContent = !durable ? 'Не удалось сохранить. Изменение останется в этой сессии.'
        : result.purchased ? 'Куплено и поставлено: '+item.title.toLowerCase()+'.'
        : result.profile.cosmetics[item.id] ? 'Снова на ферме.' : 'Снято без списания монет.';
      drawShop();
      byId('shop-buy-'+item.id).focus({preventScroll:true});
    });
    row.append(title,action,status);
    return row;
  });
  byId('shop-items').replaceChildren(...rows);
}
function goShop() {
  byId('shop-notice').textContent='';
  drawShop();
  show('shop',byId('shop-back'));
}
let nextLevel = null;

let shownChapter = 0;
const mapBackdrop = index => index === 0 ? 'map' : CHAPTERS[index]?.id;
function warmAdjacent(index, primary) {
  void primary.then(() => {
    if (screens.map.hidden || shownChapter !== index) return;
    // Keep speculative traffic behind images the player is already looking at.
    for (const neighbor of [index + 1, index - 1]) {
      const kind = mapBackdrop(neighbor);
      if (kind) void revealBackdrop(kind, 'low');
    }
  });
}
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
  screens.map.dataset.chapter = chapter.id;
  warmAdjacent(shownChapter, revealBackdrop(mapBackdrop(shownChapter)));
  const nodes = makeNodes(chapter);
  const sheet = trail.parentElement;
  sheet.dataset.chapter = chapter.id;
  sheet.querySelector('h1').textContent = ['berry','greenhouse','pond','mill','festival'].includes(chapter.id) ? chapter.name : 'Карта уровней';
  byId('map-chapter-label').textContent = `Глава ${shownChapter + 1} · уровней: ${chapter.levels.length}`;
  trail.setAttribute('aria-label', chapter.name);
  pageControls.hidden = CHAPTERS.length <= 1;
  const skipLesson = shownChapter === 0 && !profile.progress.tutorial;
  byId('map-tutorial').textContent = skipLesson ? 'Пропустить обучение' : 'Обучение';
  byId('map-tutorial').dataset.skip = String(skipLesson);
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
  byId('map-status').textContent = firstMissing == null ? (chapter.id === 'festival' ? `Кампания пройдена · ${score}` : `Глава пройдена · ${score}`)
    : !levelUnlocked(profile.progress, firstMissing) ? `Пройди предыдущую главу · ${score}`
    : !profile.progress.tutorial && shownChapter === 0 ? 'Начни с первого задания'
    : `Уровень ${firstMissing + 1} открыт · ${score}`;
  const destination = (focusPage && !focusPage.disabled ? focusPage : null) ??
    nodes.find(n => n.index === active)?.button ?? nodes.filter(n => !n.button.disabled).at(-1)?.button ??
    (prev.disabled ? byId('map-back') : prev);
  show('map', destination);
  // A short landscape window scrolls the portrait map rather than shrinking its buttons.
  if (screens.map.scrollHeight > screens.map.clientHeight + 1) destination.scrollIntoView({block:'nearest'});

}

function launch(config) {
  const chapter = config.id.split('-')[0];
  screens.game.dataset.chapter = chapter;
  const namedScene = Object.hasOwn(chapterScenes,chapter);
  byId('level-chapter-name').hidden = !namedScene;
  if (namedScene) {
    byId('level-chapter-name').textContent = chapterScenes[chapter];
    void revealBackdrop(chapter);
  } else void revealBackdrop('orchard');
  show('game');
  nextLevel = config.id === TUTORIAL.id ? CAMPAIGN[0] : CAMPAIGN[CAMPAIGN.indexOf(config) + 1] ?? null;
  // Prefetch the following chapter near a campaign boundary, including the
  // direct victory-to-next button that skips the map.
  const levelIndex = CAMPAIGN.indexOf(config);
  const ahead = levelIndex < 0 ? null : CAMPAIGN[Math.min(levelIndex + 2, CAMPAIGN.length - 1)];
  const aheadChapter = ahead?.id.split('-')[0];
  if (aheadChapter && aheadChapter !== chapter && Object.hasOwn(chapterScenes,aheadChapter)) {
    void revealBackdrop(namedScene ? chapter : 'orchard').then(() => revealBackdrop(aheadChapter, 'low'));
  }
  recentHarvest = null;
  byId('result-coins').hidden = true;
  byId('modal-farm').hidden = true;
  const saveWarning = byId('result-save-warning');
  saveWarning.hidden = true;
  startRound(config, ({ level, won, rating, score, fruit, summary }) => {
    byId('result-coins').hidden = !won || level === TUTORIAL.id;
    byId('modal-farm').hidden = !won || level === TUTORIAL.id;
    if (!won) return;
    const previousBest = profile.progress.stars[level];
    const result = grantWin(profile, level, rating);
    storeProfile(result.profile);
    saveWarning.hidden = durable;
    if (level !== TUTORIAL.id) {
      const newCard = !previousBest && collectionCards(profile.progress.stars).find(c => c.levelId === level && c.unlocked);
      recentHarvest = { label:config.label, summary, score, fruit, reward:result.reward, card:newCard?.title };
      byId('result-coins-label').textContent = result.reward
        ? '+' + result.reward + ' монет · всего ' + profile.balance
        : 'Рекорд не улучшен · всего ' + profile.balance;
    }
  }, nextLevel?.label ?? (config.id === 'festival-60' ? 'Праздник урожая' : null));
  byId('field').focus({ preventScroll: true });
}

prev.addEventListener('click', () => goMap(shownChapter - 1, next));
next.addEventListener('click', () => goMap(shownChapter + 1, prev));
byId('farm-shop').addEventListener('click',goShop);
byId('shop-back').addEventListener('click',goFarm);
byId('shop-farm').addEventListener('click',goFarm);
byId('shop-play').addEventListener('click',()=>goMap());
byId('farm-collection').addEventListener('click', goCollection);
byId('collection-back').addEventListener('click', goFarm);
byId('result-coins').addEventListener('click', goHarvest);
byId('harvest-back').addEventListener('click', () => show('game', byId('result-coins')));
byId('harvest-farm').addEventListener('click', goFarm);
byId('harvest-next').addEventListener('click', () => nextLevel ? launch(nextLevel) : campaignComplete() ? goFinale() : goMap());
byId('menu-farm').addEventListener('click', goFarm);
byId('modal-farm').addEventListener('click', goFarm);
byId('farm-back').addEventListener('click', () => showMenu(byId('menu-farm')));
byId('farm-play').addEventListener('click', () => goMap());
byId('menu-play').addEventListener('click', () => goMap());
byId('map-back').addEventListener('click', () => showMenu());
byId('map-tutorial').addEventListener('click', () => {
  if (shownChapter === 0 && !profile.progress.tutorial) {
    // Unlock the same entry as the lesson, with no reward or level record.
    storeProfile(grantWin(profile,TUTORIAL.id,0).profile);
    launch(CAMPAIGN[0]);
  } else launch(TUTORIAL);
});
byId('home').addEventListener('click', () => goMap());
byId('modal-map').addEventListener('click', () => goMap());
byId('modal-next').addEventListener('click', () => { if (nextLevel) launch(nextLevel); else goFinale(); });
byId('menu-finale').addEventListener('click', goFinale);
byId('finale-map').addEventListener('click', () => goMap());
byId('finale-farm').addEventListener('click', goFarm);
byId('menu-finale').hidden = !campaignComplete();
stopRound();

// The HTML can paint before module fetch/decode finishes on a cold reload.
byId('menu-play').disabled = false;
byId('menu-farm').disabled = false;
screens.menu.removeAttribute('aria-busy');

// Start with the menu image; only then warm the player's actual map, not all six.
void orchardReady.then(() => {
  if (screens.menu.hidden) return;
  const active = CAMPAIGN.find(({ id }) => !profile.progress.stars[id]) ?? CAMPAIGN.at(-1);
  const chapter = active.id.split('-')[0];
  void revealBackdrop(chapter === 'orchard' ? 'map' : chapter, 'low');
});
