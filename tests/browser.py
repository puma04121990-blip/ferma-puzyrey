"""Browser smoke test for the first new-version playable iteration."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import math,os
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
OUT=os.getenv('BABYL_CAPTURES')
class W(SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(W,directory=str(ROOT))) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
 def click(page,key):
  page.locator('[data-do="'+key+'"]').last.click()
 def shot(page,a=0):
  rect=page.locator('canvas').bounding_box(); w=rect['width'];h=rect['height']
  k=min(w/320,h/432);x=rect['x']+(w-k*320)/2;y=rect['y']+(h-k*432)/2
  page.touchscreen.tap(round(x+k*(160+100*math.tan(a))),round(y+k*295))
  page.wait_for_function("document.querySelector('.swap:not([disabled])') || document.querySelector('#dialog:not([hidden])')")
 def cap(page,name):
  if OUT:
   folder=Path(OUT);folder.mkdir(parents=True,exist_ok=True)
   page.screenshot(path=str(folder/(name+'.png')),animations='disabled')
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('BABYL_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage'])
  errs=[]
  def setup(w,h,touch):
   c=b.new_context(viewport={'width':w,'height':h},has_touch=touch)
   p=c.new_page();p.set_default_timeout(3700);p.on('pageerror',lambda e:errs.append(str(e)))
   p.on('response',lambda r:errs.append(f'{r.status} {r.url}') if r.status>=400 else None)
   p.goto(url);return c,p
  c,p=setup(390,768,True)
  p.evaluate("Promise.all(Array.from(document.images,i=>i.decode().catch(()=>{})))")
  p.locator('.backdrop.menu').wait_for();cap(p,'01-menu')
  click(p,'map');click(p,'preview');click(p,'go');click(p,'learn')
  p.locator('.backdrop.battle').wait_for();cap(p,'02-tutorial')
  shot(p);expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел');click(p,'first')
  p.locator('canvas').focus();p.keyboard.press('ArrowLeft');cap(p,'03-level1')
  shot(p,-.2);expect(p.locator('#moves')).to_have_text('5')
  shot(p,.22);expect(p.get_by_role('dialog')).to_contain_text('Уровень пройден')
  cap(p,'04-victory');click(p,'map');p.reload()
  expect(p.get_by_label('Монеты: 100')).to_be_visible();expect(p.get_by_label('Семена: 2')).to_be_visible()
  click(p,'map');click(p,'preview');click(p,'go');shot(p,-.2);shot(p,.22)
  expect(p.get_by_role('dialog')).to_contain_text('Повтор не даёт')
  c.close();print('Touch: menu → map → preview → lesson → level 1 → victory → reload; replay does not reward twice.')
  for w,h in [(320,472),(390,844),(640,360),(1280,720)]:
   c,p=setup(w,h,False)
   click(p,'help');click(p,'practice');p.locator('canvas').focus();p.keyboard.press(' ')
   click(p,'pause');expect(p.get_by_role('dialog')).to_contain_text('Пауза')
   p.wait_for_timeout(600);expect(p.get_by_role('dialog')).to_contain_text('Пауза')
   p.keyboard.press('Escape');expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
   click(p,'first')
   for k in ['exit','pause','swap']:
    box=p.locator('[data-do="'+k+'"]').bounding_box()
    assert box and box['x']>=-1 and box['y']>=-1 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,k
   c.close();print(f'{w}x{h}: keyboard and mid-flight pause, controls inside viewport.')
  assert not errs,errs
  b.close()
