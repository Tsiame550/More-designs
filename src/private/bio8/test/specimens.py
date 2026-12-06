import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=browser.new_page()
 for grade in [8,9]:
  base=f'http://localhost:3042/courses#course/bio{grade}/'
  mappings=json.loads(Path(f'src/private/bio{grade}/assets/specimens/placement.json').read_text())
  for width in [320,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900})
   for screen, specimens in mappings.items():
    page.goto(base+screen)
    photos=page.locator('.biology-specimen picture img')
    expect(photos).to_have_count(len(specimens))
    for image, entry in zip(photos.all(),specimens):
     image.scroll_into_view_if_needed()
     assert image.evaluate('async e => {await e.decode();return /\\.webp$/.test(e.currentSrc)}')
     assert image.get_attribute('alt')==entry['alt']
     expect(page.get_by_text(entry['question'],exact=False).first).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (screen,width)
    if width in [390,1440]:
     photos.first.locator('../..').screenshot(path=f'docs/education/biology-specimens-screenshots/{screen}-{width}.png')
  open_button=page.locator('.biology-specimen').first.get_by_role('button',name='Enlarge diagram')
  open_button.press('Enter')
  expect(page.get_by_role('dialog')).to_be_visible()
  page.keyboard.press('Escape')
  expect(open_button).to_be_focused()
  page.emulate_media(media='print')
  page.wait_for_function("document.querySelector('.biology-specimen picture img').currentSrc.endsWith('.png')", timeout=3000)
  assert photos.first.evaluate('async e=>{await e.decode();return e.currentSrc.endsWith(".png")}')
  page.emulate_media(media='screen')
  print(f'Grade {grade}: {len(mappings)} screens, four widths, keyboard enlargement and print PNG passed')
