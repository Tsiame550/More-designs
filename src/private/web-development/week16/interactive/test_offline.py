from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page();errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<main id="labs"></main>');page.add_style_tag(content=(p/'style.css').read_text());page.add_script_tag(content=(p/'week16.js').read_text());page.add_script_tag(content=(p/'preview.js').read_text())
 a=page.locator('#I01');a.get_by_label('Inspect module').select_option('Repository');assert 'Used by: Dashboard' in a.inner_text();a.get_by_label('Couple summary directly to repository').check();assert 'Used by: Dashboard, Components' in a.inner_text();a.get_by_role('button',name='Reset experiment').click();assert a.get_by_label('Inspect module').input_value()=='Dashboard'
 a=page.locator('#I02');a.get_by_role('button',name='Run behavior test').click();assert a.get_by_role('status').inner_text().startswith('PASS');a.get_by_label('Rename list CSS class').check();a.get_by_role('button',name='Run behavior test').click();assert a.get_by_role('status').inner_text().startswith('PASS');a.get_by_role('button',name='Run brittle test').click();assert a.get_by_role('status').inner_text().startswith('FAIL');a.get_by_label('Break the filter').check();a.get_by_role('button',name='Run behavior test').click();assert a.get_by_role('status').inner_text().startswith('FAIL')
 a=page.locator('#I03');
 for size in ['100','1000','10000']:
  a.get_by_label('Records').select_option(size);a.get_by_role('button',name='Run five actions').click();t=a.get_by_role('status').inner_text();assert 'Calculation calls: 5' in t;a.get_by_label('Reuse last calculation').check();a.get_by_role('button',name='Run five actions').click();u=a.get_by_role('status').inner_text();assert 'Calculation calls: 3' in u and t.splitlines()[1]==u.splitlines()[1];a.get_by_label('Reuse last calculation').uncheck()
 a.get_by_role('button',name='Compare five trials').click();assert 'Medians:' in a.get_by_role('status').inner_text()
 a=page.locator('#I04');a.get_by_role('button',name='Inspect semantics').click();assert 'Native button: false' in a.inner_text();a.get_by_label('Use repaired controls').check();a.get_by_role('searchbox',name='Search tasks').fill('draft');a.get_by_role('button',name='Clear search').focus();page.keyboard.press('Enter');assert a.get_by_role('searchbox').input_value()=='' and a.get_by_role('status').inner_text()=='Activations: 1';page.keyboard.press('Space');assert a.get_by_role('status').inner_text()=='Activations: 2';a.get_by_role('button',name='Inspect semantics').click();assert 'Native button: true' in a.inner_text()
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
 assert page.evaluate('''()=>{let h=document.createElement('div');document.body.append(h);let m=WebWeek16.mount(h,'I03',{initialState:{size:10000,cached:true}});let ok=m.getState().cached&&m.getState().size===10000;m.reset();ok=ok&&m.getState().size===1000;m.destroy();ok=ok&&h.children.length===0;h.remove();return ok;}''')
 assert not errors,errors;b.close()
 print('PASS: four browser labs; dependency changes, test failures, equal outputs at three sizes, keyboard activation, four widths, reset/restore/destroy.')
