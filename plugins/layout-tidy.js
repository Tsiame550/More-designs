// @name        Layout Tidy
// @version     1.0.0
// @description Align and evenly distribute selected elements — left/center/right/top/
//              middle/bottom plus horizontal & vertical spacing in one click.
// @permissions read, write, ui
// @author      more

const manifest = {
  name: 'Layout Tidy',
  menu: [
    { name: 'Align left',           command: 'align-left' },
    { name: 'Align center H',       command: 'align-center-h' },
    { name: 'Align right',          command: 'align-right' },
    { name: 'Align top',            command: 'align-top' },
    { name: 'Align middle V',       command: 'align-middle-v' },
    { name: 'Align bottom',         command: 'align-bottom' },
    { name: 'Distribute H',         command: 'distribute-h' },
    { name: 'Distribute V',         command: 'distribute-v' },
  ],
};

function getSelection(more) {
  return more.getSelection().then(sel => (sel && sel.length >= 2) ? sel : null);
}

function bounds(els) {
  const xs = els.map(e => e.x);
  const ys = els.map(e => e.y);
  const x2 = els.map(e => e.x + (e.width || 0));
  const y2 = els.map(e => e.y + (e.height || 0));
  return {
    left: Math.min(...xs), top: Math.min(...ys),
    right: Math.max(...x2), bottom: Math.max(...y2),
    centerX: (Math.min(...xs) + Math.max(...x2)) / 2,
    centerY: (Math.min(...ys) + Math.max(...y2)) / 2,
  };
}

async function align(more, mode) {
  const sel = await getSelection(more);
  if (!sel) { more.notify('Select 2+ elements first', { error: true }); return; }
  const b = bounds(sel);
  for (const el of sel) {
    const w = el.width || 0;
    const h = el.height || 0;
    const patch = {};
    if (mode === 'left') patch.x = b.left;
    if (mode === 'right') patch.x = b.right - w;
    if (mode === 'center-h') patch.x = Math.round(b.centerX - w / 2);
    if (mode === 'top') patch.y = b.top;
    if (mode === 'bottom') patch.y = b.bottom - h;
    if (mode === 'middle-v') patch.y = Math.round(b.centerY - h / 2);
    if (Object.keys(patch).length) await more.updateElement(el.id, patch);
  }
  more.notify('✓ Aligned ' + sel.length + ' elements');
}

async function distribute(more, axis) {
  const sel = await getSelection(more);
  if (!sel || sel.length < 3) { more.notify('Select 3+ elements to distribute', { error: true }); return; }
  const key = axis === 'h' ? 'x' : 'y';
  const sizeKey = axis === 'h' ? 'width' : 'height';
  const sorted = [...sel].sort((a, b) => a[key] - b[key]);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const span = (last[key] + (last[sizeKey] || 0)) - first[key];
  const totalSize = sorted.reduce((s, e) => s + (e[sizeKey] || 0), 0);
  const gap = (span - totalSize) / (sorted.length - 1);
  let pos = first[key];
  for (const el of sorted) {
    await more.updateElement(el.id, { [key]: Math.round(pos) });
    pos += (el[sizeKey] || 0) + gap;
  }
  more.notify('✓ Distributed ' + sel.length + ' elements');
}

exports.__commands = {
  'align-left':      s => align(s, 'left'),
  'align-center-h':  s => align(s, 'center-h'),
  'align-right':     s => align(s, 'right'),
  'align-top':       s => align(s, 'top'),
  'align-middle-v':  s => align(s, 'middle-v'),
  'align-bottom':    s => align(s, 'bottom'),
  'distribute-h':    s => distribute(s, 'h'),
  'distribute-v':    s => distribute(s, 'v'),
};
