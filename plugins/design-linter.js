// @name        Design Linter
// @version     1.0.0
// @description Audits your canvas for design issues: inconsistent typography,
//              missing labels, low-contrast fills, overlapping elements,
//              unlabelled frames, and more. Shows a filterable UI report panel.
// @permissions read, ui
// @author      more

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Compute hex to rgb. Returns an object containing r, g, b. */
function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return null;
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map(/** Combine c and c. */ c => c + c).join('');
  if (hex.length !== 6) return null;
  const n = parseInt(hex, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Compute luminance. */
function luminance({ r, g, b }) {
  const c = [r, g, b].map(/** Choose the value for the matching condition. */ v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Compute contrast ratio. */
function contrastRatio(hex1, hex2) {
  const a = hexToRgb(hex1), b = hexToRgb(hex2);
  if (!a || !b) return null;
  const l1 = luminance(a), l2 = luminance(b);
  const bright = Math.max(l1, l2), dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

/** Compute overlaps. */
function overlaps(a, b) {
  return (
    a.x < b.x + b.width  &&
    a.x + a.width  > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

// ── Lint rules ────────────────────────────────────────────────────────────────

/** Compute lint. Returns issues. */
function lint(elements) {
  const els = Object.values(elements);
  const issues = [];
  let id = 0;
  const push = /** Push severity and category and element id and label and message and suggestion. Returns the result of issues.push. */ (severity, category, elementId, label, message, suggestion) =>
    issues.push({ id: ++id, severity, category, elementId, label, message, suggestion });

  // 1. Collect font sizes used on text elements
  const fontSizes = els
    .filter(/** Check e.type against text and select e.font size. */ e => e.type === 'text' && e.fontSize)
    .map(/** Select e.font size. */ e => e.fontSize);

  const uniqueSizes = [...new Set(fontSizes)].sort(/** Compare a with b. */ (a, b) => a - b);
  if (uniqueSizes.length > 6) {
    push(
      'warning', 'Typography', null, 'Canvas',
      `${uniqueSizes.length} distinct font sizes detected: ${uniqueSizes.slice(0, 8).join(', ')}${uniqueSizes.length > 8 ? '…' : ''}`,
      'Limit to a type scale of 4–6 sizes for visual consistency.'
    );
  }

  // 2. Per-element checks
  const rects = els.filter(/** Complete els.filter; run includes. */ e =>
    ['rect', 'frame', 'ellipse', 'polygon'].includes(e.type) &&
    typeof e.x === 'number' && typeof e.width === 'number'
  );

  for (const el of els) {
    const lbl = el.label || el.id || '(unnamed)';

    // Missing label
    if (!el.label || el.label.trim() === '') {
      push('info', 'Naming', el.id, lbl,
        `Element has no label (id: ${el.id}).`,
        'Give every element a descriptive label for clarity in the layers panel.');
    }

    // Zero-size elements
    if ((el.width !== undefined && el.width <= 0) || (el.height !== undefined && el.height <= 0)) {
      push('error', 'Layout', el.id, lbl,
        `"${lbl}" has zero or negative dimensions (${el.width}×${el.height}).`,
        'Elements with 0 width/height are invisible. Delete or resize them.');
    }

    // Opacity zero
    if (el.opacity !== undefined && el.opacity === 0) {
      push('warning', 'Visibility', el.id, lbl,
        `"${lbl}" has 0% opacity and is invisible.`,
        'Delete it or set opacity > 0 if it should be visible.');
    }

    // Text: empty content
    if (el.type === 'text' && (!el.text || el.text.trim() === '')) {
      push('warning', 'Content', el.id, lbl,
        `Text element "${lbl}" has no content.`,
        'Add placeholder text or delete the element.');
    }

    // Text: very small font
    if (el.type === 'text' && el.fontSize && el.fontSize < 10) {
      push('warning', 'Typography', el.id, lbl,
        `"${lbl}" uses a very small font size (${el.fontSize}px).`,
        'Text below 10px is typically unreadable. Consider ≥12px for body text.');
    }

    // Low contrast: text color vs fill
    if (el.type === 'text' && el.textColor && el.fill && el.fill !== 'transparent') {
      const ratio = contrastRatio(el.textColor, el.fill);
      if (ratio !== null && ratio < 4.5) {
        push('error', 'Accessibility', el.id, lbl,
          `"${lbl}" has low contrast ratio (${ratio.toFixed(2)}:1) between text and background.`,
          'WCAG AA requires ≥ 4.5:1 for normal text. Darken the text or lighten the background.');
      }
    }

    // Frame with no children
    if (el.type === 'frame' && (!el.children || el.children.length === 0)) {
      push('info', 'Structure', el.id, lbl,
        `Frame "${lbl}" is empty (no children).`,
        'Consider adding content or removing the empty frame.');
    }

    // Unlabelled frame
    if (el.type === 'frame' && (el.label === 'Frame' || el.label === '' || !el.label)) {
      push('info', 'Naming', el.id, lbl,
        `Frame "${lbl}" uses a generic or missing name.`,
        'Name frames after their purpose (e.g. "Hero", "Nav", "Card").');
    }

    // Fully off-canvas (more than 2000px away from origin)
    if (
      typeof el.x === 'number' && typeof el.y === 'number' &&
      (el.x > 5000 || el.y > 5000 || el.x < -2000 || el.y < -2000)
    ) {
      push('warning', 'Layout', el.id, lbl,
        `"${lbl}" is far off-canvas (x:${el.x}, y:${el.y}).`,
        'Elements far off-canvas are invisible to users. Move or delete them.');
    }

    // Missing border radius consistency check skipped (complex) - check massive rotation
    if (el.rotation !== undefined && el.rotation !== 0 && el.rotation % 90 !== 0) {
      push('info', 'Layout', el.id, lbl,
        `"${lbl}" is rotated ${el.rotation}° (non-orthogonal).`,
        'Non-right-angle rotations can be hard to align. Intentional? If not, snap to 0/90/180/270°.');
    }

    // Image elements with no src
    if (el.type === 'image' && (!el.src || el.src.trim() === '')) {
      push('warning', 'Content', el.id, lbl,
        `Image element "${lbl}" has no source.`,
        'Add an image source or replace with a placeholder rect.');
    }
  }

  // 3. Overlapping elements (check pairs, capped at 80 elements for performance)
  const checkable = rects.slice(0, 80);
  for (let i = 0; i < checkable.length; i++) {
    for (let j = i + 1; j < checkable.length; j++) {
      const a = checkable[i], b = checkable[j];
      if (overlaps(a, b)) {
        const lblA = a.label || a.id;
        const lblB = b.label || b.id;
        push('info', 'Layout', a.id,
          `${lblA} / ${lblB}`,
          `"${lblA}" and "${lblB}" overlap.`,
          'Overlapping shapes may be intentional (layering) or a layout bug. Verify placement.');
      }
    }
  }

  // 4. Duplicate labels
  const labelCounts = {};
  for (const el of els) {
    if (el.label) labelCounts[el.label] = (labelCounts[el.label] || 0) + 1;
  }
  for (const [lbl, count] of Object.entries(labelCounts)) {
    if (count > 1 && lbl !== 'Frame' && lbl !== 'Rectangle' && lbl !== 'Text') {
      push('info', 'Naming', null, lbl,
        `Label "${lbl}" is used by ${count} elements.`,
        'Duplicate names make layers hard to identify. Rename for clarity.');
    }
  }

  return issues;
}

// ── UI HTML ───────────────────────────────────────────────────────────────────

const UI_HTML = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: Inter, system-ui, -apple-system, sans-serif;
    font-size: 12px;
    color: #111;
    background: #fff;
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  #toolbar {
    padding: 8px 10px 6px;
    border-bottom: 1px solid #e5e7eb;
    background: #fafafa;
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
  }
  #summary {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .badge {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    border: 1.5px solid transparent;
    transition: opacity 0.15s;
  }
  .badge.active { opacity: 1; }
  .badge.inactive { opacity: 0.4; }
  .badge.error   { background: #fef2f2; color: #b91c1c; border-color: #fca5a5; }
  .badge.warning { background: #fffbeb; color: #b45309; border-color: #fcd34d; }
  .badge.info    { background: #eff6ff; color: #1d4ed8; border-color: #93c5fd; }
  .badge.all     { background: #f3f4f6; color: #374151; border-color: #d1d5db; }
  #filters {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }
  .cat-btn {
    font-size: 10px;
    padding: 2px 7px;
    border-radius: 10px;
    border: 1px solid #d1d5db;
    background: #fff;
    cursor: pointer;
    color: #374151;
    transition: all 0.1s;
  }
  .cat-btn.active {
    background: #7c3aed;
    color: #fff;
    border-color: #7c3aed;
  }
  #list {
    flex: 1;
    overflow-y: auto;
    padding: 6px 0;
  }
  #list:empty::after {
    content: '✓ No issues found!';
    display: block;
    text-align: center;
    padding: 24px;
    color: #6b7280;
    font-size: 13px;
  }
  .issue {
    padding: 7px 10px;
    border-left: 3px solid transparent;
    margin-bottom: 1px;
    cursor: pointer;
    transition: background 0.1s;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .issue:hover { background: #f9fafb; }
  .issue.error   { border-color: #ef4444; }
  .issue.warning { border-color: #f59e0b; }
  .issue.info    { border-color: #3b82f6; }
  .issue-header {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .issue-icon { font-size: 11px; flex-shrink: 0; }
  .issue-label { font-weight: 600; font-size: 11px; color: #111; flex: 1; min-width: 0;
                  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .issue-cat { font-size: 10px; color: #9ca3af; flex-shrink: 0; }
  .issue-msg { font-size: 11px; color: #374151; line-height: 1.4; }
  .issue-tip { font-size: 10px; color: #7c3aed; line-height: 1.4; margin-top: 1px; }
  #footer {
    padding: 6px 10px;
    border-top: 1px solid #e5e7eb;
    background: #fafafa;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }
  #footer span { font-size: 10px; color: #6b7280; }
  #rerun {
    font-size: 11px;
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid #7c3aed;
    background: #7c3aed;
    color: #fff;
    cursor: pointer;
    font-weight: 500;
  }
  #rerun:hover { background: #6d28d9; }
  #loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 32px;
    color: #6b7280;
    font-size: 12px;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner {
    width: 16px; height: 16px;
    border: 2px solid #e5e7eb;
    border-top-color: #7c3aed;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }
</style>
</head>
<body>

<div id="toolbar" style="display:none;">
  <div id="summary"></div>
  <div id="filters"></div>
</div>

<div id="list">
  <div id="loading"><div class="spinner"></div> Running lint checks…</div>
</div>

<div id="footer" style="display:none;">
  <span id="count-label">0 issues</span>
  <button id="rerun">↻ Re-run</button>
</div>

<script>
  let allIssues = [];
  let activeSeverity = 'all';
  let activeCategory = 'all';

  const ICONS = { error: '🔴', warning: '🟡', info: '🔵' };

  function render() {
    const filtered = allIssues.filter(i =>
      (activeSeverity === 'all' || i.severity === activeSeverity) &&
      (activeCategory === 'all' || i.category === activeCategory)
    );

    const list = document.getElementById('list');
    list.innerHTML = '';

    if (filtered.length === 0) {
      // empty — CSS :empty handles the "no issues" message
      return;
    }

    filtered.forEach(issue => {
      const div = document.createElement('div');
      div.className = 'issue ' + issue.severity;
      div.innerHTML =
        '<div class="issue-header">' +
          '<span class="issue-icon">' + (ICONS[issue.severity] || '•') + '</span>' +
          '<span class="issue-label">' + esc(issue.label) + '</span>' +
          '<span class="issue-cat">' + esc(issue.category) + '</span>' +
        '</div>' +
        '<div class="issue-msg">' + esc(issue.message) + '</div>' +
        '<div class="issue-tip">💡 ' + esc(issue.suggestion) + '</div>';

      if (issue.elementId) {
        div.title = 'Click to select element';
        div.addEventListener('click', () => {
          window.__moreUI.postMessage({ action: 'select', id: issue.elementId });
        });
      }

      list.appendChild(div);
    });
  }

  function buildToolbar() {
    const errors   = allIssues.filter(i => i.severity === 'error').length;
    const warnings = allIssues.filter(i => i.severity === 'warning').length;
    const infos    = allIssues.filter(i => i.severity === 'info').length;

    const summary = document.getElementById('summary');
    summary.innerHTML =
      badge('all',     '≡ All', allIssues.length) +
      badge('error',   '🔴 Errors', errors) +
      badge('warning', '🟡 Warnings', warnings) +
      badge('info',    '🔵 Info', infos);

    summary.querySelectorAll('.badge').forEach(b => {
      b.addEventListener('click', () => {
        activeSeverity = b.dataset.sev;
        updateBadges();
        render();
      });
    });

    // Categories
    const cats = ['all', ...new Set(allIssues.map(i => i.category))];
    const filters = document.getElementById('filters');
    filters.innerHTML = cats.map(c =>
      '<button class="cat-btn' + (c === activeCategory ? ' active' : '') + '" data-cat="' + c + '">' +
        (c === 'all' ? 'All categories' : c) +
      '</button>'
    ).join('');

    filters.querySelectorAll('.cat-btn').forEach(b => {
      b.addEventListener('click', () => {
        activeCategory = b.dataset.cat;
        filters.querySelectorAll('.cat-btn').forEach(x => x.classList.toggle('active', x.dataset.cat === activeCategory));
        render();
      });
    });

    updateBadges();
  }

  function badge(sev, label, count) {
    return '<div class="badge ' + sev + '" data-sev="' + sev + '">' + label + ' <strong>' + count + '</strong></div>';
  }

  function updateBadges() {
    document.querySelectorAll('.badge').forEach(b => {
      b.classList.toggle('active',   b.dataset.sev === activeSeverity);
      b.classList.toggle('inactive', b.dataset.sev !== activeSeverity);
    });
  }

  function esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function showResults(issues) {
    allIssues = issues;
    document.getElementById('loading').remove && document.getElementById('loading').remove();

    const toolbar = document.getElementById('toolbar');
    const footer  = document.getElementById('footer');
    toolbar.style.display = '';
    footer.style.display  = '';

    buildToolbar();
    render();

    const total = allIssues.length;
    document.getElementById('count-label').textContent =
      total === 0 ? '✓ No issues' : total + ' issue' + (total !== 1 ? 's' : '') + ' found';
  }

  document.getElementById('rerun').addEventListener('click', () => {
    document.getElementById('toolbar').style.display = 'none';
    document.getElementById('footer').style.display  = 'none';
    document.getElementById('list').innerHTML = '<div id="loading"><div class="spinner"></div> Running lint checks…</div>';
    window.__moreUI.postMessage({ action: 'rerun' });
  });

  // Receive results from plugin worker
  window.addEventListener('message', e => {
    const d = e.data;
    if (!d) return;
    if (d.__moreToUI) {
      const msg = d.__moreToUI;
      if (msg.type === 'results') showResults(msg.issues);
    }
  });

  // Signal to the plugin worker that the UI is mounted and ready
  window.__moreUI.postMessage({ action: 'ready' });
<\/script>
</body>
</html>
`;

// ── Main plugin logic ─────────────────────────────────────────────────────────

// Shared state so rerun can re-push results to UI
let _lastIssues = null;

/** Notify issues. */
function _notify(issues) {
  const errors   = issues.filter(/** Check i.severity against error. */ i => i.severity === 'error').length;
  const warnings = issues.filter(/** Check i.severity against warning. */ i => i.severity === 'warning').length;
  if (errors === 0 && warnings === 0) {
    more.notify('✓ Design Linter: no issues found!');
  } else {
    more.notify(
      `Design Linter: ${errors} error${errors !== 1 ? 's' : ''}, ` +
      `${warnings} warning${warnings !== 1 ? 's' : ''} — see panel.`
    );
  }
}

// Push results to UI, retrying until the iframe acknowledges or 10 attempts pass
/** Push results. */
function _pushResults(issues, attempts) {
  attempts = attempts || 0;
  if (attempts > 10) return;
  more.ui.postMessage({ type: 'results', issues });
  // Retry after 300ms in case iframe wasn't ready yet
  setTimeout(/** Defer more.ui.postMessage until this scheduled callback. */ () => {
    if (_lastIssues === issues) {
      // still the same run — push again just in case
      more.ui.postMessage({ type: 'results', issues });
    }
  }, 300);
}

/** Compute run lint. */
async function runLint() {
  // Run the audit first — no UI dependency
  const elements = await more.getElements();
  const issues   = lint(elements);
  _lastIssues    = issues;
  _notify(issues);
  // Now push to UI (iframe may or may not be ready; retry handles it)
  _pushResults(issues);
}

// Wire up message handler
more.ui.onmessage = /** Compute more.ui.onmessage. */ async (msg) => {
  if (msg.action === 'ready') {
    // UI is mounted — (re)send whatever results we already have
    if (_lastIssues !== null) {
      more.ui.postMessage({ type: 'results', issues: _lastIssues });
    }
  }
  if (msg.action === 'select' && msg.id) {
    await more.selectElement(msg.id);
    await more.viewport.scrollToNode(msg.id);
  }
  if (msg.action === 'rerun') {
    await runLint();
  }
};

// Show panel then run lint (panel loads async, lint runs in parallel — fine)
more.ui.show(UI_HTML, { width: 340, height: 480 });

// Small delay so panel has a head start before we hammer getElements()
setTimeout(/** Defer runLint until this scheduled callback. */ async () => {
  await runLint();
}, 600);