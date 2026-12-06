"""Exercise the opt-in Week 23 draft inside MORE using system Chromium."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = 'http://localhost:3033'
week = '/courses#course/web-development/webdev-w23-'
shots = Path(os.environ['WEEK23_SHOTS'])
shots.mkdir(parents=True, exist_ok=True)
screens = [f'l{lesson:02}-s{screen:02}' for lesson in range(1, 5) for screen in range(1, 3)]
screens += ['lab-s01', 'assessment-s01']

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(reduced_motion='reduce')
    lab = page.locator('.wd23-lab')
    reading = page.locator('.web-development-reading')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def open_screen(screen):
        page.goto(origin + week + screen)
        expect(page.locator('.lesson-nav [aria-current=step]')).to_have_attribute('href', week + screen)
        expect(reading).to_be_visible()

    for width in (1440, 768, 390):
        page.set_viewport_size({'width': width, 'height': 900})
        diagrams = 0
        for screen in screens:
            open_screen(screen)
            for image in reading.locator('figure img').all():
                expect(image).to_be_visible()
                assert image.get_attribute('alt') and image.evaluate('(i) => i.complete && i.naturalWidth > 0')
                diagrams += 1
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (screen, width)
            if width == 1440 or lab.count():
                (lab if lab.count() else reading).screenshot(path=shots / f'{screen}-{width}.png')
        assert diagrams == 6

    def click(name):
        lab.get_by_role('button', name=name, exact=True).press('Enter')

    open_screen('l01-s02')
    click('Commit feature')
    click('Commit main')
    click('Attempt merge')
    expect(lab.get_by_text('Conflict: Git cannot choose', exact=False)).to_be_visible()
    click('Resolve conflict')
    expect(lab.get_by_text('D · both parents', exact=False)).to_be_visible()
    page.reload()
    expect(lab.get_by_text('D · both parents', exact=False)).to_be_visible()
    click('Reset')
    expect(lab.get_by_text('Not merged', exact=False)).to_be_visible()

    open_screen('l02-s02')
    click('Build image')
    expect(lab.get_by_text('Build blocked', exact=False)).to_be_visible()
    for label in ('Approved digest', 'Recorded dependency inputs', 'Clean build context'):
        lab.get_by_label(label).check()
    click('Build image')
    expect(lab.get_by_text('Simulated image built.')).to_be_visible()
    click('Run container')
    expect(lab.get_by_text('Run blocked', exact=False)).to_be_visible()
    lab.get_by_label('Non-root runtime').check()
    lab.get_by_label('Loopback-only port binding').check()
    click('Run container')
    expect(lab.get_by_text('running locally as non-root', exact=False)).to_be_visible()
    lab.get_by_label('Clean build context').uncheck()
    expect(lab.get_by_text('Inputs changed', exact=False)).to_be_visible()
    click('Reset')
    expect(lab.get_by_text('No image yet.')).to_be_visible()

    open_screen('l03-s01')
    expect(lab.get_by_role('checkbox')).to_have_count(7)
    expect(lab.get_by_text('Blocked — missing:', exact=False)).to_be_visible()
    for gate in lab.get_by_role('checkbox').all():
        gate.check()
    expect(lab.get_by_text('Instructor approval and actual evidence still required.', exact=False)).to_be_visible()
    page.reload()
    expect(lab.get_by_role('checkbox', checked=True)).to_have_count(7)
    click('Reset')
    expect(lab.get_by_role('checkbox', checked=True)).to_have_count(0)

    open_screen('l04-s02')
    expect(lab.get_by_text('Readiness 200', exact=False)).to_be_visible()
    for scenario, evidence, action in [('dependency','error rate 25%', 'dependency'), ('slow','900 ms', 'timing')]:
        lab.get_by_label('Scenario').select_option(scenario)
        expect(lab.get_by_text(evidence, exact=False)).to_be_visible()
        lab.get_by_label('Choose a next action').select_option('observe')
        click('Check action')
        expect(lab.get_by_text('Not yet:', exact=False)).to_be_visible()
        lab.get_by_label('Choose a next action').select_option(action)
        click('Check action')
        click('Apply fictional repair')
        expect(lab.get_by_text('Fictional repair:', exact=False)).to_be_visible()
    click('Reset')
    expect(lab.get_by_label('Scenario')).to_have_value('healthy')
    page.evaluate("window.oldLab = document.querySelector('.wd23-lab').parentElement")
    open_screen('lab-s01')
    expect(lab).to_have_count(0)
    assert page.evaluate('oldLab.childElementCount === 0')

    seen = set()
    for screen in screens:
        open_screen(screen)
        for form in page.locator('.week-assessment').all():
            activity = form.get_attribute('id')
            seen.add(activity)
            form.get_by_label('Your response').fill('Fictional submission for instructor review.')
            if activity.endswith('-evidence'):
                form.get_by_label('Project ZIP').set_input_files({
                    'name': 'evidence.zip', 'mimeType': 'application/zip',
                    'buffer': (Path(__file__).resolve().parents[1] / 'lab-files.zip').read_bytes(),
                })
            form.get_by_role('button', name='Submit response').click()
            expect(form.get_by_role('status')).to_contain_text('Pending review')
            attempts = page.request.get(origin + '/week23/api/' + activity).json()
            params = {'id': attempts[-1]['id']}
            review_url = origin + '/week23/api/review'
            assert page.request.get(review_url, params=params).status == 403
            headers = {'Authorization': 'Bearer ' + os.environ['WEB_WEEK23_REVIEW_TOKEN'], 'Origin': origin}
            review = page.request.get(review_url, params=params, headers=headers).json()
            assert sum(row['points'] for row in review['criteria']) == (5 if activity.endswith('-evidence') else 1)
    assert len(seen) == 17
    assert page.request.get(origin + '/week23/assessments/private/answers.json').status == 404
    assert page.request.get(origin + '/week23/prepare-instructor-key.mjs').status == 404
    assert page.request.get(origin + '/week23/student.docx').ok
    assert page.request.get(origin + '/week21/').ok
    assert not errors, errors
    print('PASS: 8 learning screens, 2 supplemental screens, 6 diagrams, 4 experiments, 17 review flows and private path denial')
