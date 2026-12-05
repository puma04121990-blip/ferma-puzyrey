import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,decode,begin,claim} from '../src/meta/campaign.ts';
import {claimDaily,dailyAvailable,localDay,claimAchievement,achievementProgress,ACHIEVEMENTS} from '../src/meta/rewards.ts';
const win=(c,id,stars=3)=>{const a=begin(c);return claim(a.campaign,a.attempt,id,stars,200);};
test('daily gift once per local calendar day; no missed-day penalty',()=>{
 const c=fresh(),a=claimDaily(c,'2026-12-04');assert.equal(a.coins,30);assert.equal(a.seeds,3);
 assert.equal(claimDaily(a,'2026-12-04'),a);assert.equal(claimDaily(a,'2026-12-03'),a);
 const b=claimDaily(a,'2026-12-10');assert.equal(b.coins,60);assert.equal(b.seeds,6);
 assert.equal(dailyAvailable(b,'2026-12-11'),true);
});
test('local day is calendar date and invalid dates cannot credit',()=>{
 assert.equal(localDay(new Date(2026,11,4,23,59)),'2026-12-04');assert.equal(localDay(new Date(2026,11,5,0,0)),'2026-12-05');
 const c=fresh();for(const d of ['','2026-02-30','2026-13-01','2026-2-01'])assert.equal(claimDaily(c,d),c);
});
test('achievement unlocks once and repeated wins do not increase unique level count',()=>{
 const c=fresh();assert.equal(claimAchievement(c,'first_win'),c);
 const w=win(c,1),r=claimAchievement(w,'first_win');assert.equal(r.coins,w.coins+50);assert.equal(r.seeds,w.seeds+5);
 assert.equal(claimAchievement(r,'first_win'),r);
 const replay=win(r,1);assert.equal(achievementProgress(replay,'ten_levels'),1);assert.equal(claimAchievement(replay,'ten_levels'),replay);
});
test('all achievement thresholds and claim IDs are unique',()=>{
 let c=fresh();for(let i=1;i<=50;i++)c=win(c,i);
 c={...c,farm:{...c.farm,owned:['corn','strawberry','pumpkin','cucumber','plum'],buildings:{garden:3,barn:3,mill:3}}};
 assert.equal(new Set(ACHIEVEMENTS.map(a=>a.id)).size,ACHIEVEMENTS.length);
 for(const a of ACHIEVEMENTS){assert.ok(achievementProgress(c,a.id)>=a.target);const next=claimAchievement(c,a.id);assert.equal(next.coins,c.coins+a.coins);c=next;}
 assert.equal(c.rewards.claimed.length,9);assert.deepEqual(decode(JSON.stringify(c)),c);
});
test('old saves migrate and preserve progress; malformed reward records rejected',()=>{
 const c=win(fresh(),1),{rewards,...old}=c;assert.deepEqual(decode(JSON.stringify(old)),{...c,rewards:{...c.rewards,lastFirstWinAttempt:0}});
 for(const r of [{lastDaily:'2026-02-30',claimed:[]},{lastDaily:null,claimed:['first_win','first_win']},{lastDaily:null,claimed:['unknown']}])assert.equal(decode(JSON.stringify({...c,rewards:r})),null);
});
test('daily and achievement claims persist independently across reload',()=>{
 const c=claimAchievement(claimDaily(win(fresh(),1),'2026-12-04'),'first_win'),r=decode(JSON.stringify(c));
 assert.equal(claimDaily(r,'2026-12-04'),r);assert.equal(claimAchievement(r,'first_win'),r);
 assert.equal(claimAchievement(r,'unknown'),r);
});
