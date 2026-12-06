import json, os, secrets, subprocess, time
from statistics import median
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

root = Path(os.environ['WEEK22_PROJECT_DIR']).resolve()
shots = Path(os.environ['WEEK22_SHOTS'])
shots.mkdir(parents=True, exist_ok=True)
passwords = json.loads(Path(os.environ['WEEK22_TEST_ACCOUNTS']).read_text())
origin = 'http://127.0.0.1:3122'
title = 'Reading notes ' + secrets.token_hex(3)
updated = title + ' edited'

def start(lifetime):
    env = dict(os.environ, PORT='3122', WEEK21_SESSION_LIFETIME=str(lifetime),
               WEEK20_REFERENCE_DIR=os.environ['WEEK20_REFERENCE_DIR'],
               SESSION_SECRET=secrets.token_hex(32))
    server = subprocess.Popen(['node', 'serve.mjs'], cwd=root, env=env)
    for _ in range(100):
        if server.poll() is not None:
            raise RuntimeError('Classroom server exited')
        try:
            with urlopen(origin + '/health', timeout=1) as response:
                assert response.status == 200
            return server
        except OSError:
            time.sleep(.1)
    server.terminate()
    raise RuntimeError('Classroom server unavailable')

def stop(server):
    server.terminate()
    server.wait(timeout=10)

def sign_in(page, user):
    expect(page.get_by_role('heading', name='Sign in')).to_be_visible()
    page.get_by_label('Fictional account').select_option(user)
    page.get_by_label('Classroom password').fill(passwords[user])
    page.get_by_label('Classroom password').press('Enter')
    expect(page.get_by_role('button', name='Sign out')).to_be_visible()

if os.environ.get('WEEK22_FIXTURE_READY') != 'yes':
    raise RuntimeError('Confirm the isolated classroom fixture before running')
