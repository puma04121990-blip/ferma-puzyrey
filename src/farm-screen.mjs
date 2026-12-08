import { UPGRADES, COSMETICS, chooseUpgrade, chooseCosmetic, cosmeticsUnlocked } from './farm-profile.mjs';
import { mountGardenScene, optionArt } from './garden-art.mjs';

const byId = id => document.getElementById(id);
const optionNames = { honey:'Медовые', green:'Зелёные', berries:'Ягоды', flowers:'Цветы',
  lantern:'Фонарь', flags:'Флажки' };
const locationNames = {crates:'Ящики',garden:'Грядка',ornament:'Декор'};
const shopLabels = {sign:'У ворот',flowers:'У тропинки',lights:'На ограде'};

function makeChoice(id,label,art,activate) {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = id;
  button.className = 'garden-choice';
  const name = document.createElement('strong');
  name.textContent = label;
  const detail = document.createElement('small');
  button.append(art,name,detail);
  button.addEventListener('click',activate);
  return {button,detail};
}
function activeChoice(button,selected) {
  button.setAttribute('aria-pressed',String(selected));
}
const money = number => {
  const units = number % 10, tens = number % 100;
  const word = tens >= 11 && tens <= 14 ? 'монет' : units === 1 ? 'монета' : units >= 2 && units <= 4 ? 'монеты' : 'монет';
  return number + ' ' + word;
};

export function mountFarm({ getProfile, save, isDurable, onUpgrade }) {
  const scene = byId('farm-scene'), drawScene = mountGardenScene(scene);
  const wallet = byId('farm-coins'), warning = byId('farm-warning'), notice = byId('farm-notice');
  const list = byId('farm-options'), action = byId('farm-upgrade'), title = byId('farm-editor-title');
  const status = byId('farm-editor-status');
  let active, selected, preview = false;

  const pins = UPGRADES.map(item => {
    const pin = document.createElement('button');
    pin.id = 'farm-pin-' + item.id;
    pin.type = 'button';
    pin.className = 'garden-pin';
    pin.dataset.slot = item.id;
    pin.addEventListener('click', () => {
      notice.textContent = '';
      selectItem(item);
    });
    byId('garden-pins').append(pin);
    return {item,pin};
  });

  function selectItem(item) {
    active = item;
    selected = getProfile().upgrades[item.id] ?? item.options[0];
    preview = false;
    list.replaceChildren(...item.options.map(look => {
      const {button,detail} = makeChoice('farm-option-' + look,optionNames[look],optionArt(item.id,look), () => {
        selected = look;
        preview = getProfile().upgrades[item.id] !== look;
        notice.textContent = '';
        sync();
      });
      detail.hidden = true;
      return button;
    }));
    sync();
  }

  action.addEventListener('click', () => {
    const before = getProfile();
    const result = chooseUpgrade(before,active.id,selected);
    if (result.reason) { sync(); return; }
    save(result.profile);
    if (!before.upgrades[active.id]) onUpgrade?.();
    preview = false;
    notice.textContent = !isDurable() ? 'Не удалось сохранить. Изменение останется в этой сессии.'
      : before.upgrades[active.id] ? 'Внешний вид обновлён.' : 'Улучшение появилось на участке.';
    sync();
  });

  function sync() {
    const profile = getProfile();
    const {balance,upgrades,cosmetics} = profile;
    wallet.textContent = String(balance);
    warning.hidden = isDurable();
    for (const {id} of COSMETICS) scene.setAttribute('data-extra-' + id,String(cosmetics[id] === true));
    pins.forEach(({item,pin},i) => {
      const locked = i > 0 && !upgrades[UPGRADES[i-1].id];
      scene.dataset[item.id] = upgrades[item.id] || '';
      pin.dataset.state = upgrades[item.id] ? 'built' : locked ? 'locked' : 'open';
      pin.textContent = (upgrades[item.id] ? '' : locked ? '🔒 ' : '+ ') + locationNames[item.id];
      pin.setAttribute('aria-label',item.title + (locked ? ', сначала ' + UPGRADES[i-1].title.toLowerCase() : ''));
      activeChoice(pin,item === active);
    });
    const index = UPGRADES.indexOf(active);
    const previous = UPGRADES[index - 1];
    const locked = previous && !upgrades[previous.id];
    const built = upgrades[active.id];
    title.textContent = active.title;
    active.options.forEach(look => activeChoice(byId('farm-option-' + look),look === selected));
    action.id = 'farm-upgrade-' + active.id;
    action.disabled = !!locked || (built ? built === selected : balance < active.price);
    action.textContent = built ? (built === selected ? 'Установлено' : 'Сменить бесплатно') : 'Построить · ' + active.price;
    status.textContent = locked ? 'Сначала: ' + previous.title.toLowerCase()
      : built ? (built === selected ? 'Уже на участке' : 'Новый вид без доплаты')
      : balance >= active.price ? 'За игровые монеты' : 'Не хватает: ' + money(active.price - balance);
    drawScene(profile,preview ? {slot:active.id,look:selected} : null);
  }

  return () => {
    notice.textContent = '';
    selectItem(UPGRADES.find(({id}) => !getProfile().upgrades[id]) ?? UPGRADES[0]);
    byId('farm-screen').querySelector('.farm-body').scrollTop = 0;
  };
}

