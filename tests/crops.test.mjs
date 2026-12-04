import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,decode,begin,claim,plant,harvest,selectSkin} from '../src/meta/campaign.ts';
import {CROP_CATALOG,CROPS,skinTexture} from '../src/meta/farm.ts';
const win=(c,id)=>{const a=begin(c);return claim(a.campaign,a.attempt,id,3,200);};
test('legacy corn save migrates with selected skin and building states',()=>{
 const c=fresh(),old={...c,farm:{buildings:{garden:2,barn:1,mill:1},crop:null,cornOwned:true,cornSelected:true}};
 const n=decode(JSON.stringify(old));assert.deepEqual(n.farm.owned,['corn']);assert.equal(n.farm.selected.yellow,'corn');assert.equal(n.farm.buildings.garden,2);
});
test('all crops use configured cost, distinct wins and preserve previous selections',()=>{
 let c=fresh();for(let i=1;i<=10;i++)c=win(c,i);
 c={...c,seeds:200};
 for(const id of CROPS){const spec=CROP_CATALOG[id],before=c.seeds;c=plant(c,id);assert.equal(c.seeds,before-spec.cost);assert.equal(plant(c,'corn'),c);
 for(let i=1;i<=spec.wins;i++)c=win(c,i);
 c=harvest(c);assert.ok(c.farm.owned.includes(id));c=selectSkin(c,spec.type,id);assert.equal(skinTexture(c.farm,spec.type),'skin_'+id);
 }
 assert.equal(c.farm.owned.length,5);assert.equal(Object.keys(c.farm.selected).length,5);assert.deepEqual(decode(JSON.stringify(c)),c);
});
test('locked crops, insufficient seeds and mismatched color selections rejected',()=>{
 const c=win(fresh(),1);assert.equal(plant(c,'plum'),c);assert.equal(plant({...c,seeds:0},'corn').farm.crop,null);
 const h=harvest(win(win(plant(c),1),2));assert.equal(selectSkin(h,'red','corn'),h);
});
test('active legacy corn crop migrates without losing growth',()=>{
 const c=fresh(),n=decode(JSON.stringify({...c,farm:{buildings:c.farm.buildings,crop:{id:'corn',wins:[1]},cornOwned:false,cornSelected:false}}));
 assert.deepEqual(n.farm.crop,{id:'corn',wins:[1]});
});
test('invalid saved selected or crop data rejected',()=>{
 const c=fresh();for(const f of [{...c.farm,owned:['corn'],selected:{red:'corn'}},{...c.farm,owned:['corn','corn']},{...c.farm,crop:{id:'plum',wins:[1,1]}}])assert.equal(decode(JSON.stringify({...c,farm:f})),null);
});