server = start(120000)
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        editor = browser.new_page(viewport={'width': 1440, 'height': 920})
        editor.route('**/session', lambda route: (time.sleep(.35), route.continue_()))
        editor.goto(origin + '/')
        expect(editor.get_by_text('Checking session…')).to_be_visible()
        sign_in(editor, 'ari')
        editor.get_by_role('link', name='Tasks', exact=True).click()
        expect(editor.get_by_label('Selected project').locator('option')).to_have_count(1)
        editor.get_by_label('Task title').fill(' ')
        editor.get_by_label('Minutes').fill('-1')
        editor.get_by_role('button', name='Save task').click()
        expect(editor.get_by_role('status')).to_contain_text('Check the task fields')
        editor.get_by_label('Task title').fill(title)
        editor.get_by_label('Minutes').fill('0')

        editor.route('**/projects/1/tasks', lambda route: route.abort() if route.request.method == 'POST' else route.continue_())
        editor.get_by_role('button', name='Save task').click()
        expect(editor.get_by_role('status')).to_contain_text('save outcome is uncertain')
        expect(editor.get_by_label('Task title')).to_have_value(title)
        expect(editor.get_by_role('button', name='Save task')).to_be_disabled()
        editor.unroute('**/projects/1/tasks')
        editor.get_by_role('button', name='Reload records').click()
        expect(editor.get_by_role('button', name='Save task')).to_be_enabled()

        with editor.expect_response(lambda r: r.request.method == 'POST' and r.url.endswith('/tasks')) as created:
            editor.get_by_role('button', name='Save task').dblclick()
        assert created.value.status == 201
        row = created.value.json()
        assert row['minutes'] == 0 and row['title'] == title
        editor.get_by_role('button', name='Reload records').click()
        expect(editor.get_by_role('button', name=f'Edit {title}', exact=True)).to_have_count(1)
        editor.get_by_role('button', name=f'Edit {title}', exact=True).click()
        editor.get_by_label('Task title').fill(updated)
        editor.get_by_label('Minutes').fill('25')
        with editor.expect_response(lambda r: r.request.method == 'PATCH') as saved:
            editor.get_by_role('button', name='Save task').click()
        assert saved.value.status == 200 and saved.value.json()['id'] == row['id']
        editor.reload()
        expect(editor.get_by_text(updated, exact=True)).to_be_visible()
        editor.screenshot(path=shots / 'classroom-editor-1440.png', full_page=True)
        for width in (320, 390, 768):
            editor.set_viewport_size({'width':width, 'height':900})
            assert editor.evaluate('document.documentElement.scrollWidth <= innerWidth')
        editor.screenshot(path=shots / 'classroom-editor-768.png', full_page=True)

        viewer = browser.new_page(viewport={'width':390,'height':900})
        viewer.goto(origin + '/tasks')
        sign_in(viewer, 'bo')
        expect(viewer.get_by_text('Read-only project.')).to_be_visible()
        expect(viewer.get_by_text(updated, exact=True)).to_be_visible()
        expect(viewer.get_by_role('button', name='Save task')).to_have_count(0)
        viewer.screenshot(path=shots / 'classroom-viewer-390.png', full_page=True)
        cookies = viewer.context.cookies()
        assert any(c['httpOnly'] and c['sameSite']=='Strict' for c in cookies)
        assert viewer.evaluate("!document.cookie.includes('week20.local.sid') && !localStorage.length && !sessionStorage.length")
        assert viewer.request.get(origin + f"/projects/1/tasks/{row['id']}").json()['minutes'] == 25
        viewer.get_by_role('button', name='Sign out').click()
        expect(viewer.get_by_role('heading', name='Sign in')).to_be_visible()
        expect(viewer.get_by_text(updated, exact=True)).to_have_count(0)

        empty = browser.new_page()
        empty.goto(origin + '/tasks')
        sign_in(empty, 'cam')
        expect(empty.get_by_text('No permitted projects.')).to_be_visible()

        stop(server)
        server = start(5000)
        editor.reload()
        sign_in(editor, 'ari')
        expect(editor.get_by_text(updated, exact=True)).to_be_visible()
        assert editor.request.get(origin + f"/projects/1/tasks/{row['id']}").json()['minutes'] == 25
        time.sleep(5.1)
        editor.get_by_role('button', name='Reload records').click()
        expect(editor.get_by_role('heading', name='Sign in')).to_be_visible()
        expect(editor.get_by_text(updated, exact=True)).to_have_count(0)

        failure = browser.new_page()
        failure.route('**/session', lambda route: route.abort())
        failure.goto(origin + '/')
        expect(failure.get_by_role('button', name='Retry session check')).to_be_visible()
        failure.unroute('**/session')
        failure.get_by_role('button', name='Retry session check').click()
        expect(failure.get_by_role('heading', name='Sign in')).to_be_visible()
        browser.close()
        # Five independent real API writes measured from browser activation to visible accepted row.
        stop(server)
        server = start(120000)
        timing_browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        measure = timing_browser.new_page()
        measure.goto(origin + '/tasks')
        sign_in(measure, 'ari')
        timings, sizes = [], []
        for index in range(5):
            sample = f'{title} sample {index}'
            measure.get_by_label('Task title').fill(sample)
            measure.get_by_label('Minutes').fill('15')
            started = time.perf_counter()
            with measure.expect_response(lambda r: r.request.method == 'POST' and r.url.endswith('/tasks')) as response:
                measure.get_by_role('button',name='Save task').click()
            expect(measure.get_by_text(sample, exact=True)).to_be_visible()
            timings.append(round((time.perf_counter()-started)*1000, 1))
            sizes.append(len(response.value.body()))
            assert response.value.status == 201
        print('Browser automation create-to-visible milliseconds:', timings,
              'median:', median(timings), 'max:', max(timings), 'JSON response body bytes:', sizes)
        timing_browser.close()
        print(f'PASS: real create 201 and edit 200 for task ID {row["id"]}, one record after double click, reload and API restart persistence, protected states and responsive checks.')
finally:
    stop(server)
