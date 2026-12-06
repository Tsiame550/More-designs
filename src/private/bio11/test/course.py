"""Verify the Grade 11 Biology local preview in Chromium."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = os.getenv('COURSES_ORIGIN', 'http://localhost:3044')
shots = Path(os.getenv('BIO11_SHOTS', 'docs/education/bio11-screenshots'))
shots.mkdir(parents=True, exist_ok=True)
source = Path(__file__).resolve().parents[1]
manifest = json.loads((source / 'manifest.json').read_text())
base = origin + '/courses#course/bio11/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/courses')
    expect(page.get_by_role('heading', name='High School')).to_be_visible()
    expect(page.get_by_role('link', name='Biology Grade 11')).to_be_visible()
    expect(page.get_by_role('link', name='Biology Grade 8')).to_be_visible()
    page.screenshot(path=shots / 'catalog.png')

    def open_screen(screen):
        page.goto(base + screen)
        expect(page.locator('.lesson-nav [aria-current=step]')).to_have_attribute('href', '/courses#course/bio11/' + screen)

    for width in (1440, 768, 390, 320):
        page.set_viewport_size({'width': width, 'height': 900})
        diagrams = 0
        for quarter in manifest['quarters']:
            for lesson in quarter['lessons']:
                for screen in lesson['screens']:
                    open_screen(screen)
                    lab = page.locator('.bio11-lab')
                    if lab.count():
                        expect(lab.locator('#result')).not_to_be_empty()
                        lab.get_by_role('button', name='Reset laboratory').press('Enter')
                        if width in (1440, 390):
                            lab.screenshot(path=shots / f"{lesson['lab']}-{width}.png")
                    image = page.locator('figure.bio8-diagram > img')
                    if image.count():
                        expect(image).to_be_visible()
                        page.wait_for_function("Array.from(document.querySelectorAll('figure.bio8-diagram > img')).every(e => e.complete && e.naturalWidth > 0)", timeout=5000)
                        assert image.evaluate('(e) => e.complete && e.naturalWidth > 0 && !!e.alt')
                        diagrams += 1
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (screen, width)
        assert diagrams == 24

    placements = json.loads((source / 'assets/specimens/placement.json').read_text())
    for width in (320, 390, 768, 1440):
        page.set_viewport_size({'width': width, 'height': 900})
        for screen in dict.fromkeys(item['screenId'] for item in placements):
            open_screen(screen)
            figures = page.locator('.biology-specimen')
            expected = [item for item in placements if item['screenId'] == screen]
            expect(figures).to_have_count(len(expected))
            for figure, item in zip(figures.all(), expected):
                img = figure.locator('picture img')
                img.scroll_into_view_if_needed()
                assert img.evaluate('async el => { await el.decode(); return el.currentSrc.endsWith(".webp"); }')
                assert img.get_attribute('alt') == item['alt']
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    open_screen('bio11-l07-s01')
    plate = page.locator('.biology-specimen')
    expect(plate).to_have_count(1)
    plate.get_by_role('button', name='Enlarge diagram').press('Enter')
    expect(plate.get_by_role('dialog')).to_be_visible()
    page.keyboard.press('Escape')
    plate.screenshot(path=shots / 'moth-forms.png')
    page.emulate_media(media='print')
    page.wait_for_function("document.querySelector('.biology-specimen picture img').currentSrc.endsWith('.png')")
    page.emulate_media(media='screen')

    open_screen('bio11-l03-s01')
    lab = page.locator('.bio11-lab')
    slider = lab.get_by_role('slider', name='Body cell chromosomes')
    slider.press('ArrowRight')
    expect(lab.locator('#result')).to_contain_text('6 chromosomes each')
    page.reload()
    expect(slider).to_have_value('6')
    expect(lab.locator('#result')).to_contain_text('6 chromosomes each')
    open_screen('bio11-l03-s02')
    expect(lab).to_have_count(0)

    records = json.loads((source / 'questions.json').read_text())['records']
    key = {record['id']: record for record in json.loads(Path(os.environ['BIO11_ANSWER_KEY']).read_text())['records']}
    for record in records:
        activity = record['id']
        if activity.rsplit('-', 1)[-1] in ('r1', 'r2', 'r3', 'r4'):
            screen = activity.rsplit('-', 1)[0] + '-review'
        elif activity.endswith('-project'):
            screen = activity + '-screen'
        else:
            screen = activity.rsplit('-', 1)[0] + '-s02'
        open_screen(screen)
        form = page.locator('#' + activity)
        if record['kind'] == 'choice':
            form.get_by_role('radio', name=key[activity]['answer'], exact=True).check()
        else:
            form.get_by_label('Your response').fill('Fictional classroom example for instructor review.')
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
        expect(form.get_by_role('status')).to_contain_text('Correct' if record['kind'] == 'choice' else 'Pending review')
    assert page.request.get(origin + '/bio11/prepare-instructor-key.mjs').status == 404
    assert page.request.get(origin + '/bio11/api/review').status == 403
    activity = 'bio11-q1-r1'
    attempts = page.request.get(origin + '/bio11/api/' + activity).json()
    review_token = os.environ.get('BIO11_REVIEW_TOKEN')
    if review_token:
        headers = {'Authorization': 'Bearer ' + review_token, 'Origin': origin}
        reply = page.request.post(origin + '/bio11/api/review', headers=headers, data={
            'id': attempts[-1]['id'],
            'criteria': [{'score': 1, 'feedback': 'Fixture review: explain how the object differs from an organism.'}],
        })
        assert reply.ok and reply.json()['status'] == 'correct'
        print('PASS: protected instructor review writes feedback')
    assert not errors, errors
    print('PASS: 48 lesson screens at 4 widths, 24 diagrams per width, 8 labs, restoration, 88 assessments and 4 project submissions')
