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
