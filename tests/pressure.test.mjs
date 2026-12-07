import test from 'node:test';
import assert from 'node:assert/strict';
import {pressureAfter, offsetCellCenter} from '../src/pressure.mjs';
test('moves the field only at the resolved shot boundary and warns before it',()=>{
  const base={every:3,maxRows:2};
  assert.deepEqual(pressureAfter({...base,shots:2}),{rows:0,shifted:false,inShots:1});
  assert.deepEqual(pressureAfter({...base,shots:3}),{rows:1,shifted:true,inShots:3});
  assert.deepEqual(pressureAfter({...base,shots:6}),{rows:2,shifted:true,inShots:null});
  assert.deepEqual(pressureAfter({...base,shots:9}),{rows:2,shifted:false,inShots:null});
});
test('a winning shot takes precedence over pressure',()=>{
  assert.deepEqual(pressureAfter({every:3,maxRows:3,shots:6,won:true}),{rows:1,shifted:false,inShots:null});
});
test('vertical offset leaves columns and relative geometry unchanged',()=>{
  const a=offsetCellCenter({x:1.5,y:.5},2,.86);
  const b=offsetCellCenter({x:2,y:1.36},2,.86);
  assert.equal(a.x,1.5);
  assert.equal(b.x,2);
  assert.ok(Math.abs((b.y-a.y)-.86)<1e-10);
});

import { BubbleGame, ORIGIN, ROW_STEP, traceShot } from '../src/engine.mjs';
test('the ceiling and impacts move together while row IDs remain stable',()=>{
  const base = traceShot(new Map(),{x:4,y:0});
  const moved = traceShot(new Map(),{x:4,y:0},ORIGIN,1);
  assert.equal(moved.contact.kind,'ceiling');
  assert.equal(moved.contact.y,base.contact.y+ROW_STEP);
  const g=new BubbleGame({ rows:[['pear']], current:'apple', next:'pear',
    pressure:{every:1,maxRows:2},shots:3 });
  assert.equal(g.fire({x:4,y:0}),true);
  assert.equal(g.pressureState.rows,0);
  while (g.phase==='flying') g.step(.1);
  assert.equal(g.pressureState.rows,1);
  assert.equal(g.board.get('0:0'),'pear');
  const aim=g.aim({x:7,y:0});
  assert.equal(aim.contact.y,moved.contact.y);
});
test('a winning ordinary shot prevents a scheduled drop',()=>{
  const g=new BubbleGame({rows:[[null,null,null,'apple','apple']],current:'apple',next:'apple',
    pressure:{every:1,maxRows:1},shots:1});
  assert.ok(g.fire({x:4,y:0}));
  while(g.phase==='flying')g.step(.1);
  assert.equal(g.phase,'won');
  assert.equal(g.pressureState.rows,0);
});

import { CAMPAIGN } from '../src/levels.mjs';
test('the ten Mill layouts have routes without bonuses, including a real drop on 40', () => {
  const routes = [
    [[.35,.15],[1.35,7.5]], [[.35,.15],[.35,.15,true]],
    [[.85,4],[1.85,6.5]], [[.35,5,true],[.35,.15]],
    [[.35,.15],[4.85,7.5]], [[.85,4],[4.85,7.5],[.35,.15],[.35,4,true]],
    [[.35,5,true],[.35,.15]], [[1.35,7.5,true],[.35,.15]],
    [[3.85,.15,true],[.35,.15]], [[4.85,5,true],[.85,7.5,true],[.35,7.5]],
  ];
  routes.forEach((route,index) => {
    const g = new BubbleGame(CAMPAIGN[38+index]);
    route.forEach(([x,y,swap],i) => {
      if(swap) assert.ok(g.swap());
      assert.ok(g.fire({x,y}));
      while(g.phase==='flying') g.step(.1);
      if(index===1&&i===0) assert.equal(g.pressureState.rows,1);
    });
    assert.equal(g.phase,'won');
    if(index===9) { assert.equal(g.harvested,3); assert.equal(g.pressureState.rows,1); }
  });
});
