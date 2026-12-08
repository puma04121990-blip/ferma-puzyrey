"""Prove the bundled HTML opens from disk and requires no network."""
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
 p.get_by_role('button',name='Играть').click()
 p.locator('[data-act="level:0"]').click()
 p.locator('canvas').focus();p.keyboard.press('Space')
 expect(p.get_by_role('dialog')).to_contain_text('Отличный выстрел')
 assert not errors,errors
 assert not external,external
 print('Standalone file: menu → map → tutorial → victory without network')
 b.close()
