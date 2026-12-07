import test from 'node:test';
import assert from 'node:assert/strict';
import { readFarmProfile, grantWin, persistFarmProfile, chooseUpgrade, PROFILE_KEY } from '../src/farm-profile.mjs';
import { PROGRESS_KEY } from '../src/levels.mjs';
const store = map => ({getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)});
test('zero on repeat and only marginal reward for a better rating', () => {
  const tutorial = grantWin(readFarmProfile(), 'tutorial', 1).profile;
  const first = grantWin(tutorial,'orchard-1',1);
  assert.equal(first.reward,25);
  assert.equal(grantWin(first.profile,'orchard-1',1).reward,0);
  assert.equal(grantWin(first.profile,'orchard-3',3).reward,0);
  const improved = grantWin(first.profile,'orchard-1',3);
  assert.equal(improved.reward,10);
  assert.equal(improved.profile.balance,35);
});
test('migration and an upgrade are one persistent state, not a second payment', () => {
  const map = new Map([[PROGRESS_KEY,JSON.stringify({tutorial:true,stars:{'orchard-1':1,'orchard-2':1}})]]);
  const storage = store(map);
  const profile = readFarmProfile(storage);
  assert.equal(profile.balance,50);
  assert.equal(chooseUpgrade(profile,'garden','berries').reason,'locked');
  const result = chooseUpgrade(profile,'crates','honey');
  assert.equal(result.profile.balance,10);
  assert.ok(persistFarmProfile(storage,result.profile));
  assert.deepEqual(readFarmProfile(storage),result.profile);
  assert.equal(chooseUpgrade(result.profile,'crates','honey').profile.balance,10);
  assert.equal(chooseUpgrade(result.profile,'crates','green').profile.balance,10);
  assert.equal(chooseUpgrade(result.profile,'garden','berries').reason,'unaffordable');
  assert.ok(map.has(PROGRESS_KEY)&&map.has(PROFILE_KEY));
});
test('one star per level affords the three early milestones without repeats', () => {
  let profile = grantWin(readFarmProfile(), 'tutorial', 0).profile;
  const steps = {2:['crates','honey'],5:['garden','berries'],8:['ornament','lantern']};
  for(let i=1;i<=8;i++){
    profile=grantWin(profile,'orchard-'+i,1).profile;
    if(steps[i]){
      const purchase=chooseUpgrade(profile,...steps[i]);
      assert.equal(purchase.reason,null);
      profile=purchase.profile;
    }
  }
  assert.equal(profile.balance,5);
});
test('unavailable storage is explicit and corrupted profile falls back without a crash', () => {
  const broken={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
  const profile=readFarmProfile(broken);
  assert.equal(profile.balance,0);
  assert.equal(persistFarmProfile(broken,profile),false);
  assert.equal(readFarmProfile({getItem:()=>'{'}).balance,0);
});
