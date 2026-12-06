"""Exercise the opt-in Week 22 draft inside MORE using system Chromium."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = 'http://localhost:3032'
week = '/courses#course/web-development/webdev-w22-'
shots = Path(os.environ['WEEK22_SHOTS'])
shots.mkdir(parents=True, exist_ok=True)
screens = [f'l{lesson:02}-s{screen:02}' for lesson in range(1, 5) for screen in range(1, 3)]
screens += ['lab-s01', 'assessment-s01']

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(reduced_motion='reduce')
    lab = page.locator('.wd22-lab')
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
        assert diagrams == 7

    open_screen('l01-s02')
    for risk in ('unit', 'component', 'integration', 'e2e'):
        lab.get_by_label('Choose a risk').select_option(risk)
        lab.get_by_label('Best first test').select_option(risk)
        lab.get_by_role('button', name='Check choice').press('Enter')
        expect(lab.get_by_role('status')).to_contain_text('Correct.')
    lab.get_by_label('Best first test').select_option('unit')
    lab.get_by_role('button', name='Check choice').click()
    expect(lab.get_by_role('status')).to_contain_text('Not the best')
    page.reload()
    expect(lab.get_by_label('Choose a risk')).to_have_value('e2e')

    open_screen('l02-s02')
    for scenario, prediction in zip(
        ('success', 'empty', 'invalid', 'denied', 'unavailable', 'expired'),
        ('confirmed', 'empty', 'validation', 'denied', 'error', 'signed-out'),
    ):
        lab.get_by_label('Simulated outcome').select_option(scenario)
        lab.get_by_label('Predict the UI state').select_option(prediction)
        lab.get_by_role('button', name='Check prediction').click()
        expect(lab.get_by_role('status')).to_contain_text('Correct.')

    open_screen('l03-s02')
    expect(lab.get_by_text('Intentionally inaccessible example', exact=False)).to_be_visible()
    lab.get_by_label('Visible focus').select_option('Fail')
    lab.get_by_label('Form version').select_option('improved')
    expect(lab.get_by_label('Visible focus')).to_have_value('Not tested')
    title = lab.get_by_role('textbox', name='Task title')
    lab.get_by_label('Form version').focus()
    page.keyboard.press('Tab')
    expect(title).to_be_focused()
    assert title.evaluate("e => getComputedStyle(e).outlineStyle !== 'none'")
    title.fill('Review fixture')
    title.press('Enter')
    expect(lab.get_by_text('Example task added: Review fixture')).to_be_visible()
    lab.get_by_label('Visible focus').select_option('Pass')
    lab.get_by_role('button', name='Summarize review').click()
    expect(lab.get_by_text('Observed: 1 pass, 0 fail, 4 not tested.', exact=False)).to_be_visible()
    page.reload()
    expect(lab.get_by_label('Visible focus')).to_have_value('Pass')
    lab.get_by_label('Form version').select_option('weak')
    expect(lab.get_by_label('Visible focus')).to_have_value('Fail')

    open_screen('l04-s01')
    expect(lab.get_by_role('status')).to_contain_text('Total 500 ms. Within 800 ms budget.')
    lab.get_by_label('Budget (ms)').fill('500')
    expect(lab.get_by_role('status')).to_contain_text('Within 500 ms budget')
    lab.get_by_label('Budget (ms)').fill('499')
    expect(lab.get_by_role('status')).to_contain_text('Over 499 ms budget')
    lab.get_by_role('slider').first.press('ArrowRight')
    expect(lab.get_by_role('status')).to_contain_text('Total 510 ms')
    lab.get_by_role('button', name='Reset trace').press('Enter')
    expect(lab.get_by_role('status')).to_contain_text('Total 500 ms. Within 800 ms budget.')
    page.evaluate("window.oldLab = document.querySelector('.wd22-lab').parentElement")
    open_screen('l04-s02')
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
            attempts = page.request.get(origin + '/week22/api/' + activity).json()
            params = {'id': attempts[-1]['id']}
            review_url = origin + '/week22/api/review'
            assert page.request.get(review_url, params=params).status == 403
            headers = {'Authorization': 'Bearer ' + os.environ['WEB_WEEK22_REVIEW_TOKEN'], 'Origin': origin}
            review = page.request.get(review_url, params=params, headers=headers).json()
            assert sum(row['points'] for row in review['criteria']) == (34 if activity.endswith('-evidence') else 1)
    assert len(seen) == 17
    assert page.request.get(origin + '/week22/assessments/private/answers.json').status == 404
    assert page.request.get(origin + '/week22/prepare-instructor-key.mjs').status == 404
    assert page.request.get(origin + '/week22/student.docx').ok
    assert page.request.get(origin + '/week21/').ok
    assert not errors, errors
    print('PASS: 8 learning screens, 2 supplemental screens, 7 diagrams, 4 experiments, 17 review flows and private path denial')
