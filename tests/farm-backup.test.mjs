import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chooseCosmetic,chooseUpgrade,encodeBackup,grantWin,importBackup,readFarmProfile,UPGRADES} from '../src/farm-profile.mjs';
import {CAMPAIGN,TUTORIAL} from '../src/levels.mjs';

function storage() {
  const saved = new Map();
  return {getItem: key => saved.get(key),setItem: (key,value) => saved.set(key,value)};
}
function example() {
  let profile = readFarmProfile(null);
  for (const {id} of [TUTORIAL,...CAMPAIGN.slice(0,20)]) profile=grantWin(profile,id,2).profile;
  for (const item of UPGRADES) profile=chooseUpgrade(profile,item.id,item.options[0]).profile;
  profile=chooseCosmetic(profile,'sign').profile;
  return chooseCosmetic(profile,'sign').profile;
}

test('backup restores progress, upgrades and hidden cosmetics, never takes the balance from the file',()=>{
  const profile=example(), target=storage();
  const code=JSON.parse(encodeBackup(profile));
  code.balance=999999;
  const result=importBackup(JSON.stringify(code),readFarmProfile(target),target);
  assert.equal(result.reason,null);
  assert.deepEqual(result.profile,profile);
  assert.deepEqual(readFarmProfile(target),profile);
});

test('backup rejects malformed or impossible progress without writes',()=>{
  for (const code of ['', 'null', '[]', 'x'.repeat(8193), JSON.stringify({
    ...JSON.parse(encodeBackup(example())),stars:{[CAMPAIGN[5].id]:3},
  })]) {
    const target=storage();
    assert.equal(importBackup(code,readFarmProfile(target),target).reason,'invalid');
    assert.equal(readFarmProfile(target).progress.tutorial,false);
  }
});

test('backup cannot overwrite a profile and respects write failures',()=>{
  const code=encodeBackup(example()), target=storage();
  const blank=readFarmProfile(target);
  assert.equal(importBackup(code,blank,target).reason,null);
  assert.equal(importBackup(code,blank,target).reason,'existing');
  assert.equal(importBackup(code,example(),storage()).reason,'existing');
  assert.equal(importBackup(code,blank,{setItem(){throw Error('quota')}}).reason,'storage');
});
