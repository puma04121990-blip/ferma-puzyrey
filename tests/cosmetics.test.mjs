import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN, levelUnlocked } from '../src/levels.mjs';
import { chooseCosmetic, chooseUpgrade, cosmeticsUnlocked, grantWin, persistFarmProfile, readFarmProfile, PROFILE_KEY } from '../src/farm-profile.mjs';

function oneStarThrough(count) {
  let profile = grantWin(readFarmProfile(),'tutorial',0).profile;
  for (const {id} of CAMPAIGN.slice(0,count)) profile=grantWin(profile,id,1).profile;
  return profile;
}
function buildBase(profile) {
  for (const [id,kind] of [['crates','honey'],['garden','berries'],['ornament','lantern']]){
    const result=chooseUpgrade(profile,id,kind);
    assert.equal(result.reason,null);
    profile=result.profile;
  }
  return profile;
}
test('cosmetic spending cannot consume the coins meant for the three original upgrades',()=>{
  const ready=oneStarThrough(8);
  assert.equal(ready.balance,200);
  assert.equal(chooseCosmetic(ready,'sign').reason,'locked');
  const farm=buildBase(ready);
  assert.ok(cosmeticsUnlocked(farm));
  assert.equal(farm.balance,5);
  assert.equal(chooseCosmetic(farm,'sign').reason,'unaffordable');
  assert.ok(levelUnlocked(farm.progress,8));
});
test('a cosmetic charges once and survives reload even when hidden',()=>{
  const start=buildBase(oneStarThrough(14));
  assert.equal(start.balance,155);
  const bought=chooseCosmetic(start,'sign');
  assert.equal(bought.purchased,true);
  assert.equal(bought.profile.balance,65);
  const hidden=chooseCosmetic(bought.profile,'sign').profile;
  assert.equal(hidden.cosmetics.sign,false);
  assert.equal(hidden.balance,65);
  const map=new Map();
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  assert.ok(persistFarmProfile(storage,hidden));
  assert.deepEqual(readFarmProfile(storage),hidden);
  assert.equal(chooseCosmetic(readFarmProfile(storage),'sign').profile.balance,65);
  assert.ok(map.has(PROFILE_KEY));
});
