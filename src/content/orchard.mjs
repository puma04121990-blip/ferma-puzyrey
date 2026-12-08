import {authoredLevel,g} from './author.mjs';
const orchard=(num,title,shoots,queue,rows,goals,anchors)=>authoredLevel(num,title,shoots,queue,rows,goals,anchors,'orchard');
export const orchardLevels=[
 orchard(21,'Две корзины',11,'TP',['TTSSPPTT','TTSSPPT','.SSTTSS.'],[g('collect',4,'tomato'),g('collect',4,'plum')]),
 orchard(22,'Ветка над канавкой',11,'TC',['TT..CCPP','TT..CPP','SS..ZZCP','SS..ZZC','SS..ZZ..'],[g('collect',5,'plum')]),
 orchard(23,'Короткая тропа',10,'SP',['SSSPPZTT','SS.PZZT','TT.PPSTT','TT..PSS'],[g('collect',5,'tomato'),g('collect',3,'pumpkin')]),
 orchard(24,'По краям сада',12,'SZ',['SSXTPXZZ','SS.TPZZ','SPPCCZZC','..PC...'],[g('breakCrate',2),g('collect',5,'zucchini')]),
 orchard(25,'Запертая опора',12,'TP',['TTXPPZSS','TT.PZZS','CCTPPSSS','CC.PP..'],[g('breakCrate',1),g('rescue',1)],[[24,28]]),
 orchard(26,'Развилка у корзин',13,'PS',['PPTTSSZZ','PPSTSSZ','TTPPCSZZ','.TCCPZ.','...CP...'],[g('clear',1)]),
 orchard(27,'Два цыплёнка в саду',13,'TS',['TTCCPPSS','TTCCPSS','..TTCCSS','..T...S'],[g('rescue',2)],[[26],[21,30]]),
 orchard(28,'Иней в низине',15,'PT',['PPpTTtSS','PP.TTSS','ZZCCZZSS','ZZ.C.ZS'],[g('breakIce',2),g('collect',4,'plum')]),
 orchard(29,'У трёх корзин',16,'TP',['TTXPPcSS','TT.PPSS','ZZTTCCSS','.ZZT.CS','...T....'],[g('breakCrate',1),g('collect',5,'tomato'),g('collect',5,'plum')]),
 orchard(30,'Сундук садовода',17,'ST',['SSXTTtPP','SS.TT.P','CZSSCCPP','CC.CCPP','...CCP..'],[g('breakCrate',1),g('breakIce',1),g('rescue',2)],[[24,28],[36,37]])
];
