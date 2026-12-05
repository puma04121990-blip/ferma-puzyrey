import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,begin,claim,decode,unlocked} from '../src/meta/campaign.ts';
import {claimAdWin,adWinAvailable} from '../src/meta/rewards.ts';
import {chooseCloud} from '../src/services/cloudDecision.ts';
const a=begin(fresh()),win=claim(a.campaign,a.attempt,1,3,200),raw=JSON.stringify(win);
test('missing formerly acknowledged cloud never replaces local progress with empty game',()=>{
 for(const local of [raw,JSON.stringify({...win,coins:140})]){
  const d=chooseCloud({raw:local,base:raw},null);
  assert.equal(d.blocked,true);assert.equal(d.raw,local);assert.equal(d.base,raw);
 }
 assert.equal(chooseCloud(null,null).blocked,false);
});
test('replays cannot grant first-win ad credit even when the caller says confirmed',()=>{
 const b=begin(win),replay=claim(b.campaign,b.attempt,1,3,200);
 assert.equal(adWinAvailable(replay,b.attempt),false);assert.equal(claimAdWin(replay,b.attempt,true),replay);
 const next=begin(replay),w=claim(next.campaign,next.attempt,2,3,200);
 assert.equal(claimAdWin(w,next.attempt,true).coins,w.coins+50);
});
test('reject out-of-campaign level IDs and impossible persisted ad attempts',()=>{
 assert.equal(unlocked({...win,best:{'50':{stars:3,score:1}}},51),false);
 assert.equal(decode(JSON.stringify({...win,best:{...win.best,'51':{stars:1,score:10}}})),null);
 for(const key of ['lastFirstWinAttempt','lastAdWinAttempt'])assert.equal(decode(JSON.stringify({...win,rewards:{...win.rewards,[key]:win.nextAttempt}})),null);
});
