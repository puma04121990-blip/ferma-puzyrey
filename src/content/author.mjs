const fruitTypes={T:'tomato',P:'pumpkin',C:'corn',Z:'zucchini',S:'plum'};
export function authoredLevel(num,title,shoots,queue,rows,goals,anchors=[],area="farm"){
 if(rows.length>10||rows.some((row,r)=>row.length>8-r%2))throw new Error('Rows exceed the hex grid for L'+num);
 const tiles=rows.flatMap((row,r)=>Array.from(row,(ch,c)=>{
  const id=r*8+c;if(ch==='.')return null;
  if(ch==='X')return {id,kind:'crate'};
  const type=fruitTypes[ch.toUpperCase()];
  if(!type)throw new Error('Invalid authored cell '+ch);
  return {id,type,ice:ch===ch.toLowerCase()?2:0,kind:'fruit',origin:'fruit.'+id};
 }).filter(Boolean));
 return {id:'L'+String(num).padStart(2,'0'),num,title,shoots,queue:[...queue].map(ch=>fruitTypes[ch]),
  tiles,chicks:anchors.map((cells,i)=>({id:area+'-'+num+'-chick-'+i,anchors:cells})),goals,seed:995+num*108};
}
export const g=(key,count,type)=>({key,count,type});
