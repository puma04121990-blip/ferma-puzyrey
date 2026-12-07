import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGoalTracker } from '../src/goal-tracker.mjs';
test('every fruit target must be met and repeated cells never pay twice',()=>{
  const board=new Map([['0:0','apple'],['1:0','glass:grape:2'],['1:1','grape']]);
  const goal=makeGoalTracker(board,[{fruit:'apple',count:1},{fruit:'grape',count:2}],
    cell=>cell.startsWith('glass:')?cell.split(':')[1]:cell);
  goal.remove(['0:0','1:0','1:0','other']);
  assert.deepEqual(goal.summary(),[{fruit:'apple',count:1,have:1},{fruit:'grape',count:2,have:1}]);
  assert.equal(goal.complete,false);
  goal.remove(['1:1','0:0']);
  assert.equal(goal.complete,true);
});
test('impossible and duplicate goals are rejected',()=>{
  const board=new Map([['0:0','apple']]);
  assert.throws(()=>makeGoalTracker(board,[{fruit:'apple',count:2}],x=>x), /Impossible/);
  assert.throws(()=>makeGoalTracker(board,[{fruit:'apple',count:1},{fruit:'apple',count:1}],x=>x), /Invalid/);
});
