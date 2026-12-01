'use strict';

function rectangle(value) {
  return value && ['x', 'y', 'width', 'height'].every(key =>
    Number.isFinite(value[key]) && Math.abs(value[key]) <= 100000
  ) && value.width > 0 && value.height > 0;
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y;
}

function propose(input) {
  const { width, height, layers, obstacles = [], gap } = input || {};
  if (!rectangle({ x: 0, y: 0, width, height }) ||
      !Array.isArray(layers) || layers.length < 2 || layers.length > 24 ||
      !Array.isArray(obstacles) || obstacles.length > 256 || !obstacles.every(rectangle) ||
      !layers.every(layer => rectangle(layer) && typeof layer.id === 'string' &&
        layer.id.length > 0 && layer.id.length <= 128) ||
      new Set(layers.map(layer => layer.id)).size !== layers.length ||
      !Number.isFinite(gap) || gap < 0 || gap > 1000) {
    throw new Error('Select 2–24 supported layers on one artboard.');
  }

  const reading = [...layers].sort((a, b) => a.y - b.y || a.x - b.x);
  const editorial = [...reading].sort((a, b) => {
    const rank = layer => layer.role === 'heading' ? 0 : layer.role === 'text' ? 1 : 2;
    return rank(a) - rank(b) || (rank(a) === 0 ? (b.fontSize || 0) - (a.fontSize || 0) : 0);
  });

  function place(label, rows, columns = false) {
    let cross = 0;
    const local = [];
    for (const row of rows) {
      let along = 0;
      for (const layer of row) {
        local.push({ ...layer, originalX: layer.x, originalY: layer.y,
          x: columns ? cross : along, y: columns ? along : cross });
        along += (columns ? layer.height : layer.width) + gap;
      }
      cross += Math.max(...row.map(layer => columns ? layer.width : layer.height)) + gap;
    }

    const right = Math.max(...local.map(layer => layer.x + layer.width));
    const bottom = Math.max(...local.map(layer => layer.y + layer.height));
    if (right > width || bottom > height) return null;
    const clamp = (value, max) => Math.max(0, Math.min(max, value));
    const preferredX = local.reduce((sum, layer) => sum + layer.originalX - layer.x, 0) / local.length;
    const preferredY = local.reduce((sum, layer) => sum + layer.originalY - layer.y, 0) / local.length;
    const offsets = (preferred, available) => [...new Set([
      clamp(preferred, available), ...Array.from({ length: 9 }, (_, i) => available * i / 8),
    ])];
    let best = null;
    for (const dx of offsets(preferredX, width - right)) {
      for (const dy of offsets(preferredY, height - bottom)) {
        const positions = local.map(layer => ({ ...layer, x: layer.x + dx, y: layer.y + dy }));
        if (positions.some(layer => obstacles.some(obstacle => overlaps(layer, obstacle)))) continue;
        const score = positions.reduce((sum, layer) =>
          sum + Math.hypot(layer.x - layer.originalX, layer.y - layer.originalY), 0);
        if (!best || score < best.score) {
          best = { label, score, positions: positions.map(({ id, x, y }) => ({ id, x, y })) };
        }
      }
    }
    return best;
  }

  const rows = [];
  for (let i = 0; i < editorial.length; i += 2) rows.push(editorial.slice(i, i + 2));
  const text = editorial.filter(layer => layer.role === 'heading' || layer.role === 'text');
  const visuals = editorial.filter(layer => !text.includes(layer));
  const options = [
    place('Vertical', editorial.map(layer => [layer])),
    place('Horizontal', [[...reading].sort((a, b) => a.x - b.x || a.y - b.y)]),
    text.length && visuals.length ? place('Editorial split', [text, visuals], true) :
      editorial.length > 2 ? place('Grid', rows) : null,
  ].filter(Boolean).sort((a, b) => a.score - b.score);
  return options.map(({ label, positions }) => ({ label, positions }));
}

module.exports = { propose };
