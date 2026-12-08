import {authoredLevel,g} from './author.mjs';
const cornfield=(num,title,shoots,queue,rows,goals,anchors)=>authoredLevel(num,title,shoots,queue,rows,goals,anchors,'corn');
export const cornfieldLevels=[
 cornfield(11,'Золотые ряды',9,'CP',[
  'CCPPCCPP','CCPPCCP','TCC..CCS'
 ],[g('collect',6,'corn')]),
 cornfield(12,'Початки под навесом',11,'TP',[
  'TT..PPSS','TT..PSS','CC..CCCZ','.C..CCC'
 ],[g('collect',7,'corn')]),
 cornfield(13,'Поворот у изгороди',9,'CZ',[
  'CCXZZSST','CC.XZST','.CCCZZTT','..C....'
 ],[g('breakCrate',2)]),
 cornfield(14,'Иней на початках',12,'CT',[
  'CCcTTtCC','CC.TT.C','PP..CCPP','.P....P'
 ],[g('breakIce',2)]),
 cornfield(15,'Два ряда на выбор',9,'SP',[
  'SSPPCCTT','SPPCCCT','SS.PP.TT','SS...TT'
 ],[g('clear',1)]),
 cornfield(16,'Цыплёнок за изгородью',12,'TZ',[
  'TTXZZZPP','TT.CZZP','..CCCCPP','...CC..'
 ],[g('breakCrate',1),g('rescue',1)],[[27,28]]),
 cornfield(17,'За дальним снопом',9,'ZT',[
  'ZZTTCCCC','ZZTT.CC','.ZZTT..C','..Z..SS'
 ],[g('collect',5,'corn')]),
 cornfield(18,'Под плотным навесом',13,'PS',[
  'PPSSTTCC','PSSCTTC','PPCCZZCC','.PPZZCC','...ZZ...'
 ],[g('collect',6,'corn'),g('collect',4,'pumpkin')]),
 cornfield(19,'Золотой урожай',13,'CT',[
  'CCXTTtZZ','CC.TTZZ','CCPPZZSS','..PP.SS'
 ],[g('collect',5,'corn'),g('breakCrate',1),g('breakIce',1)]),
 cornfield(20,'За высокой изгородью',14,'CP',[
  'CCXPPcTT','CC.PPTT','SSCCCCZZ','SS....Z','........'
 ],[g('collect',5,'corn'),g('breakCrate',1),g('rescue',1)],[[24,30]])
];
