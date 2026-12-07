import { CAMPAIGN, TUTORIAL, readProgress, recordWin } from './levels.mjs';

export const PROFILE_KEY = 'babyl-farms:profile:v2';
export const UPGRADES = Object.freeze([
  Object.freeze({ id:'crates', title:'Ящики', price:40, options:Object.freeze(['honey','green']) }),
  Object.freeze({ id:'garden', title:'Грядка', price:65, options:Object.freeze(['berries','flowers']) }),
  Object.freeze({ id:'ornament', title:'Украшение сада', price:90, options:Object.freeze(['lantern','flags']) }),
]);

export const COSMETICS = Object.freeze([
  Object.freeze({id:'sign',title:'Указатель у ворот',price:90}),
  Object.freeze({id:'flowers',title:'Цветы у тропинки',price:120}),
  Object.freeze({id:'lights',title:'Вечерние огоньки',price:155}),
]);

export const cosmeticsUnlocked = ({upgrades}) => UPGRADES.every(item => Object.hasOwn(upgrades,item.id));

const emptyProgress = () => readProgress(null);
const earnedFrom = progress => CAMPAIGN.reduce((balance, {id}) => {
  const best = progress.stars[id];
  return balance + (best ? 20 + 5 * best : 0);
}, 0);

function normalizeProfile(value) {
  const progress = readProgress({ getItem: () => JSON.stringify(value?.progress ?? emptyProgress()) });
  const upgrades = {}, cosmetics = {};
  const earned = earnedFrom(progress);
  let cost = 0;
  for (const {id,price,options} of UPGRADES) {
    // Unlocks are sequential and an invalid later choice cannot invalidate an earlier one.
    const option = value?.upgrades?.[id];
    if (!options.includes(option) || cost + price > earned) break;
    upgrades[id] = option;
    cost += price;
  }
  if (cosmeticsUnlocked({upgrades})) {
    for (const {id,price} of COSMETICS) {
      const shown = value?.cosmetics?.[id];
      if (typeof shown !== 'boolean' || cost + price > earned) continue;
      cosmetics[id] = shown;
      cost += price;
    }
  }
  return {version:2, progress, upgrades, cosmetics, balance:earned-cost};
}

export function readFarmProfile(storage) {
  try {
    const raw = JSON.parse(storage?.getItem(PROFILE_KEY) ?? 'null');
    if (raw?.version === 2) return normalizeProfile(raw);
  } catch {}
  return normalizeProfile({progress:readProgress(storage)});
}

export function persistFarmProfile(storage, profile) {
  try {
    if (!storage?.setItem) return false;
    storage.setItem(PROFILE_KEY, JSON.stringify(profile));
    return true;
  } catch { return false; }
}

export function grantWin(profile, levelId, rating) {
  const progress = recordWin(profile.progress, levelId, null, rating);
  const next = normalizeProfile({...profile,progress});
  return { profile:next, reward:levelId === TUTORIAL.id ? 0 : next.balance - profile.balance };
}

export function chooseUpgrade(profile, id, option) {
  const index = UPGRADES.findIndex(item => item.id === id);
  const item = UPGRADES[index];
  if (!item || !item.options.includes(option)) return {profile, reason:'invalid'};
  if (Object.hasOwn(profile.upgrades,id)) {
    if (profile.upgrades[id] === option) return {profile, reason:'unchanged'};
    return {profile:{...profile,upgrades:{...profile.upgrades,[id]:option}}, reason:null};
  }
  if (index > 0 && !Object.hasOwn(profile.upgrades,UPGRADES[index-1].id)) return {profile, reason:'locked'};
  if (profile.balance < item.price) return {profile, reason:'unaffordable'};
  return {profile:normalizeProfile({...profile,upgrades:{...profile.upgrades,[id]:option}}),reason:null};
}

export function chooseCosmetic(profile,id) {
  const item = COSMETICS.find(entry=>entry.id===id);
  if (!item) return {profile, reason:'invalid'};
  if (!cosmeticsUnlocked(profile)) return {profile, reason:'locked'};
  const owned = Object.hasOwn(profile.cosmetics,id);
  if (!owned && profile.balance < item.price) return {profile, reason:'unaffordable'};
  const shown = !owned || !profile.cosmetics[id];
  return {profile:normalizeProfile({...profile,cosmetics:{...profile.cosmetics,[id]:shown}}), reason:null, purchased:!owned};
}
