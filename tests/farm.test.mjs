import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,decode,begin,claim,upgrade,plant,harvest,selectCorn,totalStars} from '../src/meta/campaign.ts';
const win=(c,id,stars=3)=>{const a=begin(c);return claim(a.campaign,a.attempt,id,stars,200);};
test('old v2 save migrates without losing resources',()=>{const c=win(fresh(),1);const {farm,...old}=c;assert.deepEqual(decode(JSON.stringify(old)),c);});
test('building uses coins and star threshold, never spends stars',()=>{const c=win(fresh(),1);const n=upgrade(c,'garden');assert.equal(n.farm.buildings.garden,2);assert.equal(n.coins,40);assert.equal(totalStars(n),3);assert.equal(upgrade(n,'garden'),n);});
test('crop progresses on distinct victories, not repeats or timers; harvest once',()=>{const c=win(fresh(),1),p=plant(c);assert.equal(p.seeds,0);assert.equal(plant(p),p);assert.equal(harvest(p),p);let a=win(p,1);assert.deepEqual(a.farm.crop.wins,[1]);a=win(a,1);assert.deepEqual(a.farm.crop.wins,[1]);a=win(a,2);const h=harvest(a);assert.equal(h.farm.owned.includes('corn'),true);assert.equal(h.farm.crop,null);assert.equal(harvest(h),h);assert.equal(plant(h),h);});
test('skin cannot be chosen until harvest; persists without changing star score',()=>{const c=win(fresh(),1);assert.equal(selectCorn(c,true),c);const h=harvest(win(win(plant(c),1),2));const s=selectCorn(h,true);assert.equal(s.farm.selected.yellow,'corn');assert.equal(totalStars(s),totalStars(h));assert.deepEqual(decode(JSON.stringify(s)),s);assert.equal(selectCorn(s,false).farm.selected.yellow,undefined);});
test('malformed farm data rejected',()=>{const c=fresh();assert.equal(decode(JSON.stringify({...c,farm:{...c.farm,selected:{yellow:'corn'}}})),null);});
