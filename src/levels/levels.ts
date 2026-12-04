import {makeGrid} from '../core/grid.ts';
import type {Cell,Bubble,Grid,MatchType} from '../core/grid.ts';
export type Objective=Readonly<{kind:'clear'}|{kind:'collect';type:MatchType;count:number}|{kind:'ice'|'crate'|'animal';count:number}>;
export type Level=Readonly<{id:number;name:string;shots:number;seed:number;layout:readonly string[];starThresholds:readonly [number,number];objective?:Objective;zone?:number}>;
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
 {id:10,name:'Праздник урожая',shots:18,seed:10,layout:['RRGGYYPP','RRGYYPP','..GG....'],starThresholds:[300,500]},
 {id:11,zone:2,name:'Ящики с урожаем',shots:10,seed:11,layout:['RRCGYYOO','RR.GYOO'],objective:{kind:'crate',count:1},starThresholds:[110,170]},
 {id:12,zone:2,name:'Склад у поля',shots:12,seed:12,layout:['RRCCYYGG','RR.YYGG','..OO....'],objective:{kind:'crate',count:2},starThresholds:[130,230]},
 {id:13,zone:2,name:'Потерявшийся цыплёнок',shots:10,seed:13,layout:['GGAARRYY','GG.RRYY'],objective:{kind:'animal',count:2},starThresholds:[140,250]},
 {id:14,zone:2,name:'Кукурузные тропы',shots:14,seed:14,layout:['YYRRGGPP','YYRRGPP','..OO....','..OO...'],objective:{kind:'collect',type:'yellow',count:4},starThresholds:[160,260]},
 {id:15,zone:2,name:'Сбор на складе',shots:14,seed:15,layout:['RRCGYYOO','RR.GYOO','..GGCC..','..GG...'],objective:{kind:'crate',count:3},starThresholds:[200,320]},
 {id:16,zone:2,name:'Цыплята в беде',shots:14,seed:16,layout:['RRGGYYOO','RRGYYOO','..AA....','..GG...'],objective:{kind:'animal',count:2},starThresholds:[170,300]},
 {id:17,zone:2,name:'После заморозков',shots:15,seed:17,layout:['RRgGYYoO','RR.G.YO','..CC....','..GG...'],objective:{kind:'ice',count:2},starThresholds:[200,330]},
 {id:18,zone:2,name:'Фиолетовый урожай',shots:16,seed:18,layout:['PPRRGGYY','PPRRGYY','..PPCC..','..PP...'],objective:{kind:'collect',type:'purple',count:7},starThresholds:[220,380]},
 {id:19,zone:2,name:'Спасательная команда',shots:16,seed:19,layout:['RRAAGGYY','RRCGGYY','..OOAA..','..OO...'],objective:{kind:'animal',count:4},starThresholds:[240,400]},
 {id:20,zone:2,name:'Большая ярмарка',shots:20,seed:20,layout:['RRCGYYOO','RRAGYOO','..GGPP..','..GGPP.','...YY...'],starThresholds:[360,580]},
 {id:21,zone:3,name:'Сад на рассвете',shots:13,seed:21,layout:['RRGGYYPP','RRGYYPP','OO..GG..','OO..GG.'],starThresholds:[300,540]},
 {id:22,zone:3,name:'Клубничные ряды',shots:11,seed:22,layout:['RRGGYYRR','RRGYYRR','..RRCC..','..RR...'],objective:{kind:'collect',type:'red',count:10},starThresholds:[170,350]},
 {id:23,zone:3,name:'Цыплята под ветвями',shots:13,seed:23,layout:['RRAAGGYY','RRCGGYY','..OOAA..','..OO...','...PP...'],objective:{kind:'animal',count:4},starThresholds:[180,350]},
 {id:24,zone:3,name:'Садовые запасы',shots:14,seed:24,layout:['RRCCYYGG','RR.YYGG','OOCCPP..','OO.PP..','..GG....'],objective:{kind:'crate',count:4},starThresholds:[250,430]},
 {id:25,zone:3,name:'Сливовый склон',shots:14,seed:25,layout:['PPRRGGPP','PPRRGPP','..PPYY..','..PPYY.','...OO...'],objective:{kind:'collect',type:'purple',count:10},starThresholds:[220,400]},
 {id:26,zone:3,name:'Мозаика сада',shots:16,seed:26,layout:['RRGGYYPP','RRGYYPP','OOCCGG..','OO.GG..','...YY...'],starThresholds:[390,660]},
 {id:27,zone:3,name:'Утренний иней',shots:13,seed:27,layout:['RRgGYYoO','RR.G.YO','..CCpP..','..GGPP.'],objective:{kind:'ice',count:3},starThresholds:[230,390]},
 {id:28,zone:3,name:'Зелёный лабиринт',shots:14,seed:28,layout:['GGRRYYGG','GGRRYGG','..GGCC..','..GG...','...PP...'],objective:{kind:'collect',type:'green',count:10},starThresholds:[220,410]},
 {id:29,zone:3,name:'Спасение в саду',shots:16,seed:29,layout:['RRAAGGYY','RRCGGYY','OOCCAA..','OO.PP..','..PPAA..'],objective:{kind:'animal',count:6},starThresholds:[280,480]},
 {id:30,zone:3,name:'Большой праздник сада',shots:19,seed:30,layout:['RRCGYYOO','RRAGYOO','..GGPP..','..GGPP.','...YY...','...RR..'],starThresholds:[450,750]}
];
export const ZONES=[{id:1,name:'Деревенский огород'},{id:2,name:'Кукурузные поля'},{id:3,name:'Фруктовый сад'}] as const;
export function levelGrid(level:Level):Grid{
  if(!Number.isSafeInteger(level.id)||level.id<1||!Number.isSafeInteger(level.shots)||level.shots<1||level.layout.length>9||level.starThresholds[0]<0||level.starThresholds[0]>level.starThresholds[1])throw Error('Invalid level configuration');
  const entries:[Cell,Bubble][]=[];
  level.layout.forEach((row,r)=>{
    if(row.length>8-r%2)throw Error('Invalid level row');
    [...row].forEach((ch,c)=>{if(ch==='.')return;if(ch==='C'||ch==='A'){entries.push([{row:r,col:c},{type:'red',obstacle:ch==='C'?'crate':'animal'}]);return;}const type=types[ch.toUpperCase()];if(!type)throw Error('Invalid level type');entries.push([{row:r,col:c},ch===ch.toLowerCase()?{type,ice:true}:{type}]);});
  });
  const objective=level.objective??{kind:'clear'};
  if(!entries.length)throw Error('Empty level');
  if(objective.kind!=='clear'&&(!Number.isSafeInteger(objective.count)||objective.count<1||objective.count>entries.filter(([,b])=>objective.kind==='collect'?!b.obstacle&&b.type===objective.type:objective.kind==='ice'?b.ice:b.obstacle===objective.kind).length))throw Error('Invalid objective count');
  return makeGrid(8,10,entries);
}