export function mountShop({ getProfile, save, isDurable, onUpgrade }) {
  const scene = byId('shop-scene'), drawScene = mountGardenScene(scene);
  const wallet = byId('shop-wallet'), notice = byId('shop-notice');
  const action = byId('shop-buy'), status = byId('shop-item-status'), title = byId('shop-item-title');
  let active = COSMETICS[0];
  const options = COSMETICS.map(item => {
    const choice = makeChoice('shop-preview-' + item.id,item.title,optionArt(item.id,item.id), () => {
      active = item;
      notice.textContent = '';
      sync();
    });
    byId('shop-items').append(choice.button);
    return {item,...choice};
  });

  action.addEventListener('click', () => {
    const result = chooseCosmetic(getProfile(),active.id);
    if (result.reason) { sync(); return; }
    save(result.profile);
    if (result.purchased) onUpgrade?.();
    notice.textContent = !isDurable() ? 'Не удалось сохранить. Изменение останется в этой сессии.'
      : result.purchased ? 'Куплено и поставлено.'
      : result.profile.cosmetics[active.id] ? 'Снова на ферме.' : 'Снято без списания монет.';
    sync();
  });

  function sync() {
    const profile = getProfile();
    const {balance,cosmetics} = profile;
    const available = cosmeticsUnlocked(profile);
    wallet.textContent = String(balance);
    byId('shop-guide').textContent = available ? 'Примерь украшение перед покупкой. На уровни оно не влияет.'
      : 'Примерять можно сразу. Покупки откроются после трёх улучшений сада.';
    options.forEach(({item,button,detail}) => {
      activeChoice(button,item === active);
      detail.textContent = Object.hasOwn(cosmetics,item.id) ? (cosmetics[item.id] ? 'На ферме' : 'Куплено') : '● ' + item.price;
    });
    const owned = Object.hasOwn(cosmetics,active.id), shown = cosmetics[active.id] === true;
    action.id = 'shop-buy-' + active.id;
    action.disabled = !available || (!owned && balance < active.price);
    action.textContent = owned ? (shown ? 'Убрать' : 'Поставить') : 'Купить · ' + active.price;
    title.textContent = active.title;
    status.textContent = !available ? 'Сначала улучши сад'
      : owned ? 'Без доплаты' : balance < active.price ? 'Не хватает: ' + money(active.price - balance) : shopLabels[active.id];
    drawScene(profile, shown ? null : {slot:active.id, look:active.id});
    scene.setAttribute('aria-label', (shown ? 'Сейчас на участке: ' : 'Примерка на участке: ') + active.title);
  }
  return () => {
    notice.textContent = '';
    sync();
    byId('shop-screen').querySelector('.farm-body').scrollTop = 0;
  };
}
