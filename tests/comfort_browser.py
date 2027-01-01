"""Exercise comfort features in Chromium using a disposable database."""
import os, subprocess, tempfile, time, socket, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
with socket.socket() as s:
    s.bind(('127.0.0.1',0)); port=s.getsockname()[1]
base=f'http://127.0.0.1:{port}'
with tempfile.TemporaryDirectory() as tmp:
    proc=subprocess.Popen(['node','backend/server.mjs'],cwd=root,env={**os.environ,'PORT':str(port),'BOOKLY_DB':str(Path(tmp)/'test.sqlite')},stdout=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try: urllib.request.urlopen(base); break
            except OSError: time.sleep(.2)
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,**({'executable_path':os.environ['BOOKLY_BROWSER_EXECUTABLE']} if os.getenv('BOOKLY_BROWSER_EXECUTABLE') else {}))
            page=browser.new_page(viewport={'width':1366,'height':768}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base);page.get_by_role('button',name='Create account',exact=True).click();page.get_by_label('Your name').fill('Reader');page.get_by_label('Email address').fill('comfort@example.test');page.get_by_label('Password',exact=True).fill('ComfortTest123');page.get_by_role('button',name='Create account',exact=True).click()
            def nav(name):
                page.locator('.nav').get_by_role('button',name=name,exact=True).click();expect(page.get_by_role('heading',name=name,exact=True)).to_be_visible()
            nav('Companion');page.get_by_role('button',name='Customize',exact=True).click();page.get_by_label('Companion name').fill('Mochi');page.get_by_role('button',name='Add 🐥').click();page.get_by_label('Character').select_option('panda');page.get_by_role('button',name='Save companion').click();expect(page.get_by_role('heading',name='Mochi🐥')).to_be_visible();page.reload();expect(page.get_by_role('heading',name='Mochi🐥')).to_be_visible();print('PASS: emoji name, species and reload')
            page.get_by_role('button',name='Sound & room settings').click();page.get_by_label('Enable companion sounds').check();page.get_by_label('Room style').select_option('bedroom');page.get_by_role('button',name='Save preferences').click();expect(page.locator('.room-bedroom')).to_be_visible();page.get_by_role('button',name='Yawn',exact=True).click();page.get_by_role('button',name='Sleep',exact=True).click();print('PASS: room preferences and sound actions')
            nav('Companion');page.get_by_role('button',name='Hug',exact=True).click();expect(page.locator('.pet-bubble')).to_contain_text('warm hug');print('PASS: companion interaction')
            nav('Relax');page.get_by_role('button',name='Rain',exact=True).click();page.get_by_role('button',name='Stop sound').click();page.locator('.memory-tile').nth(0).click();page.locator('.memory-tile').nth(1).click();page.wait_for_timeout(850);expect(page.get_by_text('Moves: 1')).to_be_visible();page.get_by_role('button',name='New game').click();expect(page.get_by_text('Moves: 0')).to_be_visible();print('PASS: ambient controls and memory game')
            page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2');assert not errors,errors;print('PASS: mobile width and no uncaught browser errors');browser.close()
    finally: proc.terminate();proc.wait(timeout=10)
