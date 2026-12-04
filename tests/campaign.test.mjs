import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,decode,begin,claim,unlocked,totalStars} from '../src/meta/campaign.ts';
test('first win unlocks next level and rewards once',()=>{
 const a=begin(fresh());assert.equal(unlocked(a.campaign,2),false);
 const r=claim(a.campaign,a.attempt,1,2,100);
 assert.equal(unlocked(r,2),true);assert.equal(r.coins,100);assert.equal(r.seeds,10);assert.equal(totalStars(r),2);
 assert.equal(claim(r,a.attempt,1,3,200),r);
});
test('replay improves stars only and rewards coins once per new attempt',()=>{
 const a=begin(fresh()),r=claim(a.campaign,a.attempt,1,2,100),b=begin(r),s=claim(b.campaign,b.attempt,1,3,80);
 assert.equal(totalStars(s),3);assert.equal(s.best['1'].score,100);assert.equal(s.coins,120);assert.equal(s.seeds,10);
 assert.equal(claim(s,b.attempt,1,3,1000),s);assert.equal(claim(s,a.attempt,1,3,1000),s);
});
test('cannot claim locked level or invalid stars',()=>{
 const a=begin(fresh());assert.equal(claim(a.campaign,a.attempt,2,3,100),a.campaign);assert.equal(claim(a.campaign,a.attempt,1,4,100),a.campaign);
});
test('save round trip, rejects malformed or newer schema',()=>{
 const a=begin(fresh()),r=claim(a.campaign,a.attempt,1,3,100);
 assert.deepEqual(decode(JSON.stringify(r)),r);assert.equal(decode('{broken'),null);assert.equal(decode(JSON.stringify({...r,schemaVersion:2})),null);assert.equal(decode(JSON.stringify({...r,coins:-1})),null);
});
