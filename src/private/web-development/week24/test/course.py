"""Exercise the opt-in Week 24 draft inside MORE using system Chromium."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = os.getenv('COURSES_ORIGIN', 'http://localhost:3034')
week = '/courses#course/web-development/webdev-w24-'
shots = Path(os.environ['WEEK24_SHOTS'])
shots.mkdir(parents=True, exist_ok=True)
screens = [f'l{lesson:02}-s{screen:02}' for lesson in range(1, 5) for screen in range(1, 3)]
screens += ['lab-s01', 'assessment-s01']

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(reduced_motion='reduce')
    lab = page.locator('.wd24-lab')
    reading = page.locator('.web-development-reading')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def open_screen(screen):
        page.goto(origin + week + screen)
        expect(page.locator('.lesson-nav [aria-current=step]')).to_have_attribute('href', week + screen)
        expect(reading).to_be_visible()

    for width in (1440, 768, 390, 320):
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

    open_screen('l01-s02')
    scope = lab.get_by_role('checkbox')
    expect(scope).to_have_count(6)
    scope.first.focus()
    page.keyboard.press('Space')
    expect(scope.first).to_be_checked()
    assert scope.first.evaluate("e => getComputedStyle(e).outlineStyle !== 'none'")
    for index in range(1, 4):
        scope.nth(index).check()
    expect(lab.get_by_text('Required scope fits.', exact=False)).to_be_visible()
    scope.nth(4).check()
    expect(lab.get_by_text('Scope blocked.', exact=False)).to_be_visible()
    scope.nth(4).uncheck()
    scope.first.uncheck()
    expect(lab.get_by_text('Missing required:', exact=False)).to_be_visible()
    page.reload()
    expect(scope.nth(3)).to_be_checked()
    lab.get_by_role('button', name='Reset this laboratory').press('Enter')
    expect(lab.get_by_text('Effort 0/9.', exact=False)).to_be_visible()

    open_screen('l02-s01')
    for index, correct in enumerate(page.evaluate('Capstone.architecture.map(item => item.correct)')):
        group = lab.locator('fieldset').nth(index)
        group.get_by_role('radio').nth((correct + 1) % 3).check()
        expect(group.get_by_role('status')).to_contain_text('Not quite.')
        group.get_by_role('radio').nth(correct).check()
        expect(group.get_by_role('status')).to_contain_text('Correct.')

    open_screen('l03-s01')
    gates = lab.get_by_role('combobox')
    expect(gates).to_have_count(7)
    for gate in gates.all():
        gate.select_option('model')
    expect(lab.get_by_text('Model only: 7.', exact=False)).to_be_visible()
    for gate in gates.all():
        gate.select_option('actual')
    expect(lab.get_by_text('Instructor must inspect actual evidence.', exact=False)).to_be_visible()
    page.reload()
    expect(gates.first).to_have_value('actual')
    lab.get_by_role('button', name='Reset this laboratory').click()
    expect(gates.first).to_have_value('missing')

    open_screen('l04-s01')
    for index, correct in enumerate(page.evaluate('Capstone.cards.map(item => item.correct)')):
        group = lab.locator('fieldset')
        expect(lab.get_by_text(f'Card {index + 1} of 8.', exact=False)).to_be_visible()
        group.get_by_role('radio').nth(correct).check()
        expect(group.get_by_role('status')).to_contain_text('Correct.')
        if index < 7:
            lab.get_by_role('button', name='Next card').click()
    expect(lab.get_by_role('button', name='Next card')).to_be_disabled()
    page.reload()
    expect(lab.get_by_text('Card 8 of 8.', exact=False)).to_be_visible()
    lab.get_by_role('button', name='Previous card').press('Enter')
    expect(lab.get_by_text('Card 7 of 8.', exact=False)).to_be_visible()
    expect(lab.get_by_role('radio', checked=True)).to_have_count(1)
    page.evaluate("window.oldLab = document.querySelector('.wd24-lab').parentElement")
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
            attempts = page.request.get(origin + '/week24/api/' + activity).json()
            params = {'id': attempts[-1]['id']}
            review_url = origin + '/week24/api/review'
            assert page.request.get(review_url, params=params).status == 403
            headers = {'Authorization': 'Bearer ' + os.environ['WEB_WEEK24_REVIEW_TOKEN'], 'Origin': origin}
            review = page.request.get(review_url, params=params, headers=headers).json()
            assert sum(row['points'] for row in review['criteria']) == (5 if activity.endswith('-evidence') else 1)
            if activity.endswith('-evidence'):
                invalid = [{'score': 1, 'feedback': 'Missing outcome'} for _ in review['criteria']]
                assert page.request.post(review_url, headers=headers, data={**params, 'criteria': invalid}).status == 400
                outcomes = ['Demonstrated', 'Needs Revision', 'Not Assessed', 'Needs Revision', 'Not Assessed']
                criteria = [{'score': int(outcome == 'Demonstrated'), 'feedback': outcome + ': Fictional test evidence.'}
                            for outcome in outcomes]
                response = page.request.post(review_url, headers=headers, data={**params, 'criteria': criteria})
                assert response.ok and response.json()['status'] == 'partial'
                assert response.json()['criteria'] == criteria

    assert len(seen) == 17
    assert page.request.get(origin + '/week24/assessments/private/answers.json').status == 404
    assert page.request.get(origin + '/week24/prepare-instructor-key.mjs').status == 404
    assert page.request.get(origin + '/week24/student.docx').ok
    assert page.request.get(origin + '/week21/').ok
    assert not errors, errors
    print('PASS: 8 learning screens, 2 supplemental screens, 6 diagrams, 4 experiments, 17 review flows and private path denial')
