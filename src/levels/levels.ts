import {makeGrid} from '../core/grid.ts';
import type {Cell,Bubble,Grid,MatchType} from '../core/grid.ts';
export type Level=Readonly<{id:number;name:string;shots:number;seed:number;layout:readonly string[];starThresholds:readonly [number,number]}>;
const types:Record<string,MatchType>={R:'red',G:'green',Y:'yellow',O:'orange',P:'purple'};
export const LEVELS:readonly Level[]=[
 {id:1,name:'Первый урожай',shots:12,seed:1,layout:['RR.GG.YY'],starThresholds:[100,160]},
 {id:2,name:'Весёлый огород',shots:16,seed:2,layout:['RRGGYYRR','R.G.Y.R'],starThresholds:[200,320]},
 {id:3,name:'Большая грядка',shots:22,seed:3,layout:['RRGGYYOO','RRGYYOO','..GG....'],starThresholds:[300,450]}
];
export function levelGrid(level:Level):Grid{
  const entries:[Cell,Bubble][]=[];
  level.layout.forEach((row,r)=>{
    if(row.length>8-r%2)throw Error('Invalid level row');
    [...row].forEach((ch,c)=>{if(ch==='.')return;const type=types[ch];if(!type)throw Error('Invalid level type');entries.push([{row:r,col:c},{type}]);});
  });
  return makeGrid(8,10,entries);
}
