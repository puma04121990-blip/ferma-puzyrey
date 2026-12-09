"""Browser acceptance for the 50-level campaign and local farm economy."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from datetime import datetime,timezone,timedelta
import json,math,os,re
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
ROUTES=json.loads((ROOT/'tests/routes.json').read_text())
OUT=os.getenv('BABYL_CAPTURES')
class W(SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(W,directory=str(ROOT))) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
 def loc(p,key):return p.locator('[data-do="'+key+'"]').last
 def click(p,key):loc(p,key).click()
 def touchpoint(p,a):
  c=p.locator('canvas'); r=c.bounding_box(); w=r['width'];h=r['height']
  k=min(w/320,h/432);x=r['x']+(w-k*320)/2;y=r['y']+(h-k*432)/2
  f=min(112,140/max(.01,abs(math.tan(a))))
  return round(x+k*(160+f*math.tan(a))),round(y+k*(395-f))
 def wait_shot(p):
  p.wait_for_function("document.querySelector('.swap:not([disabled])') || document.querySelector('#dialog:not([hidden])')")
 def shot(p,a=0):
  p.touchscreen.tap(*touchpoint(p,a));wait_shot(p)
 def cap(p,name):
  if OUT:
   folder=Path(OUT);folder.mkdir(parents=True,exist_ok=True)
   p.evaluate('Promise.all(Array.from(document.images, i => i.decode().catch(() => null)))')
   p.screenshot(path=str(folder/(name+'.png')),animations='disabled')
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BABYL_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage'])
  errs=[]
  def setup(w,h,touch):
   c=b.new_context(viewport={'width':w,'height':h},has_touch=touch)
   p=c.new_page();p.set_default_timeout(3700);p.on('pageerror',lambda e:errs.append(str(e)))
   p.on('response',lambda r:errs.append(f'{r.status} {r.url}') if r.status>=400 else None)
   p.goto(url);return c,p
  # Exact two-crop report plus four cultivated beds, on mobile and Windows-sized layouts.
  for w,h in [(320,472),(390,844),(640,360),(1280,720)]:
   c,p=setup(w,h,True)
   t0=datetime(2026,1,1,tzinfo=timezone.utc)
   p.clock.set_fixed_time(t0)
   p.evaluate("""async n => {
     const {fresh,KEY}=await import('/src/model/profile.mjs');
     const make=(type,minutes,reward)=>({id:type,type,reward,plantedAt:n,readyAt:n+minutes*60000});
     const profile={...fresh(),tier:2,plant:make('pumpkin',20,80),
      extraPlots:{corn:make('corn',35,100),orchard:make('plum',60,165),warm:make('zucchini',95,210),yard:null}};
     localStorage.setItem(KEY,JSON.stringify(profile));
    }""",int(t0.timestamp()*1000))
   p.reload();click(p,'map');click(p,'harvest')
   harvest=p.locator('.harvest-list')
   cards=harvest.locator('.harvest-slot')
   expect(cards).to_have_count(4)
   expect(harvest.locator('[data-harvest-time]')).to_have_text(['20:00','35:00','1:00:00','1:35:00'])
   assert cards.evaluate_all("""list=>list.every(e=>{
    const r=e.getBoundingClientRect(), b=e.closest('.hub-body').getBoundingClientRect();
    return r.left>=b.left && r.right<=b.right && r.top>=b.top && r.bottom<=b.bottom+1;
   })"""),(w,h)
   loc(p,'plot:corn').focus()
   p.clock.set_fixed_time(t0+timedelta(minutes=3,seconds=17))
   expect(harvest.locator('[data-harvest-time]')).to_have_text(['16:43','31:43','56:43','1:31:43'])
   expect(loc(p,'plot:corn')).to_be_focused()
   click(p,'plot:corn')
   expect(p.get_by_role('dialog')).to_contain_text('Кукуруза')
   expect(p.locator('.sheet .plot-preview')).to_be_visible()
   p.clock.set_fixed_time(t0+timedelta(minutes=20))
   expect(cards.first).to_have_attribute('data-harvest-state','ripe')
   expect(p.get_by_role('dialog')).to_contain_text('Кукуруза')
   expect(p.locator('.sheet [data-clock]')).to_have_text('15:00')
   click(p,'close');expect(loc(p,'plot:corn')).to_be_focused()
   expect(cards.nth(1).locator('[data-harvest-phase]')).to_have_text('Растёт')
   expect(cards.nth(1).locator('[data-harvest-progress]')).to_have_attribute('value','57')
   cap(p,'harvest-overview-'+str(w))
   click(p,'harvest-one');expect(p.get_by_role('dialog')).to_contain_text('+80')
   click(p,'close');expect(p.get_by_label('Монеты: 80')).to_be_visible()
   expect(cards.last).to_contain_text('Пустая грядка')
   click(p,'plot');expect(p.get_by_role('dialog')).to_contain_text('Посадить: Томат')
   c.close()
  print('Harvest cards: crop, live clock, and readiness without switching; optional close-up and independent collection at four sizes.')

  c,p=setup(390,768,True)
  fruit_art=p.evaluate('''async () => {
    const {readFruit}=await import('/src/view/board.mjs');
    return await Promise.all(['tomato','pumpkin','corn','zucchini','plum'].map(async name=>{
      const img=new Image();img.src=readFruit(name);await img.decode();
      const n=img.naturalWidth;
      if(n!==160 || img.naturalHeight!==n)return [name,'wrong sprite size',n,img.naturalHeight];
      const c=document.createElement('canvas');c.width=c.height=n;
      const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
      const data=g.getImageData(0,0,n,n).data;
      let top=n,left=n,right=-1,bottom=-1,solid=0,soft=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
       const a=data[4*(y*n+x)+3];if(!a)continue;
       if(x<4||y<4||x>=n-4||y>=n-4)return [name,'nontransparent border',x,y];
       if(a>127){solid++;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;top=Math.min(top,y);left=Math.min(left,x);right=Math.max(right,x);bottom=Math.max(bottom,y);}
       else soft++;
      }
      const longest=Math.max(right-left+1,bottom-top+1);
      const minFill=.36;
      if(longest<136||longest>150||solid<n*n*minFill||soft===0||soft>solid*.18)return [name,'inconsistent opaque silhouette',longest,solid,soft];
      if(name==='zucchini'){
       const xx=sxx/solid-(sx/solid)**2,yy=syy/solid-(sy/solid)**2,xy=sxy/solid-sx*sy/(solid*solid);
       const gap=Math.hypot(xx-yy,2*xy),ratio=(xx+yy+gap)/(xx+yy-gap);
       if(ratio>1.55)return [name,'watermelon must have a round silhouette',ratio];
      }
      return null;
    }));
   }''')
  assert not any(fruit_art),fruit_art
  print('Fruit art: five matching 160px sprites, transparent edges and opaque antialiased silhouettes.')
  t=datetime(2026,1,1,0,tzinfo=timezone.utc);p.clock.set_fixed_time(t)
  p.evaluate("Promise.all(Array.from(document.images,i=>i.decode().catch(()=>{})))")
  p.locator('.backdrop.menu').wait_for();cap(p,'01-menu')
  expect(loc(p,'daily')).to_have_class(re.compile('daily-available'))
  click(p,'wallet:seeds');expect(p.get_by_role('dialog')).to_contain_text('Как получить семена');click(p,'close')
  click(p,'map');p.locator('.backdrop.world').wait_for();cap(p,'02-map')
  click(p,'level:4');expect(p.get_by_role('dialog')).to_contain_text('закрыт');click(p,'close')
  click(p,'level:0');cap(p,'03-preview')
  expect(p.get_by_role('dialog')).to_contain_text('Очистить поле')
  expect(p.get_by_label('Первая победа: +80 монет, +2 семян')).to_be_visible()
  loc(p,'pick:bomb').focus();p.keyboard.press('Enter')
  expect(p.get_by_role('status').filter(has_text='Заряд можно взять в магазине')).to_be_visible()
  expect(loc(p,'pick:bomb')).to_have_attribute('aria-pressed','false')
  expect(loc(p,'pick:bomb')).to_be_focused()
  click(p,'go');click(p,'learn')
  p.locator('.backdrop.battle').wait_for();cap(p,'04-tutorial')
  shot(p);expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел');click(p,'first')
  for i in range(1,6):
   assert p.locator('.game-head .goal').is_visible()
   if i==5:cap(p,'05-level-5')
   if i in (2,3,4):
    click(p,'goal');cap(p,'05-level-'+str(i))
    mode={2:'rainbow',3:'bomb',4:'fire'}[i]
    click(p,'arm:'+mode);expect(loc(p,'arm:'+mode)).to_have_attribute('aria-pressed','true')
    click(p,'arm:'+mode);expect(loc(p,'arm:'+mode)).to_have_attribute('aria-pressed','false')
   for a,exchange,_ in ROUTES['L0'+str(i)]:
    if exchange:click(p,'swap')
    shot(p,a)
   expect(p.get_by_role('dialog')).to_contain_text('Уровень пройден')
   if i==1:expect(p.get_by_label('Первая победа: +80 монет, +2 семян')).to_be_visible()
   if i==5:expect(loc(p,'advance')).to_be_visible();cap(p,'06-victory');click(p,'map')
   else:
    click(p,'advance')
    if i==1:
     pick=loc(p,'pick:rainbow')
     pick.focus();p.keyboard.press('Enter')
     expect(pick).to_have_attribute('aria-pressed','true')
     expect(pick).to_be_focused()
     expect(p.get_by_role('status').filter(has_text='Выбрано: Радуга')).to_be_visible()
     p.keyboard.press('Enter')
     expect(pick).to_have_attribute('aria-pressed','false')
     expect(pick).to_be_focused()
    if i==4:
     expect(p.locator('.preview-target')).to_have_count(2)
     expect(p.locator('.preview-target').first).to_contain_text('0/6')
     expect(p.locator('.preview-target').last).to_contain_text('0/1')
     expect(p.locator('.mini-chick')).to_be_visible()
     expect(p.locator('.mini-chick')).to_have_attribute('href',re.compile('chick.webp'))
     assert p.locator('.mini-tie').first.get_attribute('d').count('Q')==1
     assert p.locator('.mini-chick').evaluate("""async e=>{const i=new Image();i.src=e.getAttribute('href');await i.decode();return i.naturalWidth===160;}""")
     assert p.locator('.mini-board').evaluate('''svg => {
       const b=svg.viewBox.baseVal;
       return [...svg.querySelectorAll('image')].every(i => {
         const {x,y,width,height}=i.getBBox();
         return Math.abs(width-height)<0.1 && x>=0 && y>=0 && x+width<=b.width && y+height<=b.height;
       });
     }''')
     cap(p,'03-preview-level-5')
    click(p,'go')
  click(p,'farm');expect(p.get_by_label('Монеты: 400')).to_be_visible();expect(p.get_by_label('Семена: 10')).to_be_visible()
  p.locator('.backdrop.farmyard').wait_for();cap(p,'07-farm')
  click(p,'plot');click(p,'upgrade');cap(p,'08-upgrade');click(p,'upgrade-confirm')
  expect(p.get_by_label('Монеты: 150')).to_be_visible()
  click(p,'shop');cap(p,'09-shop');click(p,'buy:bomb');cap(p,'10-buy')
  p.locator('#dialog').click(position={'x':2,'y':2});expect(p.get_by_role('dialog')).to_have_count(0)
  expect(p.get_by_label('Монеты: 150')).to_be_visible()
  expect(loc(p,'buy:bomb')).to_be_focused()
  click(p,'buy:bomb');p.go_back()
  expect(p.get_by_role('dialog')).to_have_count(0)
  expect(p.locator('#farm')).to_have_attribute('data-scene','shop')
  expect(p.get_by_label('Монеты: 150')).to_be_visible()
  click(p,'buy:bomb');click(p,'buy-confirm:bomb')
  expect(p.get_by_label('Монеты: 10')).to_be_visible();expect(p.get_by_label('Семена: 7')).to_be_visible()
  click(p,'farm');click(p,'plot');click(p,'plant:pumpkin');click(p,'plant-confirm:pumpkin')
  expect(p.locator('.farm-pin')).to_have_attribute('data-growth','sprout');expect(p.get_by_label('Семена: 5')).to_be_visible()
  p.clock.set_fixed_time(t+timedelta(minutes=20,seconds=1));p.reload();click(p,'map');click(p,'harvest')
  expect(p.locator('.harvest-ripe-caption')).to_have_text('Готово · +80 монет');cap(p,'11-harvest');click(p,'harvest-one')
  expect(p.get_by_role('dialog')).to_contain_text('+80');click(p,'collection')
  expect(p.locator('.hub-body')).to_contain_text('Открыто 1/7');cap(p,'12-collection')
  expect(p.get_by_label('Монеты: 90')).to_be_visible()
  click(p,'menu');click(p,'daily');cap(p,'13-daily');click(p,'claim')
  expect(p.get_by_role('dialog')).to_contain_text('уже получено');click(p,'close');expect(p.get_by_label('Монеты: 140')).to_be_visible()
  click(p,'map');click(p,'level:0');click(p,'go')
  for a,exchange,_ in ROUTES['L01']:
   if exchange:click(p,'swap')
   shot(p,a)
  expect(p.get_by_role('dialog')).to_contain_text('Повтор не даёт')
  click(p,'map')
  for level,mode,angle in [(1,'rainbow',-.22),(2,'bomb',0),(3,'fire',-.08)]:
   click(p,'level:'+str(level));click(p,'go')
   before=int(loc(p,'arm:'+mode).locator('span').inner_text())
   click(p,'arm:'+mode);shot(p,angle)
   expect(loc(p,'arm:'+mode).locator('span')).to_have_text(str(before-1))
   cap(p,'effect-'+mode)
   if p.get_by_role('dialog').is_visible():
    click(p,'map')
   else:
    click(p,'exit');click(p,'discard')
  click(p,'level:0');click(p,'go')
  for _ in range(6):
   shot(p,-1.25)
   if p.get_by_role('dialog').is_visible():break
  expect(p.get_by_role('dialog')).to_contain_text('Попробуй ещё!')
  cap(p,'14-defeat');click(p,'loss-help')
  expect(p.get_by_role('dialog')).to_contain_text('Как играть')
  click(p,'close');expect(p.get_by_role('dialog')).to_contain_text('Попробуй ещё!')
  click(p,'restart')
  expect(p.locator('#moves')).to_have_text('6')
  click(p,'arm:bomb');shot(p,-.2)
  expect(loc(p,'arm:bomb').locator('span')).to_have_text('0')
  p.reload();click(p,'continue')
  expect(loc(p,'arm:bomb').locator('span')).to_have_text('0');expect(p.locator('#moves')).to_have_text('5')
  c.close();print('Touch: 1–5 without boosts, victory/defeat and retry; 3 applied boosts, durable charge, upgrade, purchase, plant, timed harvest, collection and daily.')
  for w,h in [(320,472),(390,844),(640,360),(1280,720)]:
   c,p=setup(w,h,False)
   click(p,'map');click(p,'level:0')
   action=loc(p,'go').bounding_box();sheet=p.get_by_role('dialog').bounding_box()
   assert action['y']+action['height']<=sheet['y']+sheet['height']+1,(w,h,'preview action clipped')
   click(p,'close');click(p,'menu')
   click(p,'help');cap(p,f'help-{w}x{h}');click(p,'practice');p.locator('canvas').focus();p.keyboard.press(' ')
   click(p,'pause');expect(p.get_by_role('dialog')).to_contain_text('Пауза')
   p.wait_for_timeout(600);expect(p.get_by_role('dialog')).to_contain_text('Пауза');cap(p,f'pause-{w}x{h}')
   p.keyboard.press('Escape');expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
   click(p,'practice-end');click(p,'close');click(p,'map');click(p,'level:0');click(p,'go');click(p,'skip')
   for k in ['exit','pause','swap','arm:bomb']:
    box=loc(p,k).bounding_box()
    assert box and (k!='arm:bomb' or box['width']>=43.5) and box['x']>=-1 and box['y']>=-1 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,k
   c.close();print(f'{w}x{h}: keyboard and mid-flight pause, controls inside viewport.')
  # Compact UI: the map pin cannot be hidden behind tabs, the hint must
  # never cover the loaded cannon, and help actions must not need scrolling.
  for w,h in [(320,472),(640,360)]:
   c,p=setup(w,h,True)
   def clear_target(k):
    assert loc(p,k).evaluate('''e => {
     const r=e.getBoundingClientRect();
     const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
     return e.contains(hit) && r.top>=0 && r.bottom<=innerHeight+1;
    }'''),(w,h,k,'target clipped or covered')
   click(p,'help')
   for page in range(6):
    clear_target('close');clear_target('practice')
    if page<5:click(p,'help-next')
   click(p,'close');click(p,'map')
   for district in range(5):
    click(p,'district:'+str(district))
    for index in range(district*10,district*10+10):clear_target('level:'+str(index))
    assert p.locator('.map-node').last.evaluate('''e => {
      const tabs=document.querySelector('.tabs').getBoundingClientRect();
      const rr=[...e.parentElement.querySelectorAll('button')].map(b=>b.getBoundingClientRect());
      return rr.every((r,i)=>r.width>=43.5 && r.height>=43.5 && r.bottom+3<=tabs.top && rr.slice(i+1).every(q=>
       Math.hypot((q.left+q.right-r.left-r.right)/2,(q.top+q.bottom-r.top-r.bottom)/2)>=(r.width+q.width)/2-1));
    }'''),(w,h,district,'map controls overlap tabs')
   click(p,'district:0');click(p,'level:0');click(p,'go');click(p,'learn')
   field=p.locator('.field').bounding_box();hint=p.locator('.battle-hint').bounding_box()
   assert hint['y']>=field['y']+field['height'],(w,h,'hint overlaps canvas')
   if w>h:assert p.locator('.backdrop').evaluate("e => getComputedStyle(e).backgroundSize === 'cover'")
   c.close()
  print('Compact visual contract: 5 districts, 6 help pages and a hint outside the battle canvas.')
  c,p=setup(390,768,False)
  click(p,'map');click(p,'level:0')
  p.go_back()
  expect(p.locator('#farm')).to_have_attribute('data-scene','map')
  expect(p.get_by_role('dialog')).to_have_count(0)
  expect(loc(p,'level:0')).to_be_focused()
  p.go_back();expect(p.locator('#farm')).to_have_attribute('data-scene','menu')
  click(p,'map');click(p,'level:0');click(p,'go');click(p,'skip')
  click(p,'exit');click(p,'discard');click(p,'menu')
  saved=p.evaluate("localStorage.getItem('babyl-atlas-2026-v2')")
  assert json.loads(saved)['lesson']=='skip'
  click(p,'help')
  for i in range(5):click(p,'help-next')
  expect(p.get_by_role('dialog')).to_contain_text('6 из 6')
  click(p,'help-prev');expect(p.get_by_role('dialog')).to_contain_text('Спаси цыплёнка')
  click(p,'practice');p.go_back()
  expect(p.get_by_role('dialog')).to_contain_text('Пауза')
  p.go_back()
  expect(p.get_by_role('dialog')).to_contain_text('Выйти на карту?')
  click(p,'resume')
  expect(p.locator('#farm')).to_have_attribute('data-scene','game')
  expect(p.locator('#moves')).to_have_text('∞')
  p.evaluate("() => {Storage.prototype.setItem = function(){throw new Error('test denial')}}")
  p.locator('canvas').focus();p.keyboard.press('Space')
  expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
  click(p,'practice-end');expect(p.get_by_role('dialog')).to_contain_text('Спаси цыплёнка')
  assert p.evaluate("localStorage.getItem('babyl-atlas-2026-v2')")==saved
  c.close();print('Back closes level preview, restores focus, then returns to menu. Help practice never rewrites the saved skip.')
  c,p=setup(390,768,False)
  click(p,'map');click(p,'level:0');click(p,'go');click(p,'learn')
  p.evaluate("() => {Storage.prototype.setItem = function(){throw new Error('test denial')}}")
  p.locator('canvas').focus();p.keyboard.press('Space')
  expect(p.get_by_role('dialog')).to_contain_text('Не удалось сохранить')
  expect(loc(p,'retry-save')).to_be_visible()
  expect(loc(p,'first')).to_have_count(0)
  c.close();print('Denied write on first-entry tutorial preserves uncommitted completion.')
  c,p=setup(390,768,False)
  p.evaluate("""async () => {
    const {store}=await import('/src/model/profile.mjs');
    store(localStorage,'fixture-farm-win',{type:'win',level:'L01',stars:2},0);
   }""")
  p.reload();p.clock.set_fixed_time(t)
  click(p,'map');click(p,'farm');click(p,'plot');click(p,'plant:tomato');click(p,'plant-confirm:tomato')
  pin=p.locator('.farm-pin')
  expect(pin).to_have_attribute('data-growth','sprout');cap(p,'farm-01-sprout')
  expect(p.locator('.field-card')).to_contain_text('Растёт · Томат')
  p.clock.set_fixed_time(t+timedelta(minutes=3));expect(pin).to_have_attribute('data-growth','leaves');cap(p,'farm-02-leaves')
  p.clock.set_fixed_time(t+timedelta(minutes=5,seconds=36))
  expect(pin).to_have_attribute('data-growth','ripening');cap(p,'farm-03-ripening')
  p.reload();click(p,'map');click(p,'farm');expect(pin).to_have_attribute('data-growth','ripening')
  p.clock.set_fixed_time(t+timedelta(minutes=8)-timedelta(milliseconds=1))
  expect(p.locator('.field-card')).to_contain_text('Растёт · Томат')
  p.clock.set_fixed_time(t+timedelta(minutes=8))
  expect(pin).to_have_attribute('data-growth','ripe');cap(p,'farm-04-ripe')
  expect(p.locator('.field-card')).to_contain_text('Готово · Томат')
  click(p,'plot');click(p,'harvest-one')
  expect(p.get_by_role('dialog')).to_contain_text('+35')
  click(p,'close');expect(p.get_by_label('Монеты: 115')).to_be_visible()
  expect(pin).to_have_attribute('data-growth','empty');cap(p,'farm-00-empty')
  p.reload();click(p,'map');click(p,'farm');click(p,'plot')
  expect(p.get_by_role('dialog')).to_contain_text('Пустая грядка')
  expect(loc(p,'harvest-one')).to_have_count(0)
  expect(p.get_by_label('Монеты: 115')).to_be_visible()
  c.close();print('An open farm updates both plot labels at the tomato deadline; +35 exactly once.')
  # Validate the coordinate lock against the painted soil, not merely the timer text.
  for w,h in ((320,472),(390,844),(412,765),(640,360)):
   c,p=setup(w,h,True)
   p.clock.set_fixed_time(t)
   p.evaluate("""async() => {
    const {KEY,fresh,change}=await import('/src/model/profile.mjs');
    let p=fresh();for(let i=1;i<=10;i++)p=change(p,'garden:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
    p.extraPlots={corn:null};localStorage.setItem(KEY,JSON.stringify(p));
   }""")
   p.reload();click(p,'map');click(p,'farm')
   plot=p.locator('.farm-pin button');plot.click();click(p,'plant:tomato');click(p,'plant-confirm:tomato')
   def garden_anchored():
    return p.evaluate("""async () => {
     const wall=document.querySelector('.backdrop');
     const b=wall.getBoundingClientRect(),scale=Math.max(b.width/658,b.height/1170);
     const originX=b.x+(b.width-658*scale)*.5;
     const originY=b.y+(b.height-1170*scale)*(parseFloat(getComputedStyle(wall).backgroundPositionY)||0)/100;
     const roots=[...document.querySelectorAll('.farm-pin .plant-root')];
     return Promise.all(roots.map(async e=>{
      const r=e.getBoundingClientRect(),img=e.querySelector('img');
      await img.decode();
      return Math.abs(((r.x+r.width*.5-originX)/(658*scale))-.49)/.135+
        Math.abs(((r.bottom-originY)/(1170*scale))-.472)/.035;
     }));
    }""")
   expect(plot.locator('img')).to_have_count(3)
   roots=garden_anchored()
   assert len(roots)==3 and max(roots)<.95,(w,h,roots)
   expect(plot.locator('img').first).to_have_attribute('src',re.compile('grow-tomato-sprout'))
   plot.click();expect(p.locator('.plot-preview .plant-root img')).to_have_count(3)
   expect(p.locator('.plot-preview .plant-root img').first).to_have_attribute('src',re.compile('grow-tomato-sprout'))
   assert p.locator('.plot-preview-bed').evaluate('img => img.decode().then(() => img.naturalWidth === 420)')
   cap(p,'garden-'+str(w)+'-sprout-detail')
   p.clock.set_fixed_time(t+timedelta(minutes=5,seconds=36))
   expect(p.locator('.plot-preview .plant-root img').first).to_have_attribute('src',re.compile('grow-tomato-ripening'))
   p.clock.set_fixed_time(t+timedelta(minutes=8))
   expect(p.locator('.plot-preview .plant-root img').first).to_have_attribute('src',re.compile('grow-tomato-ripe'))
   expect(loc(p,'harvest-one')).to_be_visible()
   cap(p,'garden-'+str(w)+'-ripe-detail')
   click(p,'close');assert max(garden_anchored())<.95
   cap(p,'garden-'+str(w)+'-ripe-farm')
   c.close()
  print('All three plants rooted in painted soil at four viewports; close-up uses same art and updates live.')

  c,p=setup(390,768,True)
  p.evaluate("""async () => {
    const {change,fresh,KEY}=await import('/src/model/profile.mjs');
    let p=fresh();for(let i=1;i<=5;i++)p=change(p,'fixture:'+i,{type:'win',level:'L0'+i,stars:2});
    p.lesson='done';p.collection.tomato=1000;p.collection.pumpkin=1001;
    localStorage.setItem(KEY,JSON.stringify(p));
   }""")
  p.reload();click(p,'map');click(p,'level:5')
  for i in range(6,11):
   click(p,'go')
   if i==10:expect(loc(p,'goal')).to_have_attribute('aria-label',re.compile('Собрать кукурузу'))
   for a,exchange,_ in ROUTES['L'+str(i).zfill(2)]:
    if exchange:click(p,'swap')
    shot(p,a)
   if i<10:click(p,'advance')

  expect(p.get_by_role('dialog')).to_contain_text('Глава пройдена!')
  expect(p.get_by_label('Первая победа: +80 монет, +2 семян')).to_be_visible()
  expect(p.get_by_label('Сундук главы: +100 монет, +3 семян')).to_be_visible()
  expect(p.locator('.chapter-chest')).to_be_visible()
  expect(p.get_by_role('dialog')).to_contain_text('Открыт район: Кукурузные поля')
  cap(p,'fixture-chapter-victory')
  p.reload();click(p,'map');expect(loc(p,'level:10')).to_be_visible()
  assert 'locked' not in loc(p,'level:10').get_attribute('class')
  click(p,'collection');click(p,'collection:rare')
  expect(p.locator('.hub-body')).to_contain_text('Открыто 3/7')
  expect(p.locator('.hub-body')).to_contain_text('Найдено')
  click(p,'chapter-card:corn')
  expect(p.get_by_role('dialog')).to_contain_text('Закрыто · пройди уровень 20.')
  expect(p.locator('.chapter-card-art')).to_have_count(0)
  click(p,'close');expect(loc(p,'chapter-card:corn')).to_be_focused()
  click(p,'chapter-card:village')
  expect(p.get_by_role('dialog')).to_contain_text('Редкая карточка · первое прохождение уровня 10')
  expect(p.get_by_role('dialog')).to_contain_text('Получена')
  expect(p.locator('.chapter-card-art')).to_be_visible()
  assert p.locator('.chapter-card-art').evaluate('img => img.decode().then(() => img.naturalWidth > 0)')
  cap(p,'rare-chapter-card');click(p,'close')
  expect(p.get_by_label('Монеты: 900')).to_be_visible();expect(p.get_by_label('Семена: 23')).to_be_visible()
  click(p,'map');click(p,'district:0');click(p,'level:9');click(p,'go')
  for a,exchange,_ in ROUTES['L10']:
   if exchange:click(p,'swap')
   shot(p,a)
  expect(p.get_by_role('dialog')).to_contain_text('Повтор не даёт')
  print('Real L06–L10 → separate awards → reload → L11 gate → earned rare card → no repeat payout.')
  click(p,'map');p.locator('.backdrop.world-corn').wait_for()
  cap(p,'corn-01-map');click(p,'level:10')
  for i in range(11,21):
   click(p,'go')
   if i==11:
    p.locator('.backdrop.battle-corn').wait_for()
    cap(p,'corn-02-battle')
   for a,exchange,_ in ROUTES['L'+str(i)]:
    if exchange:click(p,'swap')
    shot(p,a)
   if i<20:click(p,'advance')
  expect(p.get_by_role('dialog')).to_contain_text('Глава пройдена!')
  expect(p.get_by_label('Первая победа: +85 монет, +2 семян')).to_be_visible()
  expect(p.get_by_label('Сундук главы: +110 монет, +3 семян')).to_be_visible()
  expect(p.get_by_role('dialog')).to_contain_text('Кукурузные поля');cap(p,'corn-03-victory')
  click(p,'map');expect(loc(p,'level:20')).to_be_visible()
  assert 'locked' not in loc(p,'level:20').get_attribute('class')
  click(p,'farm');expect(p.get_by_label('Монеты: 1860')).to_be_visible()
  expect(p.get_by_label('Семена: 46')).to_be_visible()
  p.clock.set_fixed_time(t)
  click(p,'expand:corn');click(p,'expand-confirm:corn')
  expect(p.get_by_label('Монеты: 1390')).to_be_visible()
  expect(p.get_by_label('Семена: 42')).to_be_visible()
  click(p,'plot:corn');click(p,'plant:corn:corn');click(p,'plant-confirm:corn:corn')
  expect(p.get_by_label('Семена: 40')).to_be_visible()
  corn=p.locator('.harvest-slot[data-slot=corn]')
  expect(corn).to_contain_text('Кукуруза')
  expect(corn.locator('[data-harvest-time]')).to_have_text('35:00')
  expect(corn).to_have_attribute('data-harvest-state','sprout')
  expect(p.locator('.harvest-list .plot-preview')).to_have_count(0)
  p.clock.set_fixed_time(t+timedelta(minutes=17))
  expect(corn).to_have_attribute('data-harvest-state','leaves')
  expect(corn.locator('[data-harvest-time]')).to_have_text('18:00')
  cap(p,'live-harvest-corn')
  p.clock.set_fixed_time(t+timedelta(minutes=35))
  expect(corn).to_contain_text('Готово · +100 монет')
  click(p,'harvest-one:corn')
  expect(p.get_by_role('dialog')).to_contain_text('+100')
  click(p,'collection');expect(p.locator('.hub-body')).to_contain_text('Кукуруза')
  expect(p.get_by_label('Монеты: 1490')).to_be_visible()
  c.close();print('Released L11–L20 verified with ordinary touch shots, separate chapter awards and L21 unlock.')
  c,p=setup(390,768,True)
  p.evaluate("""async () => {
    const {change,fresh,KEY}=await import('/src/model/profile.mjs');
    let p=fresh();for(let i=1;i<=20;i++)p=change(p,'orchard:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
    p.lesson='done';localStorage.setItem(KEY,JSON.stringify(p));
   }""")
  p.reload();click(p,'map');p.locator('.backdrop.world-orchard').wait_for();cap(p,'orchard-map');click(p,'level:20')
  for i in range(21,31):
   click(p,'go')
   if i==21:
    p.locator('.backdrop.battle-orchard').wait_for();cap(p,'orchard-battle')
    expect(p.locator('#goal')).to_contain_text('Собрать сливы')
   for a,exchange,_ in ROUTES['L'+str(i)]:
    if exchange:click(p,'swap')
    shot(p,a)
   if i<30:click(p,'advance')
  expect(p.get_by_role('dialog')).to_contain_text('Фруктовый сад')
  click(p,'farm');expect(p.get_by_label('Монеты: 2880')).to_be_visible()
  expect(p.get_by_label('Семена: 69')).to_be_visible()
  c.close();print('Orchard L21–L30: touch routes, mixed fruit goal, and third chapter chest.')
  c=b.new_context(viewport={'width':390,'height':768},has_touch=True,reduced_motion='reduce')
  p=c.new_page();p.set_default_timeout(3700);p.on('pageerror',lambda e:errs.append(str(e)));p.goto(url)
  p.evaluate("""async () => {
    const {change,fresh,KEY}=await import('/src/model/profile.mjs');
    let p=fresh();for(let i=1;i<=30;i++)p=change(p,'finale:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
    p.lesson='done';localStorage.setItem(KEY,JSON.stringify(p));
   }""")
  p.reload();click(p,'map');p.locator('.backdrop.world-old').wait_for();cap(p,'old-farm-map');click(p,'level:30')
  for i in range(31,51):
   click(p,'go')
   if i==50:
    expect(p.locator('.quick-goals>span')).to_have_count(4)
    click(p,'goal');expect(p.get_by_role('dialog')).to_contain_text('Спасти цыплят');click(p,'close')
    cap(p,'campaign-last-goals')
   if i in (31,41):
    area='old' if i==31 else 'snow';p.locator('.backdrop.battle-'+area).wait_for();cap(p,area+'-battle')
   for a,exchange,_ in ROUTES['L'+str(i)]:
    if exchange:click(p,'swap')
    shot(p,a)
   if i==40:
    expect(p.get_by_role('dialog')).to_contain_text('Заброшенная ферма')
    click(p,'map');p.locator('.backdrop.world-snow').wait_for();cap(p,'snow-map');click(p,'level:40')
   elif i<50:click(p,'advance')
  expect(p.get_by_role('dialog')).to_contain_text('Все главы пройдены.')
  click(p,'map');expect(loc(p,'level:50')).to_have_count(0)
  click(p,'farm');expect(p.get_by_label('Монеты: 5100')).to_be_visible()
  expect(p.get_by_label('Семена: 115')).to_be_visible()
  c.close();print('Finale L31–L50: touch routes, five chapter rewards and no phantom L51.')



  c,p=setup(390,768,False)
  p.evaluate("""async () => {
    const {store,KEY}=await import('/src/model/profile.mjs');
    let first=store(localStorage,'backup-first',{type:'win',level:'L01',stars:2},0);
    store(localStorage,'backup-second',{type:'win',level:'L02',stars:3},first.rev);
    localStorage.removeItem(KEY);
   }""")
  p.reload()
  expect(p.get_by_label('Монеты: 80')).to_be_visible()
  expect(p.get_by_role('status')).to_contain_text('Открыта резервная копия')
  click(p,'settings');click(p,'toggle:sound')
  expect(loc(p,'toggle:sound')).to_have_attribute('aria-pressed','false')
  p.reload()
  expect(p.get_by_label('Монеты: 80')).to_be_visible()
  expect(p.get_by_role('status')).to_have_count(0)
  click(p,'settings');expect(loc(p,'toggle:sound')).to_have_attribute('aria-pressed','false')
  c.close();print('Missing primary restore: prior progress, warning, next write, and reload.')
  c=b.new_context(viewport={'width':390,'height':768},has_touch=True);p=c.new_page();p.set_default_timeout(3700)
  p.on('pageerror',lambda e:errs.append(str(e)))
  p.add_init_script("""(() => {
    const Original=window.AudioContext;
    window.AudioContext=class extends Original{constructor(){super();window.testAudio=this;}};
    let hidden=false;
    Object.defineProperty(document,'hidden',{get:()=>hidden});
    window.testVisible=value=>{hidden=!value;document.dispatchEvent(new Event('visibilitychange'));};
  })()""")
  p.goto(url);click(p,'map');click(p,'level:0');click(p,'go');click(p,'skip')
  p.wait_for_function("window.testAudio?.state === 'running'")
  cdp=c.new_cdp_session(p)
  field=p.locator('canvas').bounding_box(); point={'x':field['x']+field['width']/2,'y':field['y']+field['height']/3}
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
  p.evaluate("window.dispatchEvent(new Event('orientationchange'))")
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  expect(p.locator('#moves')).to_have_text('6')
  expect(loc(p,'swap')).to_be_enabled()
  click(p,'pause')
  p.wait_for_function("testAudio.state === 'suspended'")
  p.evaluate("testVisible(false);testVisible(true)")
  p.wait_for_timeout(120)
  assert p.evaluate("testAudio.state")=='suspended'
  click(p,'resume');p.wait_for_function("testAudio.state === 'running'")
  expect(p.locator('#moves')).to_have_text('6')
  shot(p,ROUTES['L01'][0][0]);expect(p.locator('#moves')).to_have_text('5')
  c.close();print('Pause: audio suspended across background/return, resumes explicitly; rotated aim does not fire.')
  c=b.new_context(viewport={'width':390,'height':768},has_touch=True);p=c.new_page();p.set_default_timeout(6500)
  p.on('pageerror',lambda e:errs.append(str(e)))
  request_log=[]
  p.on('request',lambda r:request_log.append(r.url))
  held={}
  p.route('**/assets/*.webp',lambda r: held.setdefault(r.request.url.rsplit('/',1)[1],r)
          if r.request.url.rsplit('/',1)[1] in ('menu.webp','map.webp','battle.webp','farm.webp') else r.continue_())
  cdp=c.new_cdp_session(p)
  cdp.send('Network.enable')
  cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':200000,'uploadThroughput':85000})
  p.goto(url,wait_until='domcontentloaded')
  def lite(name,css_class):
   scene={'menu':'menu','map':'map','battle':'game','farm':'farm'}[name]
   expect(p.locator('#farm')).to_have_attribute('data-scene',scene)
   p.wait_for_function("(name) => performance.getEntriesByName(new URL('assets/'+name+'-lite.webp', location.href).href).length>0",arg=name)
   assert p.locator('.backdrop').evaluate("(el) => getComputedStyle(el).backgroundImage").endswith(name+'-lite.webp")')
   assert css_class not in p.locator('.backdrop').get_attribute('class').split()
  def full(name,css_class):
   key=name+'.webp'
   assert key in held,request_log
   held.pop(key).continue_()
   p.locator('.backdrop.'+css_class).wait_for()
   assert p.locator('.backdrop').evaluate("(el) => getComputedStyle(el).backgroundImage").endswith(name+'.webp")')
  lite('menu','menu')
  assert not any(u.rsplit('/',1)[-1] in ('map.webp','battle.webp','farm.webp','harvest-crew.webp','shop-crew.webp') for u in request_log)
  full('menu','menu')
  click(p,'map');lite('map','world');full('map','world')
  click(p,'level:0');click(p,'go');click(p,'skip');lite('battle','battle');full('battle','battle')
  click(p,'exit');click(p,'discard');click(p,'farm');lite('farm','farmyard');full('farm','farmyard')
  c.close();print('Throttled cold start: visible lite backgrounds before full decode on menu, map, field and farm; no eager heavy art from other scenes.')
  c,p=setup(390,768,True)
  click(p,'map');click(p,'level:0');click(p,'go');click(p,'learn')
  p.evaluate("""() => {
   navigator.locks.request('babyl-atlas-profile',()=>new Promise(resolve=>{window.releaseTestSave=resolve;}));
  }""")
  p.wait_for_function('typeof window.releaseTestSave === "function"')
  field=p.locator('canvas').bounding_box()
  p.touchscreen.tap(round(field['x']+field['width']/2),round(field['y']+field['height']/3))
  expect(p.locator('#goal')).to_have_text('Цель выполнена')
  p.wait_for_function("async () => (await navigator.locks.query()).pending.some(l => l.name === 'babyl-atlas-profile')")
  p.evaluate("window.addEventListener('popstate',()=>{window.backObserved=true;},{once:true});history.back()")
  p.wait_for_function("window.backObserved && history.state?.babyl === 'game'")
  expect(p.locator('#farm')).to_have_attribute('data-scene','game')
  expect(p.get_by_role('dialog')).to_have_count(0)
  p.evaluate('releaseTestSave()')
  expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
  click(p,'first')
  expect(p.locator('.game-head .goal')).to_contain_text('Уровень 1')
  c.close();print('Back during a delayed victory write cannot leave the finished board before its result.')
  c,p=setup(320,472,True)
  p.evaluate("""async () => {
    const {store}=await import('/src/model/profile.mjs');
    let rev=0;
    for(let i=1;i<=3;i++)rev=store(localStorage,'wall-fixture:'+i,{type:'win',level:'L0'+i,stars:2},rev).rev;
  }""")
  p.reload();click(p,'map');click(p,'level:3');click(p,'go')
  first,second=ROUTES['L04_wall']
  shot(p,first[0])
  expect(p.locator('#goal')).to_contain_text('0/1')
  expect(p.locator('#moves')).to_have_text('11')
  expect(loc(p,'arm:fire').locator('span')).to_have_text('1')
  x,y=touchpoint(p,second[0]);cdp=c.new_cdp_session(p)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  cap(p,'bank-01-held-right-wall-aim')
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  wait_shot(p)
  expect(p.get_by_role('dialog')).to_contain_text('Уровень пройден')
  expect(p.get_by_label('3 из 3 звёзд')).to_be_visible()
  expect(p.locator('#moves')).to_have_text('10')
  expect(loc(p,'arm:fire').locator('span')).to_have_text('1')
  cap(p,'bank-02-chick-rescued')
  click(p,'advance');click(p,'go')
  for angle,exchange,_ in ROUTES['L05_wide']:
   if exchange:click(p,'swap')
   shot(p,angle)
  expect(loc(p,'advance')).to_be_visible()
  c.close();print('320x472 touch: L04 right-wall rebound rescues only after both supports; wider L05 route wins.')
  # Entire unmodified build: the same new profile survives each transition and refresh.
  c=b.new_context(viewport={'width':390,'height':768},has_touch=True,reduced_motion='reduce')
  p=c.new_page();p.set_default_timeout(3700);p.on('pageerror',lambda e:errs.append(str(e)));p.goto(url)
  click(p,'map');click(p,'level:0');click(p,'go');click(p,'learn');shot(p);click(p,'first')
  for i in range(1,51):
   for a,exchange,_ in ROUTES['L'+str(i).zfill(2)]:
    if exchange:click(p,'swap')
    shot(p,a)
   if i%10:
    click(p,'advance');click(p,'go')
   else:
    expect(p.get_by_role('dialog')).to_contain_text('Глава пройдена!')
    p.reload();click(p,'map')
    if i<50:click(p,'level:'+str(i));click(p,'go')
  expect(loc(p,'level:50')).to_have_count(0)
  expect(p.locator('.map-zone')).to_have_text('Все главы пройдены')
  click(p,'farm')
  expect(p.get_by_label('Монеты: 5100')).to_be_visible()
  expect(p.get_by_label('Семена: 115')).to_be_visible()
  for slot in ('corn','orchard','yard','warm'):
   click(p,'expand:'+slot);click(p,'expand-confirm:'+slot)
  expect(p.get_by_label('Монеты: 1380')).to_be_visible()
  expect(p.get_by_label('Семена: 92')).to_be_visible()
  click(p,'shop');click(p,'shop:decor')
  click(p,'buy:daisies');click(p,'buy-confirm:daisies');click(p,'equip-yard:daisies')
  click(p,'farm');expect(p.locator('.field-card').filter(has_text='Старый двор')).to_contain_text('Ромашки')
  expect(p.locator('button.farm-decoration.back')).to_be_visible()
  expect(p.locator('.farm-pin button')).to_be_visible()
  p.locator('.farm-pin button').click();expect(p.get_by_role('dialog')).to_contain_text('Грядка');click(p,'close')
  cap(p,'campaign-farm-all-plots')
  p.reload();click(p,'map');click(p,'farm')
  expect(p.locator('.field-card').filter(has_text='Старый двор')).to_contain_text('Ромашки')
  p.clock.set_fixed_time(t)
  click(p,'plot:warm')
  expect(p.get_by_role('dialog')).to_contain_text('Посадить: Арбуз')
  click(p,'plant:zucchini:warm');click(p,'plant-confirm:zucchini:warm')
  click(p,'farm')
  expect(p.locator('.field-card[data-slot=warm]')).to_contain_text('Растёт · Арбуз')
  click(p,'plot:warm')
  for minute,stage in ((0,'sprout'),(29,'leaves'),(67,'ripening'),(95,'ripe')):
   p.clock.set_fixed_time(t+timedelta(minutes=minute))
   frame=p.locator('.plot-preview .plant-root img').first
   expect(frame).to_have_attribute('src',re.compile('grow-zucchini-'+stage))
   assert frame.evaluate('img => img.decode().then(() => img.naturalWidth > 0)')
  expect(p.get_by_role('dialog')).to_contain_text('Арбуз · Готово')
  click(p,'harvest-one:warm');expect(p.get_by_role('dialog')).to_contain_text('+210')
  click(p,'collection');expect(p.locator('.hub-body')).to_contain_text('Арбуз')
  c.close();print('Clean profile: all 50 levels, four upgrades, second decor slot, and watermelon art through growth, harvest and collection.')
  # Both earned map images must fill a native-ratio frame with no cream gutters.
  for w,h in [(320,472),(390,844),(640,360)]:
   c,p=setup(w,h,True)
   p.evaluate("""async() => {
    const {KEY,fresh,change}=await import('/src/model/profile.mjs');
    let p=fresh();for(let i=1;i<=20;i++)p=change(p,'rare-frame:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
    localStorage.setItem(KEY,JSON.stringify(p));
   }""")
   p.reload();click(p,'map');click(p,'collection');click(p,'collection:rare')
   for k in ('village','corn'):
    click(p,'chapter-card:'+k)
    art=p.locator('.chapter-card-art')
    assert art.evaluate("""async img=>{
     await img.decode();const r=img.getBoundingClientRect(),s=getComputedStyle(img);
     const w=r.width-parseFloat(s.borderLeftWidth)-parseFloat(s.borderRightWidth);
     const h=r.height-parseFloat(s.borderTopWidth)-parseFloat(s.borderBottomWidth);
     return h>=99&&h<=250&&Math.abs(w/h-img.naturalWidth/img.naturalHeight)<.028;
    }"""),(w,h,k)
    expect(loc(p,'close')).to_be_in_viewport()
    cap(p,'rare-frame-'+str(w)+'-'+k);click(p,'close')
   c.close()
  print('Rare card frames fit both portrait maps at 320×472, 390×844 and 640×360.')
  # Shop preview and the physical scene anchors support the whole cosmetic loop.
  c,p=setup(390,768,True)
  p.evaluate("""async() => {
   const {KEY,fresh,change}=await import('/src/model/profile.mjs');
   let p=fresh();for(let i=1;i<=30;i++)p=change(p,'decor:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
   p=change(p,'open-yard',{type:'expand',slot:'yard'});
   localStorage.setItem(KEY,JSON.stringify(p));
  }""")
  p.reload();click(p,'map');click(p,'shop');click(p,'shop:decor')
  for k,title in (('daisies','Ромашки'),('lantern','Фонарь')):
   thumb=loc(p,'decor-preview:'+k)
   assert thumb.locator('img').evaluate('img => img.decode().then(() => img.naturalWidth > 0)')
   thumb.click();expect(p.get_by_role('dialog')).to_contain_text(title)
   click(p,'close');click(p,'buy:'+k);click(p,'buy-confirm:'+k)
   expect(loc(p,'equip:'+k)).to_be_visible()
  cap(p,'decor-shop')
  click(p,'farm')
  expect(p.locator('.field-card').filter(has_text='Общий огород').locator('[data-do^=decor]')).to_have_count(0)
  click(p,'decor-dashboard')
  expect(p.get_by_role('dialog')).to_contain_text('Декор фермы')
  expect(p.get_by_role('dialog').locator('[data-do="decor-slot:front"]')).to_be_visible()
  cap(p,'separate-decor');click(p,'close')
  front=p.locator('button.farm-decoration[data-do="decor-slot:front"]')
  yard=p.locator('button.farm-decoration[data-do="decor-slot:yard"]')
  front.click();click(p,'decor-place:front:daisies')
  expect(front).to_have_attribute('data-decor','daisies')
  yard.click();click(p,'decor-place:yard:lantern')
  expect(yard).to_have_attribute('data-decor','lantern')
  p.reload();click(p,'map');click(p,'farm')
  expect(front).to_have_attribute('data-decor','daisies')
  expect(yard).to_have_attribute('data-decor','lantern')
  p.locator('.backdrop.farmyard').wait_for()
  assert front.evaluate("""b=>{
   const f=document.querySelector('.backdrop').getBoundingClientRect();
   const w=Math.max(f.width,f.height*658/1170),x=f.x+(f.width-w)/2;
   return (b.getBoundingClientRect().left-x)/w>.275;
  }""")
  cap(p,'decor-farm')
  yard.click();click(p,'decor-light:yard');expect(yard).to_have_attribute('data-dim','true')
  click(p,'decor-light:yard');expect(yard).to_have_attribute('data-dim','false')
  click(p,'decor-place:yard:remove');expect(yard).to_have_attribute('data-decor','empty')
  yard.click();click(p,'decor-place:yard:daisies')
  expect(front).to_have_attribute('data-decor','empty');expect(yard).to_have_attribute('data-decor','daisies')
  c.close()
  print('Decor: illustrated previews, two purchases, visible positioning, light toggle, remove, transfer and persistence.')
  # Narrow collection tabs must not touch; a completed set pays out once across reload.
  for w,h in [(320,472),(390,844),(640,360)]:
   c,p=setup(w,h,True)
   p.evaluate("""async() => {
    const {KEY,fresh,change}=await import('/src/model/profile.mjs');
    let p=fresh();for(let i=1;i<=20;i++)p=change(p,'sets:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
    localStorage.setItem(KEY,JSON.stringify(p));
   }""")
   p.reload();click(p,'map');click(p,'collection')
   assert p.locator('.catalog-mini').evaluate("""nav=>{
    const tabs=[...nav.querySelectorAll('button')],r=tabs.map(b=>b.getBoundingClientRect());
    return tabs.length===3&&r.every(b=>b.height>=44)&&r.slice(1).every((b,i)=>b.x>=r[i].right+4)&&
     tabs.every(b=>b.scrollWidth<=b.clientWidth+1);
   }"""),(w,h)
   click(p,'collection:season')
   expect(p.locator('.hub-body')).to_contain_text('Пока нет доступных наборов')
   click(p,'collection:rare')
   expect(loc(p,'collection:rare')).to_have_attribute('aria-pressed','true')
   cap(p,'collect-'+str(w))
   click(p,'collection-award:chapters-2')
   expect(p.locator('[data-award="chapters-2"]')).to_contain_text('Получено')
   expect(loc(p,'collection-award:chapters-2')).to_have_count(0)
   p.reload();click(p,'map');click(p,'collection');click(p,'collection:rare')
   expect(p.locator('[data-award="chapters-2"]')).to_contain_text('Получено')
   assert p.evaluate("JSON.parse(localStorage.getItem('babyl-atlas-2026-v2')).boosts.bomb===1")
   c.close()
  print('Collection categories never overlap; set reward persists and can only be claimed once.')
  # A player with no seeds after the final chapter can plant again via the normal bonus.
  c,p=setup(390,768,True)
  p.evaluate("""async() => {
   const {KEY,fresh,change}=await import('/src/model/profile.mjs');
   let p=fresh();for(let i=1;i<=50;i++)p=change(p,'seed-recovery:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
   p.seeds=0;localStorage.setItem(KEY,JSON.stringify(p));
  }""")
  p.reload();click(p,'wallet:seeds');click(p,'daily')
  expect(p.get_by_role('dialog')).to_contain_text('+1 семя дополнительно')
  cap(p,'wallet-seed-recovery')
  click(p,'claim');expect(p.get_by_label('Семена: 1')).to_be_visible()
  expect(loc(p,'claim')).to_have_count(0)
  click(p,'close');click(p,'map');click(p,'farm')
  click(p,'plot');click(p,'plant:tomato');click(p,'plant-confirm:tomato')
  expect(p.locator('.farm-pin')).to_have_attribute('data-growth','sprout')
  expect(p.get_by_label('Семена: 0')).to_be_visible()
  c.close()
  print('Postgame: seed-wallet help leads to a once-per-day rescue seed and a viable new tomato planting.')
  # Android's desktop-site mode can expose ~980 CSS pixels on a narrow phone.
  c=b.new_context(viewport={'width':980,'height':1820},screen={'width':393,'height':852},has_touch=True,
                  device_scale_factor=1, reduced_motion='reduce')
  p=c.new_page();p.set_default_timeout(3700);p.on('pageerror',lambda e:errs.append(str(e)))
  p.add_init_script("Object.defineProperties(screen,{width:{get:()=>393},height:{get:()=>852}})")
  p.goto(url)
  def stage(w,h):
   p.wait_for_function("""([w,h])=>{
    const b=document.querySelector('#farm').getBoundingClientRect();
    return Math.abs(b.x)<1.1&&Math.abs(b.y)<1.1&&Math.abs(b.width-w)<1.1&&Math.abs(b.height-h)<1.1;
   }""",arg=[w,h])
   box=p.locator('#farm').bounding_box()
   assert abs(box['x'])<=1 and abs(box['y'])<=1 and abs(box['width']-w)<=1 and abs(box['height']-h)<=1,box
  stage(980,1820)
  assert float(p.locator('html').evaluate("(el)=>el.style.getPropertyValue('--farm-zoom')"))>2
  click(p,'map');click(p,'farm');stage(980,1820);cap(p,'vk-phone-desktop-mode-farm')
  click(p,'map');click(p,'level:0');click(p,'go');click(p,'learn')
  stage(980,1820);assert loc(p,'pause').bounding_box()['width']>100
  cap(p,'vk-phone-desktop-mode-battle')
  p.set_viewport_size({'width':980,'height':1550});stage(980,1550)
  shot(p);expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
  click(p,'first');p.set_viewport_size({'width':1820,'height':980})
  expect(p.locator('html')).to_have_attribute('data-farm-frame','short-wide')
  stage(1820,980)
  assert p.locator('canvas').bounding_box()['height']>240
  c.close();print('VK-like wide CSS viewport on a narrow touch device: portrait fills viewport, resize and touch work, landscape switches layout.')
  for w,h in [(360,760),(412,915),(768,1024)]:
   c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=2)
   p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.goto(url);stage(w,h)
   click(p,'map');click(p,'farm');stage(w,h)
   c.close()
  print('Portrait phone and tablet sizes fill the available content without bands.')
  c,p=setup(412,880,True)
  p.evaluate("""() => {
   document.body.innerHTML='<iframe title="VK game" src="/?embedded=1" style="border:0;width:320px;height:468px"></iframe>';
  }""")
  inner=p.frame_locator('iframe')
  cell=inner.locator('#farm')
  expect(cell).to_be_visible()
  assert cell.evaluate("(el)=>[Math.round(el.getBoundingClientRect().width),Math.round(el.getBoundingClientRect().height)]")==[320,468]
  inner.locator('[data-do=map]').last.click()
  inner.locator('[data-do=farm]').last.click()
  expect(inner.get_by_role('heading',name='Моя ферма')).to_be_visible()
  c.close();print('Real nested iframe: the farm fits 320×468, not the top-level phone dimensions.')
  # Both next actions at chapter end are visible even on the short touch viewport.
  c,p=setup(320,472,True)
  p.evaluate("""async () => {
    const {change,fresh,KEY}=await import('/src/model/profile.mjs');
    let p=fresh();for(let i=1;i<=9;i++)p=change(p,'compact:'+i,{type:'win',level:'L0'+i,stars:2});
    p.lesson='done';localStorage.setItem(KEY,JSON.stringify(p));
   }""")
  p.reload();click(p,'map');click(p,'level:9');click(p,'go')
  for angle,exchange,_ in ROUTES['L10']:
   if exchange:click(p,'swap')
   shot(p,angle)
  expect(p.locator('.chapter-chest')).to_be_visible()
  assert p.locator('.chapter-dialog').evaluate("(el)=>el.scrollHeight<=el.clientHeight+1")
  cap(p,'chapter-current-320')
  click(p,'map');expect(p.locator('.map-zone')).to_have_text('Кукурузные поля · 11–20')
  c.close();print('Chapter rewards and both exit actions fit the 320x472 touch viewport without scrolling.')
  # A failed high-resolution asset does not hide the scene or block input.
  c=b.new_context(viewport={'width':390,'height':768},has_touch=True)
  p=c.new_page();p.set_default_timeout(3700);p.on('pageerror',lambda e:errs.append(str(e)))
  p.route('**/assets/map.webp',lambda route:route.abort('connectionreset'),times=1)
  p.goto(url);click(p,'map')
  expect(p.locator('.skin-notice')).to_be_visible()
  assert 'map-lite.webp' in p.locator('.backdrop').evaluate("(el)=>getComputedStyle(el).backgroundImage")
  expect(loc(p,'level:0')).to_be_visible()
  click(p,'skin-retry')
  expect(p.locator('.backdrop.world')).to_be_visible()
  expect(p.locator('.skin-notice')).to_be_hidden()
  click(p,'level:0');expect(p.get_by_role('dialog')).to_contain_text('Цели уровня')
  c.close();print('Skin retry: low-resolution map remains usable after full asset failure; manual retry restores it.')
  assert not errs,errs
  b.close()
