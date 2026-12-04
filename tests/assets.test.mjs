import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {asset,assetUrl,ASSET_IDS,ART_OVERRIDES} from '../src/assets/catalog.ts';
const manifest=JSON.parse(readFileSync(new URL('../public/assets/manifest.json',import.meta.url),'utf8'));
test('every logical asset has a real file and matching metadata; no invented production assets',()=>{
 assert.equal(ASSET_IDS.length,manifest.assets.length);
 for(const id of ASSET_IDS){
  const a=asset(id),entry=manifest.assets.find(x=>x.file===a.file);
  assert.ok(entry,'manifest '+id);assert.equal(entry.width,a.width);assert.equal(entry.height,a.height);
  assert.ok(existsSync(new URL('../public/assets/'+a.file,import.meta.url)),'file '+id);
  assert.equal(assetUrl(id),'./assets/'+a.file);
  assert.ok(a.type==='svg'||a.type==='png'||a.type==='webp');
 }
 for(const id of Object.keys(ART_OVERRIDES))assert.ok(ASSET_IDS.includes(id));
 assert.throws(()=>asset('missing'));
});
