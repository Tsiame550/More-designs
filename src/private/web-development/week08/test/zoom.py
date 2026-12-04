from pathlib import Path
import json, math, os
from shutil import copy2, copytree
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright, expect

package = Path(os.environ['WEEK08_PACKAGE'])
reference_files = package / 'private/reference'
fixture = TemporaryDirectory()
served = Path(fixture.name)
for name in ('index.html', 'services.html', 'portfolio.html', 'information.html', 'contact.html', 'components.html', 'styles.css', 'no-send.js'):
    copy2(reference_files / name, served / name)
copytree(reference_files / 'assets', served / 'assets')
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(served)))
Thread(target=server.serve_forever, daemon=True).start()
reference = f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p, TemporaryDirectory() as profile:
    prefs = Path(profile)/'Default'/'Preferences'
    prefs.parent.mkdir()
    # Chromium's root storage partition uses the key 'x'. Browser page zoom uses a 1.2 logarithmic scale.
    prefs.write_text(json.dumps({'partition':{'default_zoom_level':{'x':math.log(2,1.2)}}}))
    ctx = p.chromium.launch_persistent_context(profile, executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--no-sandbox'], viewport={'width':1440,'height':900})
    page = ctx.pages[0]
    for origin, paths in [(reference,['/index.html','/services.html','/portfolio.html','/information.html','/contact.html','/components.html']),
                          (os.environ.get('COURSES_ORIGIN','http://localhost:3001'),['/courses#course/web-development/webdev-w08-l02-s01'])]:
        for path in paths:
            page.goto(origin+path)
            print(page.evaluate('({dpr:devicePixelRatio,width:innerWidth})'),flush=True)
            assert page.evaluate('devicePixelRatio === 2')
            assert page.evaluate('innerWidth === 720 && document.documentElement.scrollWidth <= innerWidth'), path
            if '/courses' in path:
                expect(page.locator('.wd8-data')).not_to_be_empty()
                page.get_by_label('Circle center x',exact=True).focus()
                page.keyboard.press('ArrowRight')
                assert page.get_by_label('Circle center x',exact=True).evaluate("(el) => el.matches(':focus-visible')")
                if os.environ.get('WEEK08_SHOTS'):
                    page.screenshot(path=Path(os.environ['WEEK08_SHOTS'])/'browser-zoom-200.png')
            else:
                page.keyboard.press('Tab')
                assert page.evaluate("document.activeElement.matches(':focus-visible')"), path
                if path == '/information.html':
                    video=page.locator('video')
                    video.evaluate("(v) => { v.muted = true; return v.play(); }")
                    page.wait_for_function("document.querySelector('video').currentTime > 0")
                    page.wait_for_function("document.querySelector('track').readyState === 2")
                if path == '/portfolio.html':
                    assert page.locator('main img').first.evaluate("(image) => image.complete && image.naturalWidth > 0 && image.getBoundingClientRect().right <= innerWidth")
    print('PASS: Chromium tab zoom 200% on six HTTP reference pages and the integrated SVG lesson; keyboard focus, responsive image and video/captions')
    ctx.close()
server.shutdown()
server.server_close()
fixture.cleanup()
