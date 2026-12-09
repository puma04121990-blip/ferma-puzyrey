/** CSS-pixel size of the visible web content, not the physical screen. */
export function viewportBox({visual,innerWidth,innerHeight,clientWidth,clientHeight}){
 const positive=n=>Number.isFinite(n)&&n>0;
 // Do not reflow the game when the player deliberately zooms in.
 const normalScale=visual&&(!Number.isFinite(visual.scale)||Math.abs(visual.scale-1)<.025);
 const pick=(visible,inner,client)=>Math.max(1,Math.floor(
  normalScale&&positive(visible)?visible:positive(inner)?inner:positive(client)?client:1));
 return {width:pick(visual?.width,innerWidth,clientWidth),height:pick(visual?.height,innerHeight,clientHeight)};
}
export function attachViewport(win,root){
 let frame=0,last='';
 function apply(){
  frame=0;
  const {width,height}=viewportBox({visual:win.visualViewport,innerWidth:win.innerWidth,innerHeight:win.innerHeight,
   clientWidth:root.clientWidth,clientHeight:root.clientHeight});
  const touch=win.matchMedia('(pointer:coarse)').matches||win.navigator.maxTouchPoints>0;
  const portrait=width<=height&&(touch||width<=640);
  // Some Android browsers request desktop width while the actual device is
  // a narrow phone. Normalize only the UI scale, never trust screen height.
  const deviceShort=Math.min(win.screen?.width,win.screen?.height), cssShort=Math.min(width,height);
  const zoom=touch&&deviceShort>=260&&deviceShort<=640&&cssShort>deviceShort*1.35&&
   win.CSS?.supports('zoom','1.5')?Math.min(3,cssShort/deviceShort):1;
  const key=width+':'+height+':'+zoom+':'+portrait+':'+touch;
  if(key===last)return;
  last=key;
  root.style.setProperty('--farm-visible-w',width+'px');
  root.style.setProperty('--farm-visible-h',height+'px');
  root.style.setProperty('--farm-layout-w',width/zoom+'px');
  root.style.setProperty('--farm-layout-h',height/zoom+'px');
  root.style.setProperty('--farm-vh',height/zoom/100+'px');
  root.style.setProperty('--farm-vw',width/zoom/100+'px');
  root.style.setProperty('--farm-zoom',String(zoom));
  root.dataset.farmTouch=String(touch);
  root.dataset.farmCompact=String(height/zoom<=560);
  root.dataset.farmFrame=portrait?'portrait':height/zoom<=520&&width>height?'short-wide':'desktop';
 }
 const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(apply);};
 apply();
 for(const event of ['resize','orientationchange','pageshow'])win.addEventListener(event,schedule,{passive:true});
 win.visualViewport?.addEventListener('resize',schedule,{passive:true});
 win.document.addEventListener('visibilitychange',()=>{if(!win.document.hidden)schedule();});
}
