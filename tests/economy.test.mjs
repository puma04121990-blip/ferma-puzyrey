import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,begin,claim,upgrade,plant,harvest,selectSkin,buyBooster,decode,totalStars} from '../src/meta/campaign.ts';
import {CROPS,CROP_CATALOG,BUILDINGS,upgradeCost} from '../src/meta/farm.ts';
import {BOOSTERS,BOOSTER_CATALOG} from '../src/meta/inventory.ts';
import {ACHIEVEMENTS,claimAchievement} from '../src/meta/rewards.ts';
const win=(c,id)=>{const a=begin(c);return claim(a.campaign,a.attempt,id,1,100);};
test('entire farm and collection attainable on 50 first wins at one star, no ads or daily gifts',()=>{
 let c=fresh(),planted=0;
 for(let id=1;id<=50;id++){
  c=win(c,id);
  if(c.farm.crop&&c.farm.crop.wins.length===CROP_CATALOG[c.farm.crop.id].wins){const crop=c.farm.crop.id;c=harvest(c);c=selectSkin(c,CROP_CATALOG[crop].type,crop);}
  if(!c.farm.crop&&planted<CROPS.length){const before=c;c=plant(c,CROPS[planted]);if(c!==before)planted++;}
  for(const building of BUILDINGS){for(let i=0;i<2;i++)c=upgrade(c,building);}
  assert.ok(c.coins>=0&&c.seeds>=0);assert.deepEqual(decode(JSON.stringify(c)),c);
 }
 assert.equal(totalStars(c),50);assert.equal(c.farm.owned.length,5);assert.equal(Object.keys(c.farm.selected).length,5);
 assert.ok(BUILDINGS.every(b=>c.farm.buildings[b]===3));
 assert.equal(c.coins,4280);assert.equal(c.seeds,400);
 for(const id of BOOSTERS){const before=c;c=buyBooster(c,id);assert.equal(c.coins,before.coins-BOOSTER_CATALOG[id].price);}
 assert.equal(c.coins,3855);
});
test('all achievement rewards add exactly their configured value, without ad income',()=>{
 let c=fresh();for(let i=1;i<=50;i++){const a=begin(c);c=claim(a.campaign,a.attempt,i,3,200);}
 c={...c,farm:{...c.farm,owned:[...CROPS],buildings:{garden:3,barn:3,mill:3}}};
 const coins=ACHIEVEMENTS.reduce((n,a)=>n+a.coins,0),seeds=ACHIEVEMENTS.reduce((n,a)=>n+a.seeds,0);
 for(const a of ACHIEVEMENTS)c=claimAchievement(c,a.id);
 assert.equal(c.coins,5000+coins);assert.equal(c.seeds,500+seeds);assert.equal(c.rewards.claimed.length,9);
});
