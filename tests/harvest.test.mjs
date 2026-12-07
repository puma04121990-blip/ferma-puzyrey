import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame, bombCells, cellKey, neighbors } from '../src/engine.mjs';
import { CHAPTER } from '../src/levels.mjs';

const A = 'apple', P = 'pear';
function hit(game, x, y = 0, bomb = false) {
  assert.ok(game.fire({ x, y }, bomb));
  for (let i = 0; i < 80 && game.phase === 'flying'; i++) game.step(.1);
  return game.lastResolution;
}
test('harvest excludes the shot fruit, includes original fallen fruit, and wins on last shot with other fruit left', () => {
  const match = new BubbleGame({ rows: [[null,null,null,A,A,null,P]], current:A, shots:1, goal:{fruit:A,count:2} });
  hit(match, 4);
  assert.equal(match.score, 3);
  assert.equal(match.harvested, 2);
  assert.equal(match.phase, 'won');
  assert.equal(match.board.size, 1);
  const fall = new BubbleGame(CHAPTER[2]);
  fall.swap(); hit(fall, .25, 0); hit(fall, .25, 3);
  assert.equal(fall.harvested, 7);
  assert.ok(fall.lastResolution.dropped.length >= 6);
  assert.equal(fall.phase,'won');
});
test('impossible harvest is rejected and an unsuccessful last shot loses', () => {
  assert.throws(() => new BubbleGame({ rows: [[A]], goal: {fruit:A,count:2} }), /Impossible harvest/);
  const miss=new BubbleGame({rows:[[null,null,null,A,A]],current:A,shots:1,goal:{fruit:A,count:2}});
  hit(miss, 0);
  assert.equal(miss.phase, 'lost');
  assert.equal(miss.harvested, 0);
});
test('bomb preview uses only the center and adjacent filled cells', () => {
  const center=cellKey(1,1);
  const near=neighbors(1,1);
  const board=new Map([center,...near,'0:7'].map(k=>[k,A]));
  assert.deepEqual(bombCells(board,center),[center,...near]);
});
test('bomb takes one shot and one charge, leaves the regular queue untouched, and cannot be fired twice', () => {
  const game=new BubbleGame({rows:[[A,A,null,A,A,null,P]],current:P,next:A,shots:3,bombs:1});
  assert.ok(game.fire({x:4,y:0},true));
  assert.equal(game.flight.fruit,'bomb');
  assert.deepEqual([game.shots,game.bombs,game.current,game.next],[2,0,P,A]);
  assert.equal(game.fire({x:4,y:0},true),false);
  for(let i=0;i<80&&game.phase==='flying';i++)game.step(.1);
  assert.equal(game.board.size,5-game.lastResolution.removed);
  assert.equal(game.fire({x:4,y:0},true),false);
});
test('apple level can be won with one bomb while leaving unrelated fruit', () => {
  const game=new BubbleGame(CHAPTER[4]);
  for(const [x,y,mode] of [[.25,6.5,1],[.25,6.5,2],[2.75,0,0],[.25,6.5,0],[.25,7.5,1],[.25,6.5,0],[.75,6.5,1],[.25,0,0],[.25,3,1]]) {
    if(mode===1)assert.ok(game.swap());
    hit(game,x,y,mode===2);
  }
  assert.equal(game.phase,'won');
  assert.equal(game.bombs,0);
  assert.ok(game.board.size>0);
});
