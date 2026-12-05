import {test} from 'node:test';
import assert from 'node:assert/strict';
import {VkPlatform} from '../src/platforms/vk.ts';
import {fresh,begin,claim,decode} from '../src/meta/campaign.ts';
import {claimDaily,claimAdDaily,claimAdWin,adDailyAvailable,adWinAvailable} from '../src/meta/rewards.ts';
const day='2026-12-05';
test('daily ad is optional, requires base gift and positive show result, once per date',()=>{
 const c=fresh();assert.equal(claimAdDaily(c,day,true),c);
 const d=claimDaily(c,day);assert.equal(d.coins,30);assert.equal(claimAdDaily(d,day,false),d);
 const a=claimAdDaily(d,day,true);assert.equal(a.coins,60);assert.equal(a.seeds,3);
 const r=decode(JSON.stringify(a));assert.equal(adDailyAvailable(r,day),false);assert.equal(claimAdDaily(r,day,true),r);
 assert.equal(claimAdDaily(r,'2026-12-04',true),r);
});
test('win ad credit is once per claimed attempt, no rating or seed change',()=>{
 const c=begin(fresh()),w=claim(c.campaign,c.attempt,1,3,200);
 assert.equal(claimAdWin(c.campaign,c.attempt,true),c.campaign);
 assert.equal(claimAdWin(w,c.attempt,false),w);
 const a=claimAdWin(w,c.attempt,true);assert.equal(a.coins,150);assert.deepEqual(a.best,w.best);assert.equal(a.seeds,w.seeds);
 const r=decode(JSON.stringify(a));assert.equal(adWinAvailable(r,c.attempt),false);assert.equal(claimAdWin(r,c.attempt,true),r);
 const n=begin(r);assert.equal(claimAdWin(n.campaign,c.attempt,true),n.campaign);
});
test('VK availability is not a reward and false/cancel/error do not reward',async()=>{
 for(const [check,show,expected] of [[false,true,'unavailable'],[true,false,'cancelled'],[true,'yes','cancelled'],[true,true,'rewarded'],[true,Error('failure'),'error']]){
  const calls=[];const vk=new VkPlatform({isEmbedded:()=>true,async send(m,p){calls.push([m,p]);if(m==='VKWebAppCheckNativeAds')return {result:check};if(show instanceof Error)throw show;return {result:show};}},1);
  assert.equal(await vk.showRewarded(20,20),expected);
  assert.equal(calls.length,check?2:1);assert.ok(calls.every(([,p])=>p.ad_format==='reward'));
 }
});
test('concurrent and timed-out shows cannot grant or start another show until native completion',async()=>{
 let resolve,shows=0;const native=new Promise(r=>resolve=r);
 const vk=new VkPlatform({isEmbedded:()=>true,async send(m){if(m==='VKWebAppCheckNativeAds')return {result:true};shows++;return native;}},1);
 const first=vk.showRewarded(20,10);assert.equal(await vk.showRewarded(20,10),'unavailable');
 assert.equal(await first,'error');assert.equal(await vk.showRewarded(20,10),'unavailable');assert.equal(shows,1);
 resolve({result:true});await new Promise(r=>setTimeout(r,0));assert.equal(await vk.showRewarded(20,20),'rewarded');
});
test('legacy reward records migrate with no advertising credits',()=>{
 const c=fresh(),old={...c,rewards:{lastDaily:null,claimed:[]}};
 assert.deepEqual(decode(JSON.stringify(old)),c);
 assert.equal(decode(JSON.stringify({...c,rewards:{...c.rewards,lastAdDaily:day}})),null);
});
