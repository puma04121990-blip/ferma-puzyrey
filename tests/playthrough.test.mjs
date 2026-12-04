import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS} from '../src/levels/levels.ts';
import {start,swap,fire,settle} from '../src/gameplay/session.ts';
// Deterministic bounded beam search using real gameplay, no boosters.
// Samples pointer targets inside the field, plus both queue choices.
function solve(level){
 let beam=[{state:start(level),moves:[]}];
 for(let depth=0;depth<level.shots;depth++){
  const candidates=new Map();
  for(const item of beam){
   for(const swapped of [false,true]){
    const s=swapped?swap(item.state):item.state;
    const visited=new Set();
    for(const y of [0,150,300,390])for(let x=0;x<=320;x+=8){
     const f=fire(s,{x,y});const p=f.flight?.trace.cell;if(!p)continue;
     const k=p.row+':'+p.col;if(visited.has(k))continue;visited.add(k);
     const r=settle(f),moves=[...item.moves,{swapped,x,y}];
     if(r.phase==='won')return {state:r,moves};
     if(r.phase!=='ready')continue;
     const signature=JSON.stringify([[...r.grid.cells].sort(),r.current,r.next,r.seed,r.combo,r.progress]);
     const prior=candidates.get(signature);if(!prior||prior.state.score<r.score)candidates.set(signature,{state:r,moves});
    }
   }
  }
  beam=[...candidates.values()].sort((a,b)=>a.state.grid.cells.size-b.state.grid.cells.size||b.state.score-a.state.score).slice(0,24);
  if(!beam.length)break;
 }
 return null;
}
for(const level of LEVELS)test('level '+level.id+' is winnable without boosters or ads',()=>{
 const solved=solve(level);assert.ok(solved,'No solution found within search budget');
 let state=start(level);for(const move of solved.moves){if(move.swapped)state=swap(state);state=settle(fire(state,move));}
 if([9,11,13,18,33].includes(level.id))assert.ok(solved.moves.length>=2,'redesigned level still has a sampled one-shot win');
 assert.equal(state.phase,'won');assert.ok(state.shots>=0);assert.equal(state.boosters.shovel,1);assert.equal(state.boosters.bomb,1);assert.equal(state.boosters.rainbow,1);
 console.log('Level',level.id,'solution:',JSON.stringify(solved.moves),'stars',state.stars);
});
