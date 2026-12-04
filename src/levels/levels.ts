import {makeGrid} from '../core/grid.ts';
import type {Cell,Bubble,Grid,MatchType} from '../core/grid.ts';
export type Objective=Readonly<{kind:'clear'}|{kind:'collect';type:MatchType;count:number}|{kind:'ice';count:number}>;
export type Level=Readonly<{id:number;name:string;shots:number;seed:number;layout:readonly string[];starThresholds:readonly [number,number];objective?:Objective}>;
const types:Record<string,MatchType>={R:'red',G:'green',Y:'yellow',O:'orange',P:'purple'};
export const LEVELS:readonly Level[]=[
 {id:1,name:'Первый урожай',shots:12,seed:1,layout:['RR.GG.YY'],starThresholds:[100,160]},
 {id:2,name:'Весёлый огород',shots:16,seed:2,layout:['RRGGYYRR','R.G.Y.R'],starThresholds:[200,320]},
 {id:3,name:'Большая грядка',shots:22,seed:3,layout:['RRGGYYOO','RRGYYOO','..GG....'],starThresholds:[300,450]},
 {id:4,name:'Помидорная грядка',shots:9,seed:4,layout:['RR.GG.RR','R..GG.R'],objective:{kind:'collect',type:'red',count:6},starThresholds:[100,170]},
 {id:5,name:'Золотой урожай',shots:10,seed:5,layout:['YYRRGGYY','YY.R.YY'],objective:{kind:'collect',type:'yellow',count:6},starThresholds:[130,200]},
 {id:6,name:'Цветные ряды',shots:12,seed:6,layout:['RRGGYYOO','RRGYYOO'],starThresholds:[220,350]},
 {id:7,name:'Холодное утро',shots:10,seed:7,layout:['RRgG.YY.'],objective:{kind:'ice',count:1},starThresholds:[70,120]},
 {id:8,name:'Ледяная грядка',shots:12,seed:8,layout:['RRgGYYoO','RR.G.YO'],objective:{kind:'ice',count:2},starThresholds:[120,220]},
 {id:9,name:'Большой сбор',shots:14,seed:9,layout:['RRGGYYOO','RRGYYOO','..GG....'],objective:{kind:'collect',type:'green',count:5},starThresholds:[150,260]},
 {id:10,name:'Праздник урожая',shots:18,seed:10,layout:['RRGGYYPP','RRGYYPP','..GG....'],starThresholds:[300,500]}
];
export function levelGrid(level:Level):Grid{
  if(!Number.isSafeInteger(level.id)||level.id<1||!Number.isSafeInteger(level.shots)||level.shots<1||level.layout.length>9||level.starThresholds[0]<0||level.starThresholds[0]>level.starThresholds[1])throw Error('Invalid level configuration');
  const entries:[Cell,Bubble][]=[];
  level.layout.forEach((row,r)=>{
    if(row.length>8-r%2)throw Error('Invalid level row');
    [...row].forEach((ch,c)=>{if(ch==='.')return;const type=types[ch.toUpperCase()];if(!type)throw Error('Invalid level type');entries.push([{row:r,col:c},ch===ch.toLowerCase()?{type,ice:true}:{type}]);});
  });
  const objective=level.objective??{kind:'clear'};
  if(!entries.length)throw Error('Empty level');
  if(objective.kind!=='clear'&&(!Number.isSafeInteger(objective.count)||objective.count<1||objective.count>entries.filter(([,b])=>objective.kind==='ice'?b.ice:b.type===objective.type).length))throw Error('Invalid objective count');
  return makeGrid(8,10,entries);
}
