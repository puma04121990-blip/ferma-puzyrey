import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BubbleGame} from '../src/engine.mjs';

function resolve(game,x) {
  assert.ok(game.fire({x,y:.05}));
  while (game.phase === 'flying') game.step(.1);
}
test('a last matching color disappears from both queue slots after the hit', () => {
  const g = new BubbleGame({ rows:[['apple','apple',null,null,null,null,'pear','pear']],
    current:'apple', next:'apple', shots:6, seed:42 });
  resolve(g,1);
  assert.equal(g.phase,'ready');
  assert.deepEqual(g.availableFruits(true),['pear']);
  assert.deepEqual([g.current,g.next],['pear','pear']);
  assert.ok(g.swap());
  assert.deepEqual([g.current,g.next],['pear','pear']);
  assert.equal(g.shots,5);
});
test('loaded valid colors stay, while a replacement prefers exposed fruit', () => {
  const g = new BubbleGame({ rows:[['glass:pear:2',null,'grape','orange']],
    current:'orange', next:'apple', shots:6, seed:42 });
  g.reconcileQueue();
  assert.equal(g.current,'orange');
  assert.ok(['grape','orange'].includes(g.next));
});
test('an all-glass board uses its actual colors, not unrelated colors', () => {
  const g = new BubbleGame({ rows:[['glass:pear:2','glass:pear:1']], shots:6, seed:42 });
  assert.deepEqual([g.current,g.next],['pear','pear']);
});
