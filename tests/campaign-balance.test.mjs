import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BubbleGame, COLS } from '../src/engine.mjs';
import { CAMPAIGN, CHAPTERS, TUTORIAL, ratingFor } from '../src/levels.mjs';
import { COSMETICS, UPGRADES, chooseCosmetic, chooseUpgrade, grantWin, readFarmProfile } from '../src/farm-profile.mjs';

const routes = JSON.parse(readFileSync(new URL('./full-campaign-routes.json', import.meta.url), 'utf8'));

function replay(config, route, offsetMove = -1, offset = 0) {
  const game = new BubbleGame(config);
  for (const [i, [x, y, swap]] of route.entries()) {
    if (game.phase !== 'ready') break;
    if (swap) game.swap();
    const aimX = Math.max(.001, Math.min(COLS - .001, x + (i === offsetMove ? offset : 0)));
    if (!game.fire({x:aimX, y})) return game;
    while (game.phase === 'flying') game.step(.1);
  }
  return game;
}

test('campaign balance: known routes win and produce a report on single aiming deviations', t => {
  assert.equal(Object.keys(routes).length, CAMPAIGN.length);
  let minReserve = Infinity;
  let threeStars = 0;
  let successes = 0;
  let attempts = 0;
  const sensitive = [];
  let number = 0;
  for (const chapter of CHAPTERS) {
    const rows = [];
    for (const config of chapter.levels) {
      const n = ++number;
      const run = replay(config, routes[n]);
      assert.equal(run.phase, 'won', `Level ${n} has no verified base route`);
      const used = config.shots - run.shots;
      minReserve = Math.min(minReserve,run.shots);
      threeStars += Number(ratingFor(config.shots,run.shots) === 3);
      let passed = 0;
      for (let i=0; i<used; i++) {
        for (const dx of [-.08,.08]) {
          passed += Number(replay(config,routes[n],i,dx).phase === 'won');
        }
      }
      attempts += 2 * used;
      successes += passed;
      if (passed < 2 * used) sensitive.push(n);
      rows.push(`${n}: ${used}/${config.shots}, ${passed}/${2*used}`);
    }
    t.diagnostic(`${chapter.id}: ${rows.join(' | ')}`);
  }
  t.diagnostic(`Minimum reserve: ${minReserve}; three stars: ${threeStars}/${number}; offset wins: ${successes}/${attempts}; sensitive: ${sensitive.join(', ')}`);
});

for (const stars of [1,3]) {
  test(`campaign economy: ${stars}★ wins fund the whole farm without replaying`, t => {
    let {profile} = grantWin(readFarmProfile(null),TUTORIAL.id,stars);
    assert.equal(profile.balance,0);
    const purchases = {};
    for (const [i, config] of CAMPAIGN.entries()) {
      profile = grantWin(profile,config.id,stars).profile;
      for (const [items, field, buy] of [
        [UPGRADES,'upgrades',(p, item) => chooseUpgrade(p,item.id,item.options[0])],
        [COSMETICS,'cosmetics',(p, item) => chooseCosmetic(p,item.id)],
      ]) {
        for (const item of items) {
          if (Object.hasOwn(profile[field],item.id)) continue;
          const result = buy(profile,item);
          if (!result.reason) {
            profile = result.profile;
            purchases[item.id] = i+1;
          } else {
            assert.ok(['unaffordable','locked'].includes(result.reason), result.reason);
            break;
          }
        }
      }
      assert.equal(Object.keys(profile.progress.stars).length,i+1);
      assert.ok(profile.balance >= 0);
    }
    assert.equal(Object.keys(purchases).length,UPGRADES.length+COSMETICS.length);
    assert.equal(profile.balance,CAMPAIGN.length*(20+5*stars)-[...UPGRADES,...COSMETICS].reduce((sum,item) => sum+item.price,0));
    t.diagnostic(`Purchase levels: ${JSON.stringify(purchases)}; remaining coins: ${profile.balance}`);
  });
}
