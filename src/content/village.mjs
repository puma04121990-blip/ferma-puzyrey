import {authoredLevel,g} from './author.mjs';
const village=(num,title,shoots,queue,rows,goals,anchors)=>authoredLevel(num,title,shoots,queue,rows,goals,anchors,'village');
export const villageFinale=[
 village(6,'За поворотом ручья',10,'ZP',[
  'PPS.CCZZ',
  'P.S.CCZ',
  '..SS..ZZ',
  '..S....'
 ],[g('clear',1)]),
 village(7,'Ящики у моста',10,'TP',[
  'TTPPXPTT',
  'TT..PPT',
  '.C...TT.'
 ],[g('breakCrate',1),g('collect',5,'tomato')]),
 village(8,'Два подхода ко льду',13,'TC',[
  'TTtCCcPP',
  'TT.CC.P',
  'SS....PP'
 ],[g('breakIce',2)]),
 village(9,'Тропинка для цыплёнка',11,'ZC',[
  'ZZ..PPCC',
  'ZZ..PCC',
  '..TT...C'
 ],[g('rescue',1)],[[18,23]]),
 village(10,'Сундук у амбара',14,'TC',[
  'TTXCCZPP',
  'TT.CZZP',
  'SSTCCtPP',
  '.S....P'
 ],[g('breakCrate',1),g('collect',4,'corn'),g('rescue',1)],[[18,30]])
];
