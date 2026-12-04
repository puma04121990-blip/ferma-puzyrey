import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,decode,begin,claim,buyBooster,consumeBooster} from '../src/meta/campaign.ts';
import {start,arm,fire,settle,shovel} from '../src/gameplay/session.ts';
import {LEVELS} from '../src/levels/levels.ts';
const win=c=>{const a=begin(c);return claim(a.campaign,a.attempt,1,3,200)};
test('old saves acquire starter inventory once without losing progress',()=>{const c=win(fresh()),{inventory,...old}=c;assert.deepEqual(decode(JSON.stringify(old)),c);});
test('purchase debits exact price and persists, rejects insufficient funds',()=>{const c=win(fresh()),p=buyBooster(c,'bomb');assert.equal(p.coins,40);assert.equal(p.inventory.bomb,2);assert.equal(buyBooster(p,'rainbow'),p);assert.deepEqual(decode(JSON.stringify(p)),p);});
test('stock cap and invalid product',()=>{const c={...win(fresh()),inventory:{...fresh().inventory,shovel:99}};assert.equal(buyBooster(c,'shovel'),c);assert.equal(buyBooster(c,'bad'),c);});
test('arming is free; accepted shot debits once; replay and reload cannot restore stock',()=>{
 const a=begin(fresh()),s=start(LEVELS[0],a.campaign.inventory),armed=arm(s,'bomb');
 assert.equal(consumeBooster(a.campaign,a.attempt,armed.boosters),a.campaign);
 const f=fire(armed,{x:88,y:0});assert.equal(f.boosters.bomb,0);
 const c=consumeBooster(a.campaign,a.attempt,f.boosters);assert.equal(c.inventory.bomb,0);
 assert.equal(consumeBooster(c,a.attempt,f.boosters),c);
 assert.equal(settle(f).boosters.bomb,0);
 const b=begin(decode(JSON.stringify(c)));assert.equal(start(LEVELS[0],b.campaign.inventory).boosters.bomb,0);
 assert.equal(consumeBooster(b.campaign,a.attempt,{...c.inventory,shovel:0}),b.campaign);
});
test('invalid shovel and multiple charge mutations are rejected',()=>{
 const a=begin(fresh()),s=start(LEVELS[0],a.campaign.inventory);
 assert.equal(shovel(s,{row:8,col:0}),s);
 assert.equal(consumeBooster(a.campaign,a.attempt,{...a.campaign.inventory,shovel:0,bomb:0}),a.campaign);
 assert.equal(consumeBooster(a.campaign,a.attempt,{...a.campaign.inventory,shovel:2}),a.campaign);
});
test('invalid stored inventory cannot be loaded',()=>{assert.equal(decode(JSON.stringify({...fresh(),inventory:{shovel:-1,bomb:1,rainbow:1}})),null);});
