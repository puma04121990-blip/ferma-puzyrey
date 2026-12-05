import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {makeVkBranding,captureVkScreenshot,finishVkMedia} from '../scripts/vk-media.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('build-v2');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname==='/'
   ?'/index.html':new URL(req.url,'http://localhost').pathname));
  if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  const bytes=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'}).end(bytes);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const page=await context.newPage(),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failed.push(r.url());});
 const url='http://127.0.0.1:'+server.address().port+'/';
 const leaveGameIfNeeded=async()=>{
  // The initial HTML advertises "game" until Phaser/FarmHub initialize.
  // Any settled non-game screen is already safe; only an active game needs
  // a rendered canvas before the helper can navigate back to home.
  await page.waitForFunction(()=>{
   const app=document.querySelector('#app'),canvas=document.querySelector('#game canvas');
   const r=canvas?.getBoundingClientRect();
   return !!app&&(app.dataset.activeScreen!=='game'||!!r&&r.width>100&&r.height>100);
  });
  if(await page.locator('#app').getAttribute('data-active-screen')==='game'){
   await page.locator('.bottom-nav [data-nav="home"]').click();
   await page.waitForFunction(()=>document.querySelector('#app')?.dataset.activeScreen==='home');
  }
 };
 await page.goto(url);
 await page.locator('.home-links img').first().waitFor();
 assert.equal(await page.locator('.home-links img').count(),6);
 await page.locator('.brand-logo').waitFor();
 await page.waitForFunction(()=>[...document.querySelectorAll('.brand-logo,.hero-characters')].every(e=>e.complete&&e.naturalWidth>0));
 assert.equal(await page.locator('.hero-characters').count(),1);
 const hero=await page.locator('.hero').boundingBox(),logo=await page.locator('.brand-logo').boundingBox(),characters=await page.locator('.hero-characters').boundingBox(),play=await page.locator('.hero button').boundingBox();
 assert.ok(hero&&logo&&characters&&play&&logo.y+logo.height<=characters.y+2&&characters.y+characters.height<=play.y+2,'home art overlaps play button');
 await page.screenshot({path:'browser-home.png',fullPage:true});
 const ctaAnimation=await page.locator('.hero button').evaluate(el=>getComputedStyle(el,'::after').animationName);
 assert.equal(ctaAnimation,'ui-cta-shine','home CTA should have a subtle visual affordance');
 for(const b of await page.locator('.home-links button').all()){const box=await b.boundingBox();assert.ok(box&&box.height>=44,'home touch target below 44px: '+await b.getAttribute('data-nav'));}
 await makeVkBranding(page);
 await page.locator('[data-nav="settings"]').click();
 for(const id of ['terms','privacy']){await page.locator('[data-screen="settings"] [data-nav="'+id+'"]').click();assert.equal(await page.locator('[data-screen="'+id+'"]').isVisible(),true);await page.locator('[data-screen="'+id+'"] [data-legal-back]').last().click();assert.equal(await page.locator('[data-screen="settings"]').isVisible(),true);}
 assert.equal(await page.locator('#ad-daily').isVisible(),false);
 const music=page.locator('#audio-music'),effects=page.locator('#audio-effects');
 await music.fill('0');await effects.fill('0');
 assert.equal(await music.inputValue(),'0');assert.equal(await effects.inputValue(),'0');
 await page.reload();await page.locator('[data-nav="settings"]').click();
 assert.equal(await music.inputValue(),'0');assert.equal(await effects.inputValue(),'0');
 await music.fill('22');await effects.fill('55');
 await page.locator('[data-screen="settings"] [data-nav="home"]').click();
 console.log('Audio settings persisted across reload.');
 await page.locator('.home-links [data-nav="map"]').click();
 assert.equal(await page.locator('#campaign .zone-card').count(),5,'five campaign regions');
 assert.equal(await page.locator('#campaign .level-node').count(),50,'fifty campaign levels');
 const mapRows=await page.locator('#campaign .zone-card').first().locator('.level-node').evaluateAll(nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().top))).size);
 assert.equal(mapRows,10,'each campaign zone must place its ten live level nodes on separate rows');
 await page.screenshot({path:'browser-map.png',fullPage:true});
 await page.locator('.bottom-nav [data-nav="home"]').click();
 await page.locator('[data-nav="help"]').click();
 assert.match(await page.locator('[data-screen="help"]').innerText(),/Сорняки/);
 await page.locator('[data-screen="help"] [data-nav="home"]').click();
 await page.locator('.hero button').click();
 await page.waitForFunction(()=>!document.querySelector('#swap').disabled);
 for(const color of ['red','green','yellow','orange','purple']){const url='/assets/bubble_'+color+'.webp';assert.ok(await page.evaluate(async path=>{const r=await fetch('.'+path);if(!r.ok)return false;const b=await createImageBitmap(await r.blob());const ok=b.width===256&&b.height===256;b.close();return ok;},url),'WebP '+color);}
 const canvas=page.locator('#game canvas');
 const unchangedCard=await page.locator('#farm-cards article').first().elementHandle();
 await page.locator('#swap').click();await page.locator('#swap').click();
 assert.ok(await unchangedCard.evaluate(el=>el.isConnected),'unchanged campaign recreated hidden farm cards');
 await canvas.waitFor();
 assert.match(await page.locator('#status').innerText(),/Три одинаковых/);
 assert.equal(await page.locator(':is(.bottom-nav,.home-links) [data-nav="shop"]:visible').isVisible(),false);
 assert.equal(await page.locator('.bottom-nav [data-nav="home"]').isVisible(),true);
 await page.screenshot({path:'browser-mobile.png',fullPage:true});
 // Known solution from the core playthrough test; nudge edge coordinates inside canvas.
 await canvas.scrollIntoViewIfNeeded();
 await page.waitForTimeout(300);
 // Equivalent ray directions to the known solution, but target inside the canvas.
 for(const [i,x] of [88,0,208].entries()){
  const b=await canvas.boundingBox();assert.ok(b&&b.width>100&&b.height>100);
  const targetX=160+(x-160)*380/420;
  await page.touchscreen.tap(b.x+b.width*targetX/320,b.y+b.height*40/460);
  await page.waitForFunction(n=>document.querySelector('#stats').textContent.includes('Выстрелы: '+n+' ·'),8-i);
  await page.waitForFunction(()=>!document.querySelector('#retry').disabled);
  console.log('Shot',i+1,await page.locator('#stats').innerText(),await page.locator('#status').innerText());
 }
 assert.match(await page.locator('#status').innerText(),/Уровень пройден/);
 assert.match(await page.locator('#wallet').textContent(),/Монеты 100 · Звёзды 3 · Семена 10/);
 assert.equal(await page.locator('#level-result').getAttribute('data-outcome'),'won');
 assert.match(await page.locator('.result-reward').innerText(),/100 монет · 10 семян/);
 assert.match(await page.locator('#game').getAttribute('data-last-effects'),/pop|fall/);
 await page.screenshot({path:'browser-win.png',fullPage:true});
 await page.reload();await page.locator('.hero button').click();await page.waitForFunction(()=>!document.querySelector('#swap').disabled);
 assert.match(await page.locator('#level').innerText(),/Уровень 2/);
 assert.match(await page.locator('#wallet').textContent(),/Монеты 100 · Звёзды 3 · Семена 10/);
 await leaveGameIfNeeded();
  assert.equal(await page.locator('#app').getAttribute('data-active-screen'),'home','reload should settle on home before opening farm');
  await page.locator(':is(.bottom-nav,.home-links) [data-nav="farm"]:visible').click();
 assert.equal(await page.locator('#farm-cards .building-card').count(),3);
 assert.ok(await page.locator('#farm-cards').evaluate(el=>el.classList.contains('farm-landscape')),'farm uses integrated landscape');
 assert.match(await page.locator('[data-building="garden"] .building-art').getAttribute('src'),/garden_1\.webp$/);
 await page.locator('#farm-cards article').first().getByRole('button',{name:'Улучшить'}).click();
 assert.match(await page.locator('[data-building="garden"] .building-art').getAttribute('src'),/garden_2\.webp$/);
 assert.equal(await page.locator('[data-building="garden"]').getAttribute('data-stage'),'2');
 await page.locator('[data-building="garden"] .building-art').evaluate(async img=>{await img.decode();if(img.naturalWidth!==320)throw Error('building image size');});
 await page.screenshot({path:'browser-farm.png',fullPage:true});
 assert.match(await page.locator('#farm-cards article').first().innerText(),/2\/3/);
 await leaveGameIfNeeded();
  assert.equal(await page.locator('#app').getAttribute('data-active-screen'),'farm','leaving game must preserve an already-open farm screen');
  await page.locator(':is(.bottom-nav,.home-links) [data-nav="crops"]:visible').click();
 await page.locator('#crop-card article').first().getByRole('button',{name:'Посадить',exact:true}).click();
 assert.match(await page.locator('#crop-card').innerText(),/0 из 2/);
 assert.equal(await page.locator('[data-crop="corn"]').getAttribute('data-growth'),'planted');
 await page.locator('.bottom-nav [data-nav="home"]').click();
 await page.locator('.hero button').click();
 // Continue the real gameplay loop after planting, then harvest and select the cosmetic.
 async function completeLevel(targets,initialShots){
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  for(const [i,x] of targets.entries()){
   const b=await canvas.boundingBox();assert.ok(b&&b.width>100&&b.height>100);
   const targetX=160+(x-160)*380/420;
   await page.touchscreen.tap(b.x+b.width*targetX/320,b.y+b.height*40/460);
   await page.waitForFunction(n=>document.querySelector('#stats').textContent.includes('Выстрелы: '+n+' ·'),initialShots-i-1);
   await page.waitForFunction(()=>!document.querySelector('#retry').disabled);
  }
  assert.match(await page.locator('#status').innerText(),/Уровень пройден/);
 }
 await completeLevel([160,0,208,40],10);
 await page.locator('#next').click();
 await completeLevel([0,216,184,32],10);
 await leaveGameIfNeeded();await page.locator(':is(.bottom-nav,.home-links) [data-nav="crops"]:visible').click();
 assert.match(await page.locator('#crop-card').innerText(),/2 из 2/);
 assert.match(await page.locator('#crop-card').evaluate(el=>getComputedStyle(el).backgroundImage),/harvest-garden\.svg/);
 assert.equal(await page.locator('[data-crop="corn"]').getAttribute('data-growth'),'ripe');
 await page.screenshot({path:'browser-harvest.png',fullPage:true});
 const growth=await page.locator('[data-crop="corn"] .crop-growth').boundingBox(),harvestButton=await page.getByRole('button',{name:'Собрать урожай',exact:true}).boundingBox();
 assert.ok(growth&&harvestButton&&growth.y+growth.height<=harvestButton.y+1,'growth overlaps harvest control');
 await page.getByRole('button',{name:'Собрать урожай',exact:true}).click();
 await page.getByRole('button',{name:'Открыть коллекцию',exact:true}).click();
 await page.locator('[data-skin="corn"]').getByRole('button',{name:'Выбрать',exact:true}).click();
 assert.match(await page.locator('[data-skin="corn"]').innerText(),/Используется/);
 await page.reload();
 await leaveGameIfNeeded();await page.locator(':is(.bottom-nav,.home-links) [data-nav="collection"]:visible').click();
 assert.match(await page.locator('[data-skin="corn"]').innerText(),/Используется/);
 assert.match(await page.locator('#wallet').textContent(),/Монеты 240 · Звёзды 9 · Семена 20/);
 assert.match(await page.locator('#skin-cards').evaluate(el=>getComputedStyle(el).backgroundImage),/collection-album\.svg/);
 await page.screenshot({path:'browser-collection.png',fullPage:true});
 await page.locator('.bottom-nav [data-nav="home"]').click();
 await page.locator('.hero button').click();
 assert.match(await page.locator('#level').innerText(),/Уровень 4/);
 await page.locator('#game canvas').waitFor();
 await page.screenshot({path:'browser-mobile.png',fullPage:true});
 console.log('Full farm loop passed: two wins, harvest, cosmetic selection, reload.');
 await leaveGameIfNeeded();await page.locator(':is(.bottom-nav,.home-links) [data-nav="shop"]:visible').click();
 assert.match(await page.locator('#shop-cards').evaluate(el=>getComputedStyle(el).backgroundImage),/shop-market\.svg/);
 await page.screenshot({path:'browser-shop.png',fullPage:true});
 await page.locator('[data-buy="shovel"]').click();
 assert.match(await page.locator('#wallet').textContent(),/Монеты 200/);
 assert.match(await page.locator('#shop-cards article').first().innerText(),/В наличии: 2/);
 await page.reload();await page.locator('.hero button').click();
 assert.match(await page.locator('#shovel').innerText(),/2/);
 await canvas.scrollIntoViewIfNeeded();
 await page.locator('#shovel').click();await canvas.scrollIntoViewIfNeeded();
 await page.waitForTimeout(300);
 const box=await canvas.boundingBox();assert.ok(box);
 await page.touchscreen.tap(box.x+box.width*20/320,box.y+box.height*20/460);
 await page.waitForFunction(()=>document.querySelector('#shovel').textContent.includes('· 1'));
 await page.locator('#retry').click();
 assert.match(await page.locator('#shovel').innerText(),/· 1/);
 await page.reload();await page.locator('.hero button').click();
 assert.match(await page.locator('#shovel').innerText(),/· 1/);
 console.log('Shop loop passed: buy, spend, retry, reload.');
 await leaveGameIfNeeded();await page.locator(':is(.bottom-nav,.home-links) [data-nav="shop"]:visible').click();
 await page.locator('[data-buy="tractor"]').click();
 assert.match(await page.locator('#wallet').textContent(),/Монеты 125/);
 await page.locator('.bottom-nav [data-nav="home"]').click();await page.locator('.hero button').click();
 assert.match(await page.locator('#tractor').innerText(),/· 1/);
 await page.locator('#tractor').click();await canvas.scrollIntoViewIfNeeded();await page.waitForTimeout(300);
 const tractorBox=await canvas.boundingBox();assert.ok(tractorBox);
 await page.touchscreen.tap(tractorBox.x+tractorBox.width*20/320,tractorBox.y+tractorBox.height*20/460);
 await page.waitForFunction(()=>document.querySelector('#tractor').textContent.includes('· 0'));
 await page.locator('#retry').click();
 assert.match(await page.locator('#tractor').innerText(),/· 0/);
 console.log('Tractor purchase, use and retry passed.');
 await page.locator('.bottom-nav [data-nav="home"]').click();
 await page.locator('[data-nav="rewards"]').click();
 const balance=async()=>Number((await page.locator('#wallet').textContent()).match(/Монеты (\d+)/)[1]);
 const before=await balance();
 await page.locator('#claim-daily').click();assert.equal(await balance(),before+30);
 assert.equal(await page.locator('#claim-daily').isDisabled(),true);
 await page.locator('[data-achievement="first_win"]').click();assert.equal(await balance(),before+80);
 assert.match(await page.locator('#achievement-cards').evaluate(el=>getComputedStyle(el).backgroundImage),/rewards-meadow\.svg/);
 await page.screenshot({path:'browser-rewards.png',fullPage:true});
 await page.reload();await page.locator('[data-nav="rewards"]').click();
 assert.equal(await balance(),before+80);
 assert.equal(await page.locator('#claim-daily').isDisabled(),true);
 assert.equal(await page.locator('[data-achievement="first_win"]').isDisabled(),true);
 await page.locator('.bottom-nav [data-nav="home"]').click();await page.locator('.hero button').click();
 console.log('Rewards passed: daily claim, achievement claim, duplicate prevention and reload.');
 for(const [width,height] of [[320,568],[360,640],[430,932],[844,390],[1280,720],[390,844]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(()=>{const host=document.querySelector('#game'),h=host.getBoundingClientRect(),c=document.querySelector('#game canvas').getBoundingClientRect();const expected=Math.min(host.clientWidth,host.clientHeight*320/460);return expected>0&&Math.abs(c.width-expected)<=5&&Math.abs(c.width/c.height-320/460)<.025&&c.left>=h.left-2&&c.right<=h.right+2&&c.top>=h.top-2&&c.bottom<=h.bottom+2;});
  const layout=await page.evaluate(()=>({w:innerWidth,scrollW:document.documentElement.scrollWidth,game:document.querySelector('#game').getBoundingClientRect().toJSON(),canvas:document.querySelector('#game canvas').getBoundingClientRect().toJSON(),controls:document.querySelector('.controls').getBoundingClientRect().toJSON(),buttons:[...document.querySelectorAll('.controls button,.bottom-nav button')].filter(e=>e.getClientRects().length).map(e=>({id:e.id||e.dataset.nav,...e.getBoundingClientRect().toJSON()}))}));
  assert.ok(layout.scrollW<=layout.w+1,'horizontal overflow '+width);
  assert.ok(layout.game.bottom<=layout.controls.top+1||layout.game.right<=layout.controls.left+1,'overlapping game and controls '+width);
  assert.ok(Math.abs(layout.canvas.width/layout.canvas.height-320/460)<.025,'canvas aspect '+width);
  assert.ok(layout.canvas.left>=layout.game.left-3&&layout.canvas.top>=layout.game.top-3&&layout.canvas.right<=layout.game.right+3&&layout.canvas.bottom<=layout.game.bottom+3,'canvas clipped '+width);
  assert.ok(layout.canvas.width>={320:235,360:280,430:400,844:210,1280:400,390:370}[width],'canvas too small '+width+' '+layout.canvas.width);
  for(const b of layout.buttons){assert.ok(b.width>=44-1&&b.height>=44-1,'small touch target '+b.id+' '+width+' '+b.width+'x'+b.height);}
  console.log('Viewport',width,height,'field',Math.round(layout.game.width),Math.round(layout.game.height),'actual canvas',Math.round(layout.canvas.width),Math.round(layout.canvas.height));
  await page.screenshot({path:'browser-game-'+width+'x'+height+'.png',fullPage:true});
  if(width===844){
   await page.locator('#retry').click();
   await canvas.scrollIntoViewIfNeeded();
   const shots=Number((await page.locator('#stats').innerText()).match(/Выстрелы: (\d+)/)[1]);
   const b=await canvas.boundingBox();assert.ok(b);
   await page.touchscreen.tap(b.x+b.width*.5,b.y+b.height*40/460);
   await page.waitForFunction(n=>document.querySelector('#stats').textContent.includes('Выстрелы: '+n+' ·'),shots-1);
   await page.waitForFunction(()=>!document.querySelector('#retry').disabled);
   await page.locator('#retry').click();
   console.log('Landscape touch shot passed.');
  }
 }
 // Verify the live renderer can switch all five backgrounds and render a frozen board.
 const zonePage=await context.newPage();
 zonePage.on('pageerror',e=>errors.push(String(e)));
 zonePage.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failed.push(r.url());});
 await zonePage.goto(url);
 await zonePage.evaluate(()=>{
   const key='bubblefarm_v2_campaign',save=JSON.parse(localStorage.getItem(key));
   for(let id=1;id<=49;id++)save.best[String(id)]={stars:3,score:300};
   localStorage.setItem(key,JSON.stringify(save));
 });
 await zonePage.reload();
 await zonePage.waitForFunction(()=>document.querySelector('#app')?.dataset.activeScreen==='home');
  await zonePage.locator('.home-links [data-nav="map"]').waitFor({state:'visible'});
  await zonePage.locator('.home-links [data-nav="map"]').click();
 assert.equal(await zonePage.locator('.zone-card').count(),5);
 assert.equal(await zonePage.locator('.zone-scenery').count(),5);
 assert.equal(await zonePage.locator('#campaign .level-node').count(),50);
 await zonePage.screenshot({path:'browser-map.png',fullPage:true});
 for(const [id,zone] of [[7,1],[11,2],[25,3],[31,4],[46,5]]){
   await zonePage.locator('#campaign button').nth(id-1).click();
   await zonePage.waitForFunction(z=>document.querySelector('#game').dataset.field==='field_zone_'+z,zone);
   await zonePage.locator('#game canvas').waitFor();
   if([7,25,46].includes(id)){
    const index={7:1,25:2,46:3}[id];
    await captureVkScreenshot(zonePage,'screenshot-portrait-'+index+'-600x1200.png',600,1200);
    await captureVkScreenshot(zonePage,'screenshot-landscape-'+index+'-1200x600.png',1200,600);
   }
   await zonePage.locator(':is(.bottom-nav,.home-links) [data-nav="map"]:visible').click();
 }
 await zonePage.close();
 console.log('All five zone backgrounds selected and frozen boards rendered.');
 // An older loaded tab must not overwrite progress changed elsewhere.
 const stale=await context.newPage();await stale.goto(url);await stale.locator('.hero button').waitFor();
 await stale.evaluate(()=>{const key='bubblefarm_v2_campaign',c=JSON.parse(localStorage.getItem(key));c.coins=777;c.revision++;localStorage.setItem(key,JSON.stringify(c));});
 await stale.locator('.hero button').click();await stale.locator('#retry').click();
 assert.equal(await stale.evaluate(()=>JSON.parse(localStorage.getItem('bubblefarm_v2_campaign')).coins),777);
 assert.match(await stale.locator('#save-state').innerText(),/Перезагрузите игру/);
 await stale.close();
 console.log('Stale local save protected.');
 // Only in CI: substitute an explicit fake SDK. This is not a real VK client.
 const vkContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const vkPage=await vkContext.newPage();
 vkPage.on('pageerror',e=>errors.push(String(e)));
 const mock=`window.vkBridge={isEmbedded:()=>true,async send(method,params){
  const u=Number(sessionStorage.getItem('mockUser')||42);
  if(method==='VKWebAppInit')return {result:true};
  if(method==='VKWebAppGetLaunchParams')return {vk_app_id:54692985,vk_user_id:u};
  if(method==='VKWebAppStorageGet')return {keys:[{key:params.keys[0],value:sessionStorage.getItem('mockCloud'+u)||''}]};
  if(method==='VKWebAppStorageSet'){if(params.key!=='bf_v2_campaign')throw Error('wrong cloud key');sessionStorage.setItem('mockCloud'+u,params.value);return {result:true};}
  if(method==='VKWebAppCheckNativeAds')return {result:sessionStorage.getItem('mockAd')!=='unavailable'};
  if(method==='VKWebAppShowNativeAds'){const mode=sessionStorage.getItem('mockAd');if(mode==='error')throw Error('mock show failed');return {result:mode==='success'};}
  throw Error('unexpected mock method '+method);
 }};`;
 await vkPage.route('**/vk-bridge.min.js',route=>route.fulfill({contentType:'application/javascript',body:mock}));
 await vkPage.goto(url+'?vk_app_id=54692985&vk_platform=mobile_android');
 await vkPage.locator('.hero button').waitFor();
 await vkPage.waitForFunction(()=>document.querySelector('#save-state').textContent==='Прогресс сохранён в VK');
 await vkPage.locator('[data-nav="rewards"]').click();
 await vkPage.locator('#claim-daily').click();
 await vkPage.waitForFunction(()=>{const c=JSON.parse(sessionStorage.getItem('mockCloud42')||'null');return c?.coins===30;});
 await vkPage.evaluate(()=>sessionStorage.setItem('mockAd','unavailable'));
 await vkPage.locator('#ad-daily').click();
 await vkPage.waitForFunction(()=>document.querySelector('[data-screen="rewards"] .ad-message').textContent.includes('недоступна'));
 assert.match(await vkPage.locator('#wallet').textContent(),/Монеты 30/);
 await vkPage.evaluate(()=>sessionStorage.setItem('mockAd','cancel'));
 await vkPage.locator('#ad-daily').click();
 await vkPage.waitForFunction(()=>document.querySelector('[data-screen="rewards"] .ad-message').textContent.includes('не завершён'));
 assert.match(await vkPage.locator('#wallet').textContent(),/Монеты 30/);
 await vkPage.evaluate(()=>sessionStorage.setItem('mockAd','success'));
 await vkPage.locator('#ad-daily').click();
 await vkPage.waitForFunction(()=>{const c=JSON.parse(sessionStorage.getItem('mockCloud42')||'null');return c?.coins===60;});
 assert.equal(await vkPage.locator('#ad-daily').isDisabled(),true);
 await vkPage.reload();await vkPage.locator('.hero button').waitFor();
 assert.match(await vkPage.locator('#wallet').textContent(),/Монеты 60/);
 await vkPage.locator('[data-nav="rewards"]').click();assert.equal(await vkPage.locator('#ad-daily').isDisabled(),true);
 console.log('Mock VK ads: unavailable, cancel, confirmed reward and reload passed.');
 await vkPage.locator('.bottom-nav [data-nav="home"]').click();await vkPage.locator('.hero button').click();
 const vkCanvas=vkPage.locator('#game canvas');await vkCanvas.scrollIntoViewIfNeeded();
 await vkPage.waitForFunction(()=>!document.querySelector('#swap').disabled);
 for(const [i,x] of [88,0,208].entries()){
  const b=await vkCanvas.boundingBox();assert.ok(b);
  const targetX=160+(x-160)*380/420;
  await vkPage.touchscreen.tap(b.x+b.width*targetX/320,b.y+b.height*40/460);
  await vkPage.waitForFunction(n=>document.querySelector('#stats').textContent.includes('Выстрелы: '+n+' ·'),8-i);
  await vkPage.waitForFunction(()=>!document.querySelector('#retry').disabled);
 }
 assert.match(await vkPage.locator('#wallet').textContent(),/Монеты 160/);
 await vkPage.locator('#ad-win').click();
 await vkPage.waitForFunction(()=>JSON.parse(sessionStorage.getItem('mockCloud42')||'null')?.coins===210);
 assert.equal(await vkPage.locator('#ad-win').isVisible(),false);
 await vkPage.locator('.bottom-nav [data-nav="home"]').click();
 console.log('Mock VK first-win ad reward passed.');
 await vkPage.waitForFunction(()=>document.querySelector('#save-state').textContent==='Прогресс сохранён в VK');
 await vkPage.evaluate(()=>sessionStorage.setItem('mockUser','43'));
 await vkPage.reload();await vkPage.locator('.hero button').waitFor();
 assert.match(await vkPage.locator('#wallet').textContent(),/Монеты 0/);
 await vkPage.waitForFunction(()=>document.querySelector('#save-state').textContent==='Прогресс сохранён в VK');
 await vkPage.evaluate(()=>{
  sessionStorage.setItem('mockUser','42');
  const key='bubblefarm_v2_campaign_vk_42',cache=JSON.parse(localStorage.getItem(key));
  const local=JSON.parse(cache.raw);local.coins=111;local.revision++;
  cache.raw=JSON.stringify(local);localStorage.setItem(key,JSON.stringify(cache));
  const remote=JSON.parse(sessionStorage.getItem('mockCloud42'));remote.coins=222;remote.revision++;
  sessionStorage.setItem('mockCloud42',JSON.stringify(remote));
 });
 await vkPage.reload();await vkPage.locator('.hero button').waitFor();
 assert.match(await vkPage.locator('#wallet').textContent(),/Монеты 111/);
 assert.match(await vkPage.locator('#save-state').innerText(),/Конфликт сохранений VK/);
 assert.equal(await vkPage.evaluate(()=>JSON.parse(sessionStorage.getItem('mockCloud42')).coins),222);
 assert.equal(await vkPage.evaluate(()=>localStorage.getItem('bubblefarm_v2_campaign')),null);
 await vkContext.close();
 console.log('Mock VK: cloud reload, profile isolation, divergent snapshot protection passed.');

 // Desktop responsive layouts: verify home, farm, map and gameplay use the monitor.
 const desktopContext=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const desktopPage=await desktopContext.newPage(),desktopErrors=[],desktopFailed=[];
 desktopPage.on('pageerror',e=>desktopErrors.push(String(e)));
 desktopPage.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))desktopFailed.push(r.url());});
 await desktopPage.goto(url);
 await desktopPage.locator('.brand-logo').waitFor();
 const homeLayout=await desktopPage.evaluate(()=>{
  const app=document.querySelector('#app'),home=document.querySelector('.home-panel'),links=document.querySelector('.home-links');
  return {appWidth:app.getBoundingClientRect().width,homeDisplay:getComputedStyle(home).display,homeColumns:getComputedStyle(home).gridTemplateColumns.trim().split(' ').filter(Boolean).length,menuColumns:getComputedStyle(links).gridTemplateColumns.trim().split(' ').filter(Boolean).length,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 assert.ok(homeLayout.appWidth>=1100&&homeLayout.appWidth<=homeLayout.viewport-40,'desktop home shell width '+homeLayout.appWidth);
 assert.equal(homeLayout.homeDisplay,'grid','desktop home should use a two-panel layout');
 assert.equal(homeLayout.homeColumns,2,'desktop home should have hero and menu columns');
 assert.equal(homeLayout.menuColumns,2,'desktop home menu should use two columns');
 assert.ok(homeLayout.scrollWidth<=homeLayout.viewport+1,'desktop home horizontal overflow');
 await desktopPage.screenshot({path:'browser-desktop-home.png',fullPage:true});
 await desktopPage.locator('.home-links [data-nav="farm"]').click();
 const farmLayout=await desktopPage.evaluate(()=>{
  const app=document.querySelector('#app'),grid=document.querySelector('#farm-cards');
  return {appWidth:app.getBoundingClientRect().width,columns:getComputedStyle(grid).gridTemplateColumns.trim().split(' ').filter(Boolean).length,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 assert.ok(farmLayout.appWidth>=1100,'desktop farm shell should be wide');
 assert.equal(farmLayout.columns,3,'desktop farm should show three building cards in one row');
 assert.ok(farmLayout.scrollWidth<=farmLayout.viewport+1,'desktop farm horizontal overflow');
 await desktopPage.screenshot({path:'browser-desktop-farm.png',fullPage:true});
  const farmBackground=await desktopPage.locator('#farm-cards').evaluate(el=>getComputedStyle(el).backgroundImage);
  assert.match(farmBackground,/farm-landscape-wide\.svg/,'desktop farm must use wide landscape art');
 await desktopPage.locator(':is(.bottom-nav,.home-links) [data-nav="map"]:visible').click();
 const mapColumns=await desktopPage.locator('#campaign').evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(' ').filter(Boolean).length);
 assert.equal(mapColumns,1,'desktop campaign should keep one connected vertical map');
  assert.equal(await desktopPage.locator('#campaign .zone-card').count(),5);
  assert.equal(await desktopPage.locator('#campaign .level-node').count(),50);
 await desktopPage.screenshot({path:'browser-desktop-map.png',fullPage:true});
 await desktopPage.setViewportSize({width:1920,height:1080});
 await desktopPage.waitForFunction(()=>document.querySelector('#app').getBoundingClientRect().width>=1200);
 const largeLayout=await desktopPage.evaluate(()=>({appWidth:document.querySelector('#app').getBoundingClientRect().width,viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
 assert.ok(largeLayout.appWidth>=1200&&largeLayout.appWidth<=1280,'large monitor shell width '+largeLayout.appWidth);
 assert.ok(largeLayout.scrollWidth<=largeLayout.viewport+1,'large monitor horizontal overflow');
 await desktopPage.locator('.bottom-nav [data-nav="home"]').click();
 await desktopPage.locator('.hero button').click();
 await desktopPage.waitForFunction(()=>{const c=document.querySelector('#game canvas');return c&&c.getBoundingClientRect().width>400;});
 const desktopGame=await desktopPage.evaluate(()=>{
  const app=document.querySelector('#app').getBoundingClientRect(),canvas=document.querySelector('#game canvas').getBoundingClientRect(),controls=document.querySelector('.controls').getBoundingClientRect();
  return {appWidth:app.width,canvasWidth:canvas.width,canvasRight:canvas.right,controlsLeft:controls.left,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 assert.ok(desktopGame.appWidth>=1000,'desktop gameplay shell should be wide');
 assert.ok(desktopGame.canvasWidth>=400,'desktop gameplay canvas should be readable');
 assert.ok(desktopGame.controlsLeft>=desktopGame.canvasRight-2,'desktop controls should sit beside, not over, the field');
 assert.ok(desktopGame.scrollWidth<=desktopGame.viewport+1,'desktop gameplay horizontal overflow');
 await desktopPage.screenshot({path:'browser-desktop-game.png',fullPage:true});
 assert.deepEqual(desktopErrors,[]);assert.deepEqual(desktopFailed,[]);
 await desktopContext.close();
 console.log('Desktop responsive layout passed: home, farm, map, 1440px and 1920px gameplay.');
 // Short iframe: simulate the usable content area below VK/browser chrome, not monitor resolution.
 const embedded=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5});
 const framePage=await embedded.newPage();
 await framePage.setContent('<iframe title="VK preview frame" style="border:0;width:1280px;height:540px" src="'+url+'"></iframe>');
 const frame=framePage.frameLocator('iframe');
 await frame.locator('.hero button').waitFor();
 assert.equal(await frame.locator('.home-links .game-tile').count(),6);
 assert.equal(await frame.locator('#wallet .currency').count(),3);
 await frame.locator('.hero button').click();
 await frame.locator('#game canvas').waitFor();
 await frame.locator('#game canvas').evaluate(el=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const shortFrame=await frame.locator('#app').evaluate(app=>{
  const c=app.querySelector('#game canvas').getBoundingClientRect(),h=app.querySelector('#game').getBoundingClientRect(),controls=app.querySelector('.controls').getBoundingClientRect();
  return {height:innerHeight,width:innerWidth,canvasBottom:c.bottom,hostBottom:h.bottom,controlsBottom:controls.bottom,canvasWidth:c.width,scrollWidth:document.documentElement.scrollWidth};
 });
 assert.ok(shortFrame.canvasBottom<=shortFrame.height+2&&shortFrame.hostBottom<=shortFrame.height+2,'short iframe cuts shooter '+JSON.stringify(shortFrame));
 assert.ok(shortFrame.controlsBottom<=shortFrame.height+2,'short iframe cuts controls '+JSON.stringify(shortFrame));
 assert.ok(shortFrame.scrollWidth<=shortFrame.width+1,'short iframe horizontal overflow');
 await framePage.screenshot({path:'browser-vk-short-iframe.png'});
 await embedded.close();
 console.log('UI2 short iframe passed',JSON.stringify(shortFrame));


 // UI2 source review captures: mobile portrait viewport uses the same aspect
 // ratio as the approved 941x1672 concepts; desktop map uses 16:9 like its
 // approved 1672x941 concept. These are screenshots only, not game changes.
 const referenceContext=await browser.newContext({viewport:{width:390,height:693},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const referencePage=await referenceContext.newPage(),referenceErrors=[],referenceFailed=[];
 referencePage.on('pageerror',e=>referenceErrors.push(String(e)));
 referencePage.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))referenceFailed.push(r.url());});
 await referencePage.goto(url);
 await referencePage.locator('.home-links img').first().waitFor();
 await referencePage.waitForFunction(()=>document.querySelector('#app')?.dataset.activeScreen==='home');
 await referencePage.screenshot({path:'reference-home-390x693.png',fullPage:false});
 for(const screen of ['map','farm','crops','collection','shop','rewards']){
  await referencePage.locator('.bottom-nav [data-nav="'+screen+'"]').click();
  await referencePage.waitForFunction(s=>document.querySelector('#app')?.dataset.activeScreen===s,screen);
  await referencePage.screenshot({path:'reference-'+screen+'-390x693.png',fullPage:false});
 }
 await referencePage.locator('.bottom-nav [data-nav="home"]').click();
 await referencePage.waitForFunction(()=>document.querySelector('#app')?.dataset.activeScreen==='home');
 await referencePage.locator('.hero button').click();
 await referencePage.locator('#game canvas').waitFor();
 await referencePage.locator('#game canvas').evaluate(el=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await referencePage.screenshot({path:'reference-game-390x693.png',fullPage:false});
 assert.deepEqual(referenceErrors,[]);assert.deepEqual(referenceFailed,[]);
 await referenceContext.close();
 const referenceDesktop=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});
 const referenceDesktopPage=await referenceDesktop.newPage(),referenceDesktopErrors=[];
 referenceDesktopPage.on('pageerror',e=>referenceDesktopErrors.push(String(e)));
 await referenceDesktopPage.goto(url);
 await referenceDesktopPage.locator('.home-links img').first().waitFor();
 await referenceDesktopPage.locator('.home-links [data-nav="map"]').click();
 await referenceDesktopPage.waitForFunction(()=>document.querySelector('#app')?.dataset.activeScreen==='map');
 await referenceDesktopPage.screenshot({path:'reference-map-landscape-1280x720.png',fullPage:false});
 assert.deepEqual(referenceDesktopErrors,[]);
 await referenceDesktop.close();
 console.log('Matched UI2 reference screenshots captured: portrait 390x693 and landscape map 1280x720.');


 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 await finishVkMedia();
 // Reduced-motion users should not receive decorative looping animations.
 const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const reducedPage=await reduced.newPage();await reducedPage.goto(url);
 await reducedPage.locator('.hero button').waitFor();
 const reducedAnimation=await reducedPage.locator('.hero button').evaluate(el=>getComputedStyle(el,'::after').display);
 assert.equal(reducedAnimation,'none','reduced motion preference respected');
 await reduced.close();
 console.log('Browser smoke passed: assets, touch playthrough, saved progression, viewport overlap checks.');
}finally{
 await browser?.close();
 await new Promise(r=>server.close(r));
}
