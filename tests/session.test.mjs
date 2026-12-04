import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,swap,fire,settle} from '../src/gameplay/session.ts';
import {LEVELS,levelGrid} from '../src/levels/levels.ts';
import {center} from '../src/core/trajectory.ts';
test('all campaign levels load deterministically',()=>{
 assert.equal(LEVELS.length,20);for(const l of LEVELS){assert.ok(levelGrid(l).cells.size>0);assert.deepEqual(start(l),start(l));}
});
test('swap is free and fire spends exactly one shot',()=>{
 const s=start(LEVELS[0]),sw=swap(s);assert.equal(sw.current,s.next);assert.equal(sw.shots,s.shots);
 const f=fire(sw,{x:100,y:20});assert.equal(f.phase,'flying');assert.equal(f.shots,s.shots-1);assert.equal(fire(f,{x:50,y:0}),f);assert.equal(swap(f),f);
});
test('win on last shot beats loss and cannot settle twice',()=>{
 const level={id:99,name:'test',shots:1,seed:1,layout:['RR'],starThresholds:[30,40]};
 const s=start(level),f=fire(s,center({row:0,col:0})),r=settle(f);
 assert.equal(r.phase,'won');assert.equal(r.shots,0);assert.equal(r.stars,2);assert.equal(r.grid.cells.size,0);assert.equal(settle(r),r);
});
test('loss on last nonmatching shot',()=>{
 const level={id:99,name:'test',shots:1,seed:1,layout:['R......G'],starThresholds:[30,40]};
 const s=start(level),f=fire(s,{x:160,y:0}),r=settle(f);assert.equal(r.phase,'lost');assert.equal(r.shots,0);
});
test('invalid input does not spend shot',()=>{const s=start(LEVELS[0]);assert.equal(fire(s,{x:NaN,y:0}),s);});
