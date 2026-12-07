import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame, glassAt, makeBoard, rainbowChoice, resolvePlacement } from '../src/engine.mjs';
import { CAMPAIGN, CHAPTERS, levelUnlocked, readProgress, recordWin, validateCampaign } from '../src/levels.mjs';

const routes = [
  [[.35,.15], [.35,6.5], [.35,2,true]],
  [[.35,2]],
  [[.35,7.5,true], [.35,.15], [.35,6.5,true]],
  [[.35,.15], [4.85,7.5]],
];
function shoot(g, x,y,swap,bomb = false){
  if (swap) assert.ok(g.swap());
  assert.ok(g.fire({x,y},bomb));
  while (g.phase === 'flying') g.step(.1);
  return g.lastResolution;
}
test('greenhouse catalog opens on the previous chapter victory and validates', () => {
  assert.equal(validateCampaign(), true);
  assert.equal(CHAPTERS[2].id, 'greenhouse');
  assert.equal(CHAPTERS[2].levels.length,10);
  const old = Object.fromEntries(CAMPAIGN.slice(0,17).map(l => [l.id,2]));
  const before = readProgress({getItem:()=>JSON.stringify({tutorial:true,stars:old})});
  assert.equal(levelUnlocked(before,18),false);
  assert.equal(levelUnlocked(recordWin(before,'berry-18',null,2),18),true);
});
for (const [i, route] of routes.entries()) {
  const level = CAMPAIGN[18+i];
  test(level.id + ' can be won without any boosters', () => {
    const g = new BubbleGame(level);
    const turns = route.map(args => shoot(g,...args));
    assert.equal(g.phase,'won');
    if(i===0) {
      assert.deepEqual(turns[0].damaged,[{cell:'0:2',fruit:'pear',cracked:true}]);
      assert.deepEqual(turns[1].damaged,[{cell:'0:2',fruit:'pear',cracked:false}]);
    }
    if(i===1) assert.equal(g.harvested,3);
  });
}
test('a clustered hit cracks a cell once and an unmatched shot does not damage glass', () => {
  const board = makeBoard([['apple','glass:pear:2','apple'],['apple']]);
  assert.equal(rainbowChoice(makeBoard([['glass:pear:2']]),'1:0'),null);
  const miss = resolvePlacement(board,'1:1','orange');
  assert.deepEqual(miss.damaged,[]);
  const hit = resolvePlacement(board,'1:1','apple');
  assert.equal(glassAt(hit.board.get('0:1')).hp,1);
  assert.equal(hit.damaged.length,1);
  assert.ok(!hit.popped.includes('0:1'));
});
test('direct bomb cracks or opens glass, does not directly collect a covered or newly exposed fruit', () => {
  const g = new BubbleGame({ rows:[[null,null,null,'glass:pear:2','apple']], current:'apple', next:'apple', bombs:2,
    shots:4, goal:{fruit:'pear',count:1} });
  shoot(g,3.5,0,false,true);
  assert.equal(g.board.get('0:3'),'glass:pear:1');
  assert.equal(g.harvested,0);
  shoot(g,3.5,0,false,true);
  assert.equal(g.board.get('0:3'),'pear');
  assert.equal(g.harvested,0);
  assert.equal(g.phase,'ready');
});
