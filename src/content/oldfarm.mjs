import {authoredLevel,g} from './author.mjs';
const oldfarm=(num,title,shoots,queue,rows,goals,anchors)=>authoredLevel(num,title,shoots,queue,rows,goals,anchors,'old-farm');
export const oldfarmLevels=[
 oldfarm(31,'Ящики у ворот',11,'TP',['TTXPPXSS','TT.PP.S','ZTTCCPSS','.ZCCPP.'],[g('breakCrate',2)]),
 oldfarm(32,'Под старой телегой',12,'ZS',['ZZXTSSTT','ZZ.TSST','..ZTTTSC','..CC.SC'],[g('breakCrate',1),g('rescue',1)],[[26,30]]),
 oldfarm(33,'Двор с двумя входами',12,'PT',['PPXSSXTT','PP.SS.T','PPSCCCTT','...TTCC'],[g('breakCrate',2),g('collect',4,'corn')]),
 oldfarm(34,'Сбор у старой ограды',14,'PC',['PPXCCTTS','PP.CCXT','PPSCCZZT','.SS.ZZZ'],[g('breakCrate',2),g('collect',5,'pumpkin')]),
 oldfarm(35,'Карман за углом',11,'ZT',['ZZTTXCPP','ZZTTCCP','ZSS.CCPP','.SS.CCP','SS..CC..'],[g('breakCrate',1),g('collect',5,'corn')]),
 oldfarm(36,'Два гнезда под крышей',13,'PS',['PPCCXSSZ','PP.CSSZ','TT.PSSZZ','.TT..ZZ'],[g('rescue',2)],[[25,26],[22,30]]),
 oldfarm(37,'Разбитый переулок',13,'TP',['TTXSSXPP','TT.SS.P','TTS.CCPP','..SSCCP'],[g('clear',1)]),
 oldfarm(38,'Лёд за воротами',16,'ZC',['ZZzCCcXX','ZZ.CCPP','ZSSCTTPT','.SS.TTP'],[g('breakCrate',2),g('breakIce',2)]),
 oldfarm(39,'Двор под ремонт',16,'PT',['PPXTTtSS','PP.TTSS','ZZPPCCSS','.ZZP.CS','...P....'],[g('breakCrate',1),g('breakIce',1),g('collect',5,'pumpkin')]),
 oldfarm(40,'Старый двор оживает',17,'CT',['CCXZZzTT','CC.ZZTT','PPCCTTSS','PPC.CSS','...CCS..'],[g('breakCrate',1),g('breakIce',1),g('rescue',2),g('collect',4,'corn')],[[24,29],[35,37]])
];
