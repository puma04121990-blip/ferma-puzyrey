const crops=['tomato','pumpkin','corn','plum','zucchini'];
const chapters=['village','corn','orchard','old-farm','snow'].map(k=>'chapter:'+k);
export const collectionAwards=Object.freeze({
 'crops-2':{mode:'common',n:2,keys:crops,label:'Собрать 2 разные культуры',prize:'2 семени',seeds:2},
 'crops-5':{mode:'common',n:5,keys:crops,label:'Собрать все 5 культур',prize:'Огонь ×1',boost:'fire'},
 'chapters-2':{mode:'rare',n:2,keys:chapters,label:'Открыть 2 карточки глав',prize:'Бомба ×1',boost:'bomb'},
 'chapters-5':{mode:'rare',n:5,keys:chapters,label:'Открыть все 5 карточек глав',prize:'Радуга ×1',boost:'rainbow'}
});
export const collectionAwardCount=(p,award)=>award.keys.filter(k=>Object.hasOwn(p.collection,k)).length;
