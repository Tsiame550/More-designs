// @name        Contrast Guard
// @version     1.0.0
// @description WCAG contrast audit for text on fills — flags AA failures and suggests
//              whether to darken text or lighten backgrounds.
// @permissions read, ui
// @author      more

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

/** Compute contrast. */
function contrast(a, b) {
  const ra = hexToRgb(a), rb = hexToRgb(b);
  if (!ra || !rb) return null;
  const l1 = luminance(ra), l2 = luminance(rb);
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/** Compute audit. Returns issues. */
function audit(elements) {
  const issues = [];
  (Array.isArray(elements) ? elements : Object.values(elements || {})).forEach(/** Apply contrast and ratio.toFixed to this entry. */ el => {
    const fg = el.textColor || el.color;
    const bg = el.fill;
    if (!fg || !bg || bg === 'transparent') return;
    const ratio = contrast(fg, bg);
    if (ratio === null) return;
    const lbl = el.label || el.id;
    const level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'FAIL';
    if (level === 'FAIL') {
      issues.push({
        id: el.id,
        label: lbl,
        ratio: ratio.toFixed(2),
        fg, bg,
        tip: ratio < 3 ? 'Use #111827 on light fills or #F9FAFB on dark fills.' : 'Increase contrast slightly for AA.',
      });
    } else if (level === 'AA' && el.type === 'text' && (el.fontSize || 16) >= 18) {
      // large text OK at 3:1 — skip
    }
  });
  return issues;
}

const UI = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;font-size:12px;color:#111;height:100vh;display:flex;flex-direction:column}
.hdr{padding:12px 14px;border-bottom:1px solid #e5e7eb;background:#fafafa}.hdr h2{font-size:13px;font-weight:600}
.list{flex:1;overflow-y:auto;padding:6px 0}
.item{padding:8px 12px;border-left:3px solid #ef4444;margin:0 0 1px 8px;cursor:pointer}
.item:hover{background:#fef2f2}.ratio{font-weight:700;color:#b91c1c;font-size:11px}
.msg{font-size:11px;color:#374151;margin-top:2px}.tip{font-size:10px;color:#7c3aed;margin-top:3px}
.ok{padding:32px;text-align:center;color:#047857;font-size:13px}
</style></head><body>
<div class="hdr"><h2>Contrast Guard</h2><p style="font-size:11px;color:#6b7280;margin-top:3px">WCAG AA requires 4.5:1 for body text</p></div>
<div class="list" id="list"></div>
<script>
window.addEventListener('message',e=>{const d=e.data;if(!d||!d.__moreToUI)return;const m=d.__moreToUI;if(m.type!=='issues')return;
const list=document.getElementById('list');if(!m.issues.length){list.innerHTML='<div class="ok">✓ All checked pairs pass AA</div>';return;}
list.innerHTML=m.issues.map(i=>'<div class="item" data-id="'+i.id+'"><div class="ratio">'+i.ratio+':1 — '+i.label+'</div><div class="msg">'+i.fg+' on '+i.bg+'</div><div class="tip">'+i.tip+'</div></div>').join('');
list.querySelectorAll('.item').forEach(n=>n.onclick=()=>window.__moreUI.postMessage({action:'select',id:n.dataset.id}));});
window.__moreUI.postMessage({action:'run'});
<\/script></body></html>`;

more.ui.onmessage = /** Compute more.ui.onmessage. */ async (msg) => {
  if (msg.action === 'run') {
    const issues = audit(await more.getElements());
    more.ui.postMessage({ type: 'issues', issues });
    more.notify(issues.length ? `${issues.length} contrast issue(s)` : '✓ Contrast Guard: all clear');
  }
  if (msg.action === 'select' && msg.id) {
    await more.selectElement(msg.id);
    await more.viewport.scrollToNode(msg.id);
  }
};

more.ui.show(UI, { width: 320, height: 400 });
