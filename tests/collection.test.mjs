import test from 'node:test';
import assert from 'node:assert/strict';
import { collectionCards } from '../src/collection.mjs';
test('each milestone needs one actual win, not three stars', () => {
  const wins = {'orchard-1':1,'orchard-3':3,'pond-38':1};
  assert.deepEqual(collectionCards(wins).filter(c=>c.unlocked).map(c=>c.id),
    ['first-apple','grape-branch','pond-rescue']);
});
test('replays and better stars cannot duplicate cards', () => {
  assert.deepEqual(collectionCards({'orchard-1':1}),collectionCards({'orchard-1':3}));
  assert.equal(collectionCards({'orchard-1':99,'berry-14':'3'}).filter(c=>c.unlocked).length,0);
});
