from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BABYL_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(offline=True,viewport={'width':390,'height':650});p=c.new_page()
 errors=[];external=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('request',lambda r: external.append(r.url) if r.url.startswith(('http://','https://')) else None)
 p.goto(Path(sys.argv[1]).resolve().as_uri())
 p.locator('[data-do=settings]').click()
 want=os.environ.get('GITHUB_SHA','')[:12]
 label=p.locator('.build-label')
 expect(label).to_have_text('Сборка: '+want) if want else expect(label).to_contain_text('Сборка:')
 p.locator('[data-do=close]').last.click()
 for a in ('map','level:0','go','learn'):p.locator('[data-do="'+a+'"]').last.click()
 p.locator('canvas').focus();p.keyboard.press('Space')
 expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
 assert not errors,errors
 assert not external,external
 print('Standalone file: menu → map → tutorial → victory without network')
 b.close()
