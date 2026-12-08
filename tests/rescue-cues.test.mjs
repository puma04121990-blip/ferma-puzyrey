import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BubbleGame,CHICK} from '../src/engine.mjs';
import {CAMPAIGN} from '../src/levels.mjs';
import {mechanicCue} from '../src/mechanic-cues.mjs';

for (const [number,fruit,steps] of [[16,'apple',['1:2','2:3']],[29,'pear',['1:2','2:2','3:2']]]) {
  test(`level ${number} teaches the actual fruit and its supporting chain`, () => {
    const level=CAMPAIGN[number-1], g=new BubbleGame(level);
    const cue=mechanicCue(level.id,g);
    assert.deepEqual(cue.links,steps);
    assert.equal(g.board.get(cue.links.at(-1)),CHICK);
    assert.equal(g.current,fruit);
    assert.ok(cue.support.every(k => [fruit,'crate'].includes(g.board.get(k))));
    assert.ok(g.fire({x:.35,y:2}));
    assert.equal(mechanicCue(level.id,g),null);
    while(g.phase==='flying') g.step(.1);
    assert.equal(g.phase,'won');
    assert.ok(cue.support.every(k => g.lastResolution.popped.includes(k)));
    assert.ok(g.lastResolution.dropped.includes(cue.links.at(-1)));
    assert.equal(g.harvested,1);
  });
}
