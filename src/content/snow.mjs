import {authoredLevel,g} from './author.mjs';
const snow=(num,title,shoots,queue,rows,goals,anchors)=>authoredLevel(num,title,shoots,queue,rows,goals,anchors,'snow');
export const snowLevels=[
 snow(41,'Стекло у ручья',12,'TC',['TTtCCcPP','TT.CC.P','PPSSCCPP','.PSS..P'],[g('breakIce',2)]),
 snow(42,'Сугроб на тропе',12,'ZS',['ZZzSSsTT','ZZ.SSTT','CCZZTTCC','.CCCTCC'],[g('rescue',2)],[[25,27],[21,30]]),
 snow(43,'Созрело подо льдом',15,'PC',['PPpCCcZZ','PP.CCZZ','SSPPZZSS','SSP.CCS'],[g('breakIce',2),g('collect',5,'pumpkin')]),
 snow(44,'Ящики у зимнего моста',13,'TZ',['TTXZZXPP','TT.ZZ.P','SSTTCCPP','SSSCC.P'],[g('breakCrate',2),g('collect',4,'tomato')]),
 snow(45,'Гнездо над ручьём',13,'CS',['CCXSSsTT','CC.SSTT','CCPPTTZZ','.CPPZZZ'],[g('rescue',1),g('breakIce',1)],[[26,30]]),
 snow(46,'По обе стороны заноса',15,'TP',['TTtPPpCC','TT.PPCC','SSZZSSCC','.ZZSSCC','......C.'],[g('breakIce',2),g('collect',5,'corn')]),
 snow(47,'До первого снега',8,'PT',['PPXTTtSS','PP.TTSS','CCPPZZSS','..PP.ZS'],[g('collect',5,'pumpkin'),g('breakIce',1)]),
 snow(48,'Три зимние задачи',17,'ZS',['ZZXSSsTT','ZZ.SSTT','PPZZCCTT','PP.CC.T','...CC...'],[g('breakCrate',1),g('breakIce',1),g('rescue',1)],[[27,36]]),
 snow(49,'Последний подъём',17,'CT',['CCXTTtPP','CC.TTPP','ZZCCPPSS','ZZ.CPSS','...CC.S.'],[g('breakCrate',1),g('breakIce',1),g('collect',5,'corn'),g('rescue',1)],[[28,38]]),
 snow(50,'Праздник в Морозной долине',19,'TP',['TTXPPpZZ','TT.PPZZ','CCTTtSSZ','.CCT.SS','...T.S..'],[g('breakCrate',1),g('breakIce',2),g('collect',4,'tomato'),g('rescue',2)],[[26,35],[30,37]])
];
