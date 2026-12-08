const fruitTypes={T:'tomato',P:'pumpkin',C:'corn',Z:'zucchini',S:'plum'};
function village(num,title,shoots,queue,rows,goals,anchors=[]){
 const tiles=rows.flatMap((row,r)=>Array.from(row,(ch,c)=>{
  const id=r*8+c;if(ch==='.')return null;
  if(ch==='X')return {id,kind:'crate'};
  const type=fruitTypes[ch.toUpperCase()];
  if(!type)throw new Error('Invalid authored cell '+ch);
  return {id,type,ice:ch===ch.toLowerCase()?2:0,kind:'fruit',origin:'fruit.'+id};
 }).filter(Boolean));
 return {id:'L'+String(num).padStart(2,'0'),num,title,shoots,queue:[...queue].map(ch=>fruitTypes[ch]),
  tiles,chicks:anchors.map((cells,i)=>({id:'village-'+num+'-chick-'+i,anchors:cells})),goals,seed:995+num*108};
}
const g=(key,count,type)=>({key,count,type});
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
