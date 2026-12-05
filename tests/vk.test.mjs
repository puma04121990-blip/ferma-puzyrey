import {test} from 'node:test';
import assert from 'node:assert/strict';
import {VkPlatform,APP_ID,CLOUD_KEY,CLOUD_LIMIT,vkCandidate,deadline} from '../src/platforms/vk.ts';
import {chooseCloud,parseCache} from '../src/services/cloudDecision.ts';
import {fresh,begin,claim} from '../src/meta/campaign.ts';
const raw=c=>JSON.stringify(c);
const a=fresh(),b=begin(a),win=claim(b.campaign,b.attempt,1,3,200);
test('VK candidate requires expected app ID and embedded environment',()=>{
 const q='?vk_app_id='+APP_ID+'&vk_platform=mobile_android';
 assert.equal(vkCandidate(q,true),true);assert.equal(vkCandidate(q,false),false);assert.equal(vkCandidate('?vk_app_id=1&vk_platform=mobile_android',true),false);
});
test('bridge init, verified launch identity and isolated v2 storage key',async()=>{
 const calls=[];let value='';
 const bridge={isEmbedded:()=>true,async send(method,params){calls.push([method,params]);if(method==='VKWebAppInit')return {result:true};if(method==='VKWebAppGetLaunchParams')return {vk_app_id:APP_ID,vk_user_id:42};if(method==='VKWebAppStorageGet')return {keys:[{key:CLOUD_KEY,value}]};if(method==='VKWebAppStorageSet'){value=params.value;return {result:true};}throw Error(method);}};
 const vk=await VkPlatform.connect(bridge);assert.equal(vk.userId,42);assert.equal(await vk.read(),null);
 await vk.write(raw(win));assert.equal(await vk.read(),raw(win));
 assert.equal(calls.find(x=>x[0]==='VKWebAppStorageSet')[1].key,'bf_v2_campaign');
 await assert.rejects(vk.write('x'.repeat(CLOUD_LIMIT+1)));
});
test('init timeout and wrong app cannot activate cloud',async()=>{
 await assert.rejects(deadline(()=>new Promise(()=>{}),5));
 await assert.rejects(VkPlatform.connect({isEmbedded:()=>true,async send(m){return m==='VKWebAppInit'?{result:true}:{vk_app_id:1,vk_user_id:42};}}));
});
test('cloud accepts clean cache or acknowledged pending changes, blocks divergence',()=>{
 const base=raw(a),local=raw(win),other=raw({...win,coins:99});
 assert.equal(chooseCloud(null,local).campaign.coins,100);
 assert.equal(chooseCloud({raw:base,base},local).raw,local);
 assert.equal(chooseCloud({raw:local,base},base).blocked,false);
 assert.equal(chooseCloud({raw:local,base},other).blocked,true);
 assert.equal(chooseCloud({raw:local,base},other).raw,local);
 assert.equal(chooseCloud({raw:local,base},'invalid').blocked,true);
 assert.throws(()=>parseCache('{"raw":"broken","base":null}'));
});
test('full ordinary campaign fits conservative single-key cap',()=>{
 let c=fresh();for(let i=1;i<=50;i++){const a=begin(c);c=claim(a.campaign,a.attempt,i,3,100000);}
 assert.ok(new TextEncoder().encode(raw(c)).length<CLOUD_LIMIT);
});
