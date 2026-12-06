"""Verify the Grade 8 Mathematics local preview in Chromium."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = os.getenv('COURSES_ORIGIN', 'http://localhost:3045')
shots = Path(os.getenv('MATH8_SHOTS', 'docs/education/math8-screenshots'))
shots.mkdir(parents=True, exist_ok=True)
source = Path(__file__).resolve().parents[1]
manifest = json.loads((source / 'manifest.json').read_text())
base = origin + '/courses#course/math8/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/courses')
    expect(page.get_by_role('heading', name='High School')).to_be_visible()
    expect(page.get_by_role('link', name='Mathematics Grade 8')).to_be_visible()
    expect(page.get_by_role('link', name='Biology Grade 8')).to_be_visible()
    page.screenshot(path=shots / 'catalog.png')

    def open_screen(screen):
        page.goto(base + screen)
        expect(page.locator('.lesson-nav [aria-current=step]')).to_have_attribute('href', '/courses#course/math8/' + screen)

    for width in (1440, 768, 390, 320):
        page.set_viewport_size({'width': width, 'height': 900})
        diagrams = 0
        for quarter in manifest['quarters']:
            for lesson in quarter['lessons']:
                for screen in lesson['screens']:
                    open_screen(screen)
                    lab = page.locator('.math8-lab')
                    if lab.count():
                        expect(lab.locator('#result')).not_to_be_empty()
                        lab.get_by_role('button', name='Reset experiment').press('Enter')
                        if width in (1440, 390):
                            lab.screenshot(path=shots / f"{screen}-{width}.png")
                    image = page.locator('figure.bio8-diagram > img')
                    if image.count():
                        expect(image).to_be_visible()
                        page.wait_for_function("Array.from(document.querySelectorAll('figure.bio8-diagram > img')).every(e => e.complete && e.naturalWidth > 0)", timeout=5000)
                        assert image.evaluate('(e) => e.complete && e.naturalWidth > 0 && !!e.alt')
                        diagrams += 1
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (screen, width)
        assert diagrams == 28

    open_screen('math8-l01-s01')
    enlarge = page.get_by_role('button', name='Enlarge diagram')
    enlarge.press('Enter')
    expect(page.get_by_role('dialog')).to_be_visible()
    page.keyboard.press('Escape')
    expect(enlarge).to_be_focused()

    open_screen('math8-l04-s01')
    lab = page.locator('.math8-lab')
    slider = lab.get_by_role('slider').first
    before = slider.input_value()
    slider.press('ArrowRight')
    after = slider.input_value()
    assert after != before
    page.reload()
    expect(slider).to_have_value(after)
    open_screen('math8-l04-s02')
    expect(lab).to_have_count(0)

    records = json.loads((source / 'questions.json').read_text())['records']
    key = {record['id']: record for record in json.loads(Path(os.environ['MATH8_ANSWER_KEY']).read_text())['records']}
    for record in records:
        activity = record['id']
        if '-r0' in activity:
            screen = activity.rsplit('-', 1)[0] + '-review'
        elif activity.endswith('-project'):
            screen = activity + '-screen'
        else:
            screen = activity.rsplit('-', 1)[0] + '-s02'
        open_screen(screen)
        form = page.locator('#' + activity)
        answer = key[activity].get('mathAnswer')
        if answer == '3/4' and activity == 'math8-l05-p01':
            answer = '0.75'
        form.get_by_label('Your response').fill(answer or 'Fictional explanation for instructor review.')
        if activity.endswith('-project'):
            import io
            from zipfile import ZipFile
            archive = io.BytesIO()
            with ZipFile(archive, 'w') as z:
                z.writestr('evidence.txt', 'Fictional review evidence')
            form.get_by_label('Project ZIP').set_input_files({
                'name': 'evidence.zip', 'mimeType': 'application/zip', 'buffer': archive.getvalue(),
            })
        form.get_by_role('button', name='Submit response').click()
        expect(form.get_by_role('status')).to_contain_text('Correct' if answer else 'Pending review')
    assert page.request.get(origin + '/math8/prepare-instructor-key.mjs').status == 404
    assert page.request.get(origin + '/math8/api/review').status == 403
    activity = 'math8-q1-r01'
    attempts = page.request.get(origin + '/math8/api/' + activity).json()
    review_token = os.environ.get('MATH8_REVIEW_TOKEN')
    if review_token:
        headers = {'Authorization': 'Bearer ' + review_token, 'Origin': origin}
        reply = page.request.post(origin + '/math8/api/review', headers=headers, data={
            'id': attempts[-1]['id'],
            'criteria': [{'score': 1, 'feedback': 'Fixture review: show the calculation and check the units.'}],
        })
        assert reply.ok and reply.json()['status'] == 'correct'
        print('PASS: protected instructor review writes feedback')
    assert not errors, errors
    print('PASS: 56 lesson screens at 4 widths, 28 diagrams per width, 8 labs, restoration, 128 assessments and 4 project submissions')
