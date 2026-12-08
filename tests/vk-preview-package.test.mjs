import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const repo = fileURLToPath(new URL('../',import.meta.url));
const root = resolve(process.env.VK_PREVIEW_DIR || repo);
const read = path => readFileSync(join(root,path),'utf8');

function assertLocal(parent, path) {
  const full = resolve(root,dirname(parent),path);
  const local = relative(root,full);
  assert.match(local,/^(?:index\.html$|(?:src|assets)\/)/,`${parent}: not in preview: ${path}`);
  assert.ok(lstatSync(full).isFile(),`${parent}: not a regular file: ${path}`);
}

function filesIn(path) {
  return readdirSync(join(root,path),{withFileTypes:true}).flatMap(entry => {
    const name=join(path,entry.name);
    if (entry.isDirectory()) return filesIn(name);
    assert.ok(entry.isFile(),`Non-regular entry in preview: ${name}`);
    return [name];
  });
}

test('VK preview includes local dependencies and the complete tracked art and vendor files', t => {
  const paths = ['index.html',...filesIn('src'),...filesIn('assets')];
  const html = read('index.html');
  for (const [,path] of html.matchAll(/\b(?:src|href)=["'](\.[^"']+)["']/g)) assertLocal('index.html',path);
  for (const file of paths.filter(path => path.endsWith('.mjs'))) {
    for (const [,path] of read(file).matchAll(/^\s*(?:import|export)\s+[^\n]*?\sfrom\s+['"]([^'"]+)['"]/gm)) {
      assert.ok(path.startsWith('.'),`${file}: unexpected external module: ${path}`);
      assertLocal(file,path);
    }
  }
  for (const [,path] of read('src/style.css').matchAll(/url\(\s*['"]?(\.{1,2}\/[^"'\s)]+)['"]?\s*\)/g)) assertLocal('src/style.css',path);

  const expected = new Map([
    ['assets/ui/result/star-gold.svg','ae2906a683c3e60f04ff7b5cc272737163245c28ca3dd4b16e767e493867b41c'],
    ['assets/ui/result/star-muted.svg','8340aa8b2f79d91865055684988707cef8fe192ccda4175a54c6834ec6014cfc'],
    ['assets/backgrounds/chapter-orchard.webp','d7fb662593cdef861df53f6a8b5dd4bffd2409d42a12c0c5cca10d512fa3c337'],
    ['assets/backgrounds/chapter-greenhouse.webp','1d34804ed698fb6b2a203ffba7dcb5e8ad749dbeecbe0eef7a751c36da04cfc9'],
    ['assets/backgrounds/chapter-berry.webp','fcadfd3651e6fa41516fa0676a2868206281dc08795ea54d78836993612de9c8'],
    ['assets/backgrounds/chapter-pond.webp','ba9b355e230755adaefc7eaef22c232868809146f9909e94c4128068084e6311'],
    ['assets/backgrounds/chapter-mill.webp','3e604d6258ffbbb139cdc5629fdf692bac3df59a7a3d3580c1fe3590f7dab25b'],
    ['assets/backgrounds/chapter-festival.webp','07b2fe86d4625de62643e3827382a742c20d93c4881dfe58324011a309592f09'],
    ['assets/characters/chick.webp','de4debcaa8ae3e03d4db88951d9176fcf74b1c3d861b1136385907116518cad6'],
    ['assets/ui/logo-farm.webp','5cc3adc14fe6f654f0906ff7454731b27a15e50f2e3156deefdcf2f14a27b57b'],
    ['src/vendor/VK-BRIDGE-LICENSE','15752ef20d62ef8f9b56deb04f8afbcb05d63823215ef2a2325da0890c940ab9'],
    ['src/vendor/vk-bridge.min.js','bd08f0a2f88b6b9d10935da31723fc4a9678c6a92ecd5acf15966263ab8ab8df'],
  ]);
  for (const name of ['ASSET_PACKAGE_MANIFEST','HUD_ASSET_PACKAGE_MANIFEST']) {
    const {assets} = JSON.parse(readFileSync(join(repo,'docs',name+'.json'),'utf8'));
    for (const {path,sha256} of assets) expected.set(path,sha256);
  }
  const previews = read('src/backdrop-previews.css');
  assert.ok(Buffer.byteLength(previews) < 28000, 'Inline previews exceed cold-start budget');
  assert.deepEqual([...previews.matchAll(/--(\w+)-art-preview:\s*url\("data:image\/webp;base64,([A-Za-z0-9+/=]+)"\)/g)].map(([,kind,encoded]) => {
    const data = Buffer.from(encoded,'base64');
    assert.equal(data.subarray(8,12).toString(),'WEBP',kind);
    return kind;
  }).sort(), ['berry','festival','greenhouse','map','mill','orchard','pond']);
  if (root !== resolve(repo)) {
    const source = 'assets/backgrounds/gameplay-orchard.png';
    const generated = 'assets/backgrounds/gameplay-orchard.webp';
    assert.ok(!paths.includes(source), 'Do not ship both copies of the orchard');
    assert.ok(read('src/style.css').includes('../'+generated),'The staged CSS must use the WebP');
    expected.delete(source);
    expected.set(generated,null);
    let backdropBytes = 0;
    for (const [path] of expected) {
      if (!path.startsWith('assets/backgrounds/')) continue;
      const data = readFileSync(join(root,path));
      assert.equal(data.subarray(0,4).toString(),'RIFF',path);
      assert.equal(data.subarray(8,12).toString(),'WEBP',path);
      assert.ok(data.length <= 180000 && data.length < lstatSync(join(repo,path === generated ? source : path)).size,path);
      backdropBytes += data.length;
      expected.set(path,null); // Source hashes are checked by npm run check before conversion.
    }
    assert.ok(backdropBytes + Buffer.byteLength(previews) < 950000,'Combined backdrop budget exceeded');
    t.diagnostic(`Seven optimized backgrounds and inline previews: ${backdropBytes + Buffer.byteLength(previews)} bytes`);
  }
  const bytes = paths.reduce((sum,path) => sum+lstatSync(join(root,path)).size,0);
  for (const [path,sha256] of expected) {
    assert.ok(paths.includes(path),`Missing preview dependency: ${path}`);
    if (sha256) assert.equal(createHash('sha256').update(readFileSync(join(root,path))).digest('hex'),sha256,path);
  }
  const unmanaged = paths.filter(path => /^(?:assets|src\/vendor)\//.test(path) && !expected.has(path));
  assert.deepEqual(unmanaged,[], 'Record new art or vendor assets in the preview inventory');
  t.diagnostic(`${paths.length} preview files; ${expected.size} tracked artwork/vendor files; ${bytes} bytes before ZIP`);
});
