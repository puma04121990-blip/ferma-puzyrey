import {orchardLevels} from './orchard.mjs';
import {oldfarmLevels} from './oldfarm.mjs';
import {snowLevels} from './snow.mjs';
import {cornfieldLevels} from './corn.mjs';
import {villageFinale} from './village.mjs';
export const colors=Object.freeze(['tomato','pumpkin','corn','zucchini','plum']);
export const titles=Object.freeze({tomato:'Томат',pumpkin:'Тыква',corn:'Кукуруза',zucchini:'Кабачок',plum:'Слива'});
const fruit=(id,type,ice=0)=>({id,type,ice,kind:'fruit',origin:'fruit.'+id});
export const tutorial={
 id:'lesson',title:'Обучение',shoots:99,seed:1,queue:['tomato','tomato'],
 tiles:[fruit(3,'tomato'),fruit(4,'tomato')],chicks:[],goals:[{key:'clear',count:1}]
};
export const first={
 id:'L01',title:'Первый урожай',shoots:6,seed:995,queue:['tomato','pumpkin'],
 tiles:[fruit(1,'tomato'),fruit(2,'tomato'),fruit(3,'tomato'),fruit(5,'pumpkin'),fruit(6,'pumpkin'),fruit(7,'pumpkin')],
 chicks:[],goals:[{key:'clear',count:1}]
};

const crate=id=>({id,kind:'crate'});
const goal=(key,count,type)=>({key,count,type});
const campaign=(num,title,shoots,queue,tiles,chicks,goals,practice={})=>({id:'L0'+num,title,shoots,queue,tiles,chicks,goals,practice,seed:995+num*108,num});
export const levels=[
 {...first,num:1},
 campaign(2,'Деревянная преграда',9,['tomato','pumpkin'],[
  fruit(0,'tomato'),fruit(1,'tomato'),crate(2),crate(5),fruit(6,'pumpkin'),fruit(7,'pumpkin'),
  fruit(8,'tomato'),fruit(14,'pumpkin')
 ],[],[goal('breakCrate',2)],{rainbow:1}),
 campaign(3,'Иней на грядках',11,['corn','plum'],[
  fruit(0,'tomato'),fruit(1,'tomato'),fruit(2,'tomato',2),fruit(5,'pumpkin',2),fruit(6,'pumpkin'),fruit(7,'pumpkin'),
  fruit(9,'corn'),fruit(10,'corn'),fruit(12,'plum'),fruit(13,'plum')
 ],[],[goal('breakIce',2)],{bomb:1}),
 campaign(4,'Спаси цыплёнка',12,['tomato','zucchini'],[
  fruit(1,'tomato'),fruit(2,'tomato'),fruit(5,'zucchini'),fruit(6,'zucchini'),
  fruit(9,'tomato'),fruit(13,'zucchini'),fruit(17,'corn'),fruit(21,'plum')
 ],[{id:'chick-1',anchors:[17,21]}],[goal('rescue',1)],{fire:1}),
 campaign(5,'Два дела на ферме',15,['tomato','corn'],[
  fruit(0,'tomato'),fruit(1,'tomato'),fruit(2,'tomato'),fruit(4,'corn'),fruit(5,'corn'),fruit(6,'pumpkin'),fruit(7,'pumpkin'),
  fruit(8,'tomato'),fruit(9,'tomato'),fruit(10,'tomato'),fruit(12,'corn'),fruit(14,'pumpkin'),
  fruit(11,'zucchini'),fruit(13,'plum'),
  fruit(16,'zucchini'),fruit(17,'zucchini'),fruit(18,'plum'),fruit(19,'plum'),
  fruit(20,'plum'),fruit(21,'corn'),fruit(22,'pumpkin'),fruit(23,'pumpkin'),
  fruit(24,'zucchini'),fruit(25,'zucchini'),fruit(26,'plum'),fruit(27,'plum'),
  fruit(28,'corn'),fruit(29,'corn'),fruit(30,'pumpkin')
 ],[{id:'chick-2',anchors:[20]}],[goal('collect',6,'tomato'),goal('rescue',1)]),
 ...villageFinale,
 ...cornfieldLevels,
 ...orchardLevels,
 ...oldfarmLevels,
 ...snowLevels
];
export const goalTitle={clear:'Очистить поле',breakCrate:'Разбить ящики',breakIce:'Снять лёд',rescue:'Спасти цыплят',collect:'Собрать плоды'};
export const goalInfo={clear:'Собери группы из трёх и обрушь плоды без опоры.',breakCrate:'Собери группу рядом с ящиком. Он расколется после одного попадания по соседству.',breakIce:'Два соседних совпадения: сначала появятся трещины, потом лёд уйдёт, а плод останется.',rescue:'Убери опорные плоды. В цыплёнка стрелять не нужно.',collect:'Считаются только нужные плоды, которые были на поле с начала. Сбитые без опоры тоже засчитываются.'};

const harvestNames={tomato:'томаты',pumpkin:'тыквы',corn:'кукурузу',zucchini:'кабачки',plum:'сливы'};
export const goalCaption=g=>g.key==='collect'&&harvestNames[g.type]?'Собрать '+harvestNames[g.type]:goalTitle[g.key];
