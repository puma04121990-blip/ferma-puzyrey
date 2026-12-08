"""Browser acceptance for the first five levels. python -m playwright install chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import math, json, os
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
ROUTES=json.loads((ROOT/'tests/routes.json').read_text())
SHOT_DIR=os.getenv('BABYL_CAPTURES')
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 BASE=f'http://127.0.0.1:{server.server_port}/'
 def act(p,x): return p.locator('[data-act="'+x+'"]').last
 def shot(p,a=0,cancel=False,touch=True,start_only=False):
    rect=p.locator('canvas').bounding_box(); w=rect['width'];h=rect['height']
    tip=p.locator('.tutorial-tip')
    pad=math.ceil(tip.bounding_box()['height']+13) if tip.is_visible() else 0
    k=min(w/320,(h-pad)/352);x0=rect['x']+(w-k*320)/2;y0=rect['y']+pad+(h-pad-k*352)/2
    f=min(84,137/max(.01,abs(math.tan(a))))
    x=round(x0+k*(160+f*math.tan(a)));y=round(y0+k*(322-f))
    if touch and not cancel:p.touchscreen.tap(x,y)
    else:
      p.mouse.move(x,y);p.mouse.down()
      if cancel:p.locator('canvas').dispatch_event('pointercancel',{'pointerId':1})
      p.mouse.up()
    if not start_only:
      p.wait_for_function("document.querySelector('.next:not([disabled])') || document.querySelector('#overlay:not([hidden])')")
 def cap(p,n):
    if SHOT_DIR:
      Path(SHOT_DIR).mkdir(parents=True,exist_ok=True)
      p.screenshot(path=str(Path(SHOT_DIR)/(n+'.png')),animations='disabled')
 with sync_playwright() as pw:
  exe=os.getenv('BABYL_CHROMIUM')
  b=pw.chromium.launch(executable_path=exe,args=['--no-sandbox','--disable-dev-shm-usage'])
  errors=[]
  def setup(w,h,touch=True):
      c=b.new_context(viewport={'width':w,'height':h},has_touch=touch)
      page=c.new_page();page.set_default_timeout(3200)
      page.on('pageerror',lambda e: errors.append(str(e)))
      page.on('response',lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
      page.goto(BASE);return c,page
  c,p=setup(390,650)
  cap(p,'main-menu')
  act(p,'settings').click();act(p,'audio:sound').click();act(p,'audio:music').click()
  expect(act(p,'audio:music')).to_have_attribute('aria-pressed','false');act(p,'close').click()
  act(p,'catalog').click();act(p,'detail:bomb').click()
  expect(p.locator('#details-bomb')).to_contain_text('соседей');act(p,'detail:bomb').click()
  expect(p.locator('#details-bomb')).not_to_be_visible();cap(p,'boosters');act(p,'menu').click()
  act(p,'map').click();expect(act(p,'level:1')).to_be_disabled();cap(p,'level-map')
  act(p,'level:0').click();cap(p,'tutorial');shot(p);expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
  act(p,'advance').click();before=p.locator('#moves').inner_text();shot(p,.31,cancel=True)
  expect(p.locator('#moves')).to_have_text(before)
  for _ in range(6): shot(p,-1.25)
  expect(p.get_by_role('dialog')).to_contain_text('Выстрелы закончились');cap(p,'defeat');act(p,'restart').click()
  expect(p.locator('#moves')).to_have_text('6')
  for i in range(1,6):
    if i==3:
      act(p,'goal').click();expect(p.locator('#explain-goal')).to_contain_text('Упавшие')
      act(p,'goal').click()
      p.locator('canvas').focus();p.keyboard.press('ArrowRight');cap(p,'gameplay-b')
    for a,exchange,_ in ROUTES['orchard-'+str(i)]:
      if exchange:act(p,'swap').click()
      shot(p,a)
    expect(p.get_by_role('dialog')).to_contain_text('Глава пройдена' if i==5 else 'Уровень пройден')
    if i==3:cap(p,'victory')
    if i<5:act(p,'advance').click()
  act(p,'map').click();p.reload();act(p,'map').click()
  for i in range(5):expect(act(p,'level:'+str(i))).to_be_enabled()
  cap(p,'completed-map')
  for mode in ['rainbow','bomb','fire']:
    act(p,'level:4').click();before=int(p.locator('#moves').inner_text());bo=p.locator('[data-boost="'+mode+'"]');expect(bo).to_contain_text('1')
    bo.click();expect(bo).to_have_attribute('aria-pressed','true');bo.click();expect(bo).to_have_attribute('aria-pressed','false')
    expect(p.locator('#moves')).to_have_text(str(before));bo.click();shot(p,0)
    expect(bo).to_contain_text('0');expect(p.locator('#moves')).to_have_text(str(before-1))
    if p.get_by_role('dialog').is_visible():act(p,'map').click()
    else:act(p,'exit').click();act(p,'map').click()
  print('Touch route: tutorial, success, loss + retry, all 5 levels, all 3 boosts, reload, settings, catalog')
  c.close()
  for w,h in [(320,472),(390,844),(640,360),(1280,720)]:
    c,p=setup(w,h,False)
    act(p,'map').click();act(p,'lesson').click();cap(p,f'viewport-{w}x{h}')
    p.locator('canvas').focus();p.keyboard.press('Space')
    expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел');act(p,'advance').click()
    act(p,'pause').click();expect(p.get_by_role('dialog')).to_contain_text('Пауза')
    p.keyboard.press('Escape');expect(p.get_by_role('dialog')).not_to_be_visible()
    for control in [act(p,'pause'),act(p,'exit'),act(p,'swap'),p.locator('canvas')]:
      q=control.bounding_box();assert q and q['x']>=-1 and q['y']>=-1 and q['x']+q['width']<=w+1 and q['y']+q['height']<=h+1,q
    c.close();print(f'{w}x{h}: keyboard tutorial + pause, controls within viewport')
  c,p=setup(390,650,False)
  p.add_init_script("Storage.prototype.setItem = function(){throw new Error('test denial')}")
  p.reload();act(p,'map').click();act(p,'lesson').click();p.locator('canvas').focus();p.keyboard.press('Space')
  expect(p.locator('#notice')).to_contain_text('не разрешил запись');c.close()
  c,p=setup(390,650,False)
  act(p,'map').click();act(p,'lesson').click();p.locator('canvas').focus();p.keyboard.press('Space');act(p,'pause').click()
  expect(p.get_by_role('dialog')).to_contain_text('Пауза');p.wait_for_timeout(560)
  expect(p.get_by_role('dialog')).to_contain_text('Пауза');act(p,'resume').click()
  expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел');c.close()
  assert not errors,errors
  print('Mid-flight pause/resume and storage refusal verified; no failed requests or JavaScript errors')
  b.close()
