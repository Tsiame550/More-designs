const titles = [
  'Understanding the Web and HTML',
  'CSS and Professional Web Design',
  'JavaScript and Browser Programming',
  'Modern Front-End Engineering',
  'Backend and Database Engineering',
  'Full-Stack Software Development',
];

export const volumes = titles.map((title, volume) => ({
  title,
  weeks: Array.from({ length: 4 }, (_, index) => String(4 * volume + index + 1).padStart(2, '0')),
}));

export function validatePackage(pkg, experimentTypes) {
  const errors = [];
  const ids = new Set();
  function addId(id, kind) {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) errors.push('Missing or duplicate ' + kind + ' ID: ' + id);
    else ids.add(id);
  }
  if (!volumes.some(volume => volume.weeks.includes(pkg.week))) errors.push('Unknown week');
  if (!pkg.version) errors.push('Missing package version');
  function validateBlocks(blocks) {
    for (const block of blocks ?? []) {
      addId(block.id, 'block');
      if (block.type === 'web-experiment' && !experimentTypes.has(block.experiment)) {
        errors.push('Unknown experiment: ' + block.experiment);
      }
    }
  }
  for (const lesson of pkg.lessons ?? []) {
    addId(lesson.id, 'lesson');
    validateBlocks(lesson.blocks);
    for (const screen of lesson.screens ?? []) {
      addId(screen.id, 'screen');
      validateBlocks(screen.blocks);
    }
  }
  return errors;
}
