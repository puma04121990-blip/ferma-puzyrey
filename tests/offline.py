from pathlib import Path
import os,re,sys
from playwright.sync_api import sync_playwright,expect
file=Path(sys.argv[1]).resolve()
packed=re.findall(r'data:image/[^;]+;base64,[A-Za-z0-9+/=]+',file.read_text())
assert len(packed)>10 and len(set(packed))==len(packed),'Embedded art must be stored exactly once'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BABYL_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':390,'height':650});p=c.new_page()
 errors=[];external=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('request',lambda r: external.append(r.url) if r.url.startswith(('http://','https://')) else None)
 p.goto(file.as_uri())
 def backdrop(kind,name):
  layer=p.locator('.backdrop.'+kind)
  expect(layer).to_be_visible()
  assert layer.evaluate("(el,name)=>getComputedStyle(el).backgroundImage.includes(window.__FARM_PACK__[name+'.webp'])",name)
 backdrop('menu','menu')
 p.locator('[data-do=settings]').click()
 want=os.environ.get('GITHUB_SHA','')[:12]
 label=p.locator('.build-label')
 expect(label).to_have_text('Сборка: '+want) if want else expect(label).to_contain_text('Сборка:')
 p.locator('[data-do=close]').last.click()
 def click(a):p.locator('[data-do="'+a+'"]').last.click()
 click('map');backdrop('world','map')
 for a in ('level:0','go','learn'):click(a)
 backdrop('battle','battle')
 p.locator('canvas').focus();p.keyboard.press('Space')
 expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
 click('first');click('exit');click('discard');click('farm')
 backdrop('farmyard','farm')
 for level,area in [(11,'corn'),(21,'orchard'),(31,'old'),(41,'snow')]:
  p.evaluate("""level=>{
   const k='babyl-atlas-2026-v2', save=JSON.parse(localStorage.getItem(k));
   for(let i=1;i<level;i++)save.best['L'+String(i).padStart(2,'0')]=2;
   save.lesson='done';localStorage.setItem(k,JSON.stringify(save));
  }""",level)
  p.reload();click('map');backdrop('world-'+area,'map-'+area)
  click('level:'+str(level-1));click('go');backdrop('battle-'+area,'battle-'+area)
 assert not errors,errors
 assert not external,external
 print('Standalone file: tutorial and farm; all five district maps and battle backgrounds, no network requests')
 b.close()
