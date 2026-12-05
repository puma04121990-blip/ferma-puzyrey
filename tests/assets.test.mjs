import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {asset,assetUrl,ASSET_IDS,ART_OVERRIDES,FIELD_IDS,fieldAssetId} from '../src/assets/catalog.ts';
const manifest=JSON.parse(readFileSync(new URL('../public/assets/manifest.json',import.meta.url),'utf8'));
test('every logical asset has a real file and matching metadata; no invented production assets',()=>{
 assert.equal(new Set(manifest.assets.map(a=>a.file)).size,manifest.assets.length);
 for(const a of manifest.assets){assert.ok(existsSync(new URL('../public/assets/'+a.file,import.meta.url)));}
 for(const id of ASSET_IDS){
  const a=asset(id),entry=manifest.assets.find(x=>x.file===a.file);
  assert.ok(entry,'manifest '+id);assert.equal(entry.width,a.width);assert.equal(entry.height,a.height);
  assert.ok(existsSync(new URL('../public/assets/'+a.file,import.meta.url)),'file '+id);
  if(a.type==='webp'){const b=readFileSync(new URL('../public/assets/'+a.file,import.meta.url));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.length,entry.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),entry.sha256);}
  assert.equal(assetUrl(id),'./assets/'+a.file);
  assert.ok(a.type==='svg'||a.type==='png'||a.type==='webp');
 }
 for(const id of Object.keys(ART_OVERRIDES))assert.ok(ASSET_IDS.includes(id));
 assert.throws(()=>asset('missing'));
});

test('five main bubble IDs use original 256px WebP artwork',()=>{
 for(const color of ['red','green','yellow','orange','purple']){const a=asset('bubble_'+color);assert.equal(a.type,'webp');assert.equal(a.width,256);assert.equal(a.height,256);assert.equal(a.quality,'approved');}
});

test('all five alternative skin IDs use original 256px WebP artwork',()=>{
 for(const id of ['corn','strawberry','pumpkin','cucumber','plum']){const a=asset('skin_'+id);assert.equal(a.type,'webp');assert.equal(a.width,256);assert.equal(a.height,256);assert.equal(a.quality,'approved');}
});

test('cannon is assembled from two distinct transparent WebP textures',()=>{for(const id of ['cannon_base','cannon_barrel']){const a=asset(id);assert.equal(a.type,'webp');assert.equal(a.width,256);assert.equal(a.height,256);const b=readFileSync(new URL('../public/assets/'+a.file,import.meta.url));assert.equal(b.toString('ascii',12,16),'VP8X');assert.ok(b[20]&16,'alpha flag '+id);}});

test('all six boosters and four obstacle states use transparent WebP art',()=>{for(const id of ["obstacle_crate","obstacle_animal","obstacle_weed","obstacle_weed_damaged","booster_shovel","booster_bomb","booster_rainbow","booster_tractor","booster_beam","booster_harvest"]){const a=asset(id);assert.equal(a.type,'webp');assert.equal(a.width,256);assert.equal(a.height,256);const b=readFileSync(new URL('../public/assets/'+a.file,import.meta.url));assert.equal(b.toString('ascii',12,16),'VP8X');assert.ok(b[20]&16,'alpha '+id);}});

test('all five campaign zones select distinct actual backgrounds with the field aspect ratio',()=>{
 const seen=new Set();for(let z=1;z<=5;z++){const id=fieldAssetId(z),a=asset(id);assert.equal(id,FIELD_IDS[z-1]);assert.equal(a.type,'webp');assert.equal(a.width*460,a.height*320);assert.equal(a.quality,'approved');seen.add(a.file);}
 assert.equal(seen.size,5);assert.equal(fieldAssetId(undefined),FIELD_IDS[0]);assert.equal(fieldAssetId(6),FIELD_IDS[0]);assert.equal(fieldAssetId(NaN),FIELD_IDS[0]);
 assert.equal(asset('ice_overlay').type,'svg');
});

test('original home logo and character group use distinct transparent WebP art',()=>{for(const id of ['menu_logo','menu_characters']){const a=asset(id);assert.equal(a.type,'webp');assert.equal(a.quality,'approved');const b=readFileSync(new URL('../public/assets/'+a.file,import.meta.url));assert.equal(b.toString('ascii',12,16),'VP8X');assert.ok(b[20]&16,'alpha '+id);}});

test('all nine building stages use distinct transparent 320px WebP art',()=>{const seen=new Set();for(const kind of ['garden','barn','mill'])for(let i=1;i<=3;i++){const a=asset(kind+'_'+i);assert.equal(a.type,'webp');assert.equal(a.quality,'approved');assert.equal(a.width,320);assert.equal(a.height,320);const b=readFileSync(new URL('../public/assets/'+a.file,import.meta.url));assert.equal(b.toString('ascii',12,16),'VP8X');assert.ok(b[20]&16);seen.add(createHash('sha256').update(b).digest('hex'));}assert.equal(seen.size,9);});
