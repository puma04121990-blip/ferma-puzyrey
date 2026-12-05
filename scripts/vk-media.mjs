import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const OUT=resolve('vk-media');
export async function makeVkBranding(page){
 await mkdir(OUT,{recursive:true});
 // Compose only existing game art. This is promotional art, not a gameplay screenshot.
 for(const spec of [{name:'icon-576.png',w:576,h:576,icon:true},{name:'icon-278.png',w:278,h:278,icon:true},{name:'icon-150.png',w:150,h:150,icon:true},{name:'favicon-32.png',w:32,h:32,icon:true},{name:'snippet-1120x630.jpg',w:1120,h:630,icon:false}]){
  const encoded=await page.evaluate(async({w,h,icon})=>{
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d',{alpha:false});
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   const image=async name=>{const img=new Image();img.src='./assets/'+name+'.webp';await img.decode();return img;};
   const [bg,red,green,yellow,logo,characters]=await Promise.all(['field_zone_1','bubble_red','bubble_green','bubble_yellow','menu_logo','menu_characters'].map(image));
   function cover(img,x,y,width,height){const f=Math.max(width/img.width,height/img.height),iw=img.width*f,ih=img.height*f;c.drawImage(img,x+(width-iw)/2,y+(height-ih)*.60,iw,ih);}
   function contain(img,x,y,width,height){const f=Math.min(width/img.width,height/img.height);const iw=img.width*f,ih=img.height*f;c.drawImage(img,x+(width-iw)/2,y+(height-ih)/2,iw,ih);}
   cover(bg,0,0,w,h);
   const shade=c.createLinearGradient(0,0,0,h);shade.addColorStop(0,'rgba(255,235,173,.14)');shade.addColorStop(1,'rgba(35,81,35,.25)');c.fillStyle=shade;c.fillRect(0,0,w,h);
   if(icon){
    c.save();c.shadowColor='rgba(33,55,20,.50)';c.shadowBlur=w*.028;c.shadowOffsetY=w*.025;
    contain(green,w*.09,h*.35,w*.52,h*.52);contain(yellow,w*.39,h*.35,w*.52,h*.52);
    contain(red,w*.17,h*.045,w*.66,h*.66);c.restore();
   }else{
    c.save();c.shadowColor='rgba(47,45,17,.4)';c.shadowBlur=14;c.shadowOffsetY=8;
    contain(logo,36,32,545,345);contain(characters,555,52,525,540);c.restore();
    contain(green,65,373,153,153);contain(yellow,205,405,155,155);contain(red,338,365,172,172);
   }
   return canvas.toDataURL(icon?'image/png':'image/jpeg',.92).split(',')[1];
  },spec);
  const bytes=Buffer.from(encoded,'base64');
  if(spec.name.endsWith('.png')){assert.equal(bytes.readUInt32BE(16),spec.w);assert.equal(bytes.readUInt32BE(20),spec.h);}
  if(spec.w===32)assert.ok(bytes.length<50*1024,'favicon exceeds 50 KiB');
  await writeFile(resolve(OUT,spec.name),bytes);
 }
}
export async function captureVkScreenshot(page,name,width,height){
 await page.setViewportSize({width,height});
 await page.waitForFunction(()=>{
  const host=document.querySelector('#game'),c=host?.querySelector('canvas');if(!host||!c)return false;
  const r=c.getBoundingClientRect(),h=host.getBoundingClientRect(),expected=Math.min(host.clientWidth,host.clientHeight*320/460);
  return expected>0&&Math.abs(r.width-expected)<=5&&r.left>=h.left-2&&r.right<=h.right+2&&r.top>=h.top-2&&r.bottom<=h.bottom+2;
 });
 const layout=await page.evaluate(()=>{
  const host=document.querySelector('#game'),canvas=host.querySelector('canvas'),h=host.getBoundingClientRect(),c=canvas.getBoundingClientRect();
  const app=document.querySelector('#app').getBoundingClientRect(),controls=document.querySelector('.controls').getBoundingClientRect();
  return {fill:c.width*c.height/(host.clientWidth*host.clientHeight),canvasHeight:c.height,canvasWidth:c.width,controlsBottom:controls.bottom,appWidth:app.width,hostBottom:h.bottom,viewportHeight:innerHeight};
 });
 assert.ok(layout.fill>.92,'excessive letterbox: '+JSON.stringify(layout));
 assert.ok(layout.hostBottom<=height+2&&layout.controlsBottom<=height+2,'screen clipped: '+JSON.stringify(layout));
 assert.ok(width>height?layout.canvasHeight/height>.84:layout.canvasWidth/width>.94,'undersized promotion screenshot '+JSON.stringify(layout));
 console.log('VK screenshot layout',name,JSON.stringify(layout));
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.waitForFunction(()=>[...document.querySelectorAll('.controls img')].every(i=>i.complete&&i.naturalWidth>0));
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const bytes=await page.screenshot({path:resolve(OUT,name),fullPage:false,animations:'disabled',scale:'css'});
 assert.equal(bytes.readUInt32BE(16),width);assert.equal(bytes.readUInt32BE(20),height);
}
export async function finishVkMedia(){
 const manifest=[];
 for(const name of (await readdir(OUT)).sort()){
  if(!/\.(png|jpg)$/.test(name))continue;
  const bytes=await readFile(resolve(OUT,name));manifest.push({file:name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 assert.equal(manifest.length,11,'incomplete VK media package');
 await writeFile(resolve(OUT,'manifest.json'),JSON.stringify({kind:'pre-release media',source:'current build and approved game art',screenshots:'real Chromium game render; unlocked test fixture, no mock overlays',files:manifest},null,2)+'\n');
 console.log('VK media package:',JSON.stringify(manifest));
}
