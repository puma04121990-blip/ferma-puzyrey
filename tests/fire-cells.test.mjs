import test from 'node:test';
import assert from 'node:assert/strict';
import { fireHits } from '../src/fire-cells.mjs';
test('fire lists the first three reachable targets, ignoring protected cells and out-of-path hits', () => {
  const path = [{from:{x:0,y:8},to:{x:0,y:0}}];
  const cells = [
    {key:'end',x:0,y:1},{key:'middle',x:0,y:5},{key:'later',x:0,y:2},
    {key:'first',x:0,y:7},{key:'chick',x:0,y:8,protected:true},{key:'aside',x:1.2,y:7},
    {key:'past',x:0,y:-1.2}
  ];
  assert.deepEqual(fireHits(path,cells), ['first','middle','later']);
});
test('reflected path keeps the same target from being counted twice', () => {
  const path=[{from:{x:0,y:3},to:{x:3,y:0}},{from:{x:3,y:0},to:{x:6,y:3}}];
  const cells = [{key:'corner',x:3,y:0},{key:'after',x:5,y:2},{key:'before',x:1,y:2}];
  assert.deepEqual(fireHits(path,cells), ['before','corner','after']);
});
