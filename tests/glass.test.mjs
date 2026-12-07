import test from 'node:test';
import assert from 'node:assert/strict';
import { readGlass, hitGlass } from '../src/glass.mjs';
const types = ['apple','pear'];
test('glass cracks only once per shot, then exposes the fruit on a separate shot', () => {
  const board = new Map([['1:0','glass:apple:2'],['1:1','pear']]);
  assert.deepEqual(hitGlass(board,['1:0','1:0','1:1'],types),[{cell:'1:0',fruit:'apple',cracked:true}]);
  assert.equal(board.get('1:0'),'glass:apple:1');
  assert.deepEqual(hitGlass(board,['1:0'],types),[{cell:'1:0',fruit:'apple',cracked:false}]);
  assert.equal(board.get('1:0'),'apple');
  assert.equal(board.get('1:1'),'pear');
});
test('unknown fruit, hit points or token are not valid glass cells', () => {
  for (const x of ['glass:chick:2','glass:apple:0','glass:pear:3','glass:apple:2:x','crate',null])
    assert.equal(readGlass(x,types),null);
  assert.deepEqual(readGlass('glass:pear:1',types),{fruit:'pear',hp:1});
});
