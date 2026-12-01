// @name        Layer Organizer
// @version     1.0.0
// @description Batch-fix generic layer names (Rectangle, Text, Frame) using content,
//              type, and position — makes the layers panel actually usable.
// @permissions read, write
// @author      more

const GENERIC = /^(rectangle|rect|text|frame|ellipse|button|shape|group|component|input|form)$/i;

/** Compute suggest name. */
function suggestName(el) {
  if (el.text && el.text.trim()) return el.text.trim().slice(0, 40);
  if (el.label && !GENERIC.test(el.label.trim())) return el.label;
  if (el.placeholder) return el.placeholder.slice(0, 36);
  if (el.formName) return 'Form: ' + el.formName;
  if (el.type === 'form-input') return (el.inputType || 'input') + ' field';
  if (el.type === 'form-button') return (el.buttonType || 'button') + ': ' + (el.label || 'Button');
  if (el.type === 'form-container') return el.formName ? 'Form ' + el.formName : 'Form';
  if (el.type === 'form-textarea') return 'Textarea';
  if (el.type === 'form-select') return 'Select';
  if (el.type === 'form-checkbox') return el.label || 'Checkbox';
  const typeNames = {
    rect: 'Shape', text: 'Text', frame: 'Section', ellipse: 'Circle',
    line: 'Line', image: 'Image', component: 'Component',
  };
  return typeNames[el.type] || el.type || 'Layer';
}

/** Compute run. */
async function run(more) {
  const els = await more.getElements();
  let renamed = 0;
  const used = new Set();

  for (const el of els) {
    const current = (el.label || '').trim();
    if (current && !GENERIC.test(current) && current !== 'Button') continue;

    let name = suggestName(el);
    let base = name;
    let n = 2;
    while (used.has(name.toLowerCase())) {
      name = base + ' ' + n++;
    }
    used.add(name.toLowerCase());

    if (name !== current) {
      await more.updateElement(el.id, { label: name });
      renamed++;
    }
  }

  more.notify(renamed ? `✓ Renamed ${renamed} layer(s)` : 'Layers already look good');
}

run(more);
