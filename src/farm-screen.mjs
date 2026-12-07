import { UPGRADES, COSMETICS, chooseUpgrade } from './farm-profile.mjs';

const optionNames = { honey:'Медовые', green:'Зелёные', berries:'Ягоды', flowers:'Цветы',
  lantern:'Фонарь', flags:'Флажки' };

export function mountFarm({ getProfile, save, isDurable, onUpgrade }) {
  const view = document.getElementById('farm-screen');
  const scene = view.querySelector('#farm-scene');
  const wallet = view.querySelector('#farm-coins');
  const warning = view.querySelector('#farm-warning');
  const notice = view.querySelector('#farm-notice');
  const list = view.querySelector('#farm-items');
  const selections = new Map(UPGRADES.map(item => [item.id, item.options[0]]));
  const controls = UPGRADES.map(item => {
    const card = document.createElement('article');
    card.className = 'farm-card';
    const title = document.createElement('h2');
    title.textContent = item.title;
    const label = document.createElement('label');
    label.className = 'farm-choice';
    label.textContent = 'Вид';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Вид: ' + item.title);
    for (const id of item.options) {
      const o = document.createElement('option');
      o.value = id;
      o.textContent = optionNames[id];
      select.append(o);
    }
    label.append(select);
    const action = document.createElement('button');
    action.type = 'button';
    action.id = 'farm-upgrade-' + item.id;
    action.className = 'farm-action';
    const status = document.createElement('span');
    status.className = 'farm-card-status';
    status.id = 'farm-status-' + item.id;
    action.setAttribute('aria-describedby', status.id);
    select.addEventListener('change', () => {
      selections.set(item.id, select.value);
      sync();
    });
    action.addEventListener('click', () => {
      const before = getProfile();
      const result = chooseUpgrade(before, item.id, select.value);
      if (result.reason) { sync(); return; }
      save(result.profile);
      if (!before.upgrades[item.id]) onUpgrade?.();
      sync();
      notice.textContent = before.upgrades[item.id] ? 'Вид обновлён.' : 'Построено: ' + item.title.toLowerCase() + '.';
    });
    card.append(title, label, action, status);
    list.append(card);
    return {item, card, select, action, status};
  });

  function sync() {
    const {balance, upgrades, cosmetics} = getProfile();
    wallet.textContent = String(balance);
    for (const {id} of COSMETICS) scene.setAttribute('data-extra-' + id, String(cosmetics[id] === true));
    warning.hidden = isDurable();
    scene.setAttribute('aria-label', 'Ферма. Построено: ' +
      (UPGRADES.filter(item => upgrades[item.id]).map(item => item.title.toLowerCase()).join(', ') || 'пока ничего'));
    controls.forEach(({item, card, select, action, status}, i) => {
      const built = upgrades[item.id];
      const locked = i > 0 && !upgrades[UPGRADES[i-1].id];
      const selected = selections.get(item.id);
      card.dataset.state = built ? 'built' : locked ? 'locked' : 'available';
      scene.dataset[item.id] = built || '';
      select.value = selected;
      select.disabled = locked;
      action.disabled = locked || (built ? built === selected : balance < item.price);
      action.textContent = built ? (built === selected ? 'Готово' : 'Применить') : item.price + ' монет';
      action.setAttribute('aria-label', built ? action.textContent + ': ' + item.title : 'Построить: ' + item.title + ', ' + item.price + ' монет');
      status.textContent = locked ? 'Сначала предыдущее улучшение' : built ? 'Построено' : balance >= item.price ? 'Можно улучшить' : 'Не хватает: ' + (item.price - balance);
    });
  }
  return () => {
    const {upgrades} = getProfile();
    for (const {id, options} of UPGRADES) selections.set(id, upgrades[id] ?? options[0]);
    notice.textContent = '';
    sync();
  };
}
