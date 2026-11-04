// @name        Responsive Frames
// @version     1.0.0
// @description Spawn mobile (375), tablet (768), and desktop (1440) frames side by side
//              — start responsive layouts without guessing breakpoints.
// @permissions read, write
// @author      more

const BREAKPOINTS = [
  { name: 'Mobile',  width: 375,  height: 812, fill: '#FAFAFA' },
  { name: 'Tablet',  width: 768,  height: 1024, fill: '#F5F5F5' },
  { name: 'Desktop', width: 1440, height: 900,  fill: '#FFFFFF' },
];

/** Compute run. */
async function run(more) {
  const gap = 48;
  let x = 80;
  const y = 80;
  const ids = [];

  for (const bp of BREAKPOINTS) {
    const frame = await more.createFrame({
      label: bp.name + ' — ' + bp.width,
      x, y,
      width: bp.width,
      height: bp.height,
      fill: bp.fill,
      borderRadius: 0,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      clipContent: true,
    });
    if (frame && frame.id) ids.push(frame.id);

    await more.createText({
      label: bp.name + ' label',
      x: x + 16,
      y: y - 28,
      width: 200,
      height: 24,
      text: bp.name + ' (' + bp.width + 'px)',
      fontSize: 13,
      fontWeight: 600,
      textColor: '#374151',
      fill: 'transparent',
    });

    x += bp.width + gap;
  }

  if (ids.length) await more.setSelection(ids);
  more.notify('✓ Created mobile, tablet & desktop frames');
}

run(more);
