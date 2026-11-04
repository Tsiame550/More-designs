// @name        Color Tokens
// @version     1.0.0
// @description Extract unique fills and text colors from the canvas and promote them
//              to design variables — one click to build a token palette.
// @permissions read, write, ui
// @author      more

/** Collect colors. Returns the result of sort.slice. */
function collectColors(elements) {
  const colors = new Map();
  const add = /** Add hex and source. */ (hex, source) => {
    if (!hex || typeof hex !== 'string') return;
    if (hex === 'transparent' || hex.startsWith('rgba(0,0,0,0)')) return;
    if (!/^#([0-9a-fA-F]{3,8})$/.test(hex) && !hex.startsWith('rgb')) return;
    const key = hex.toLowerCase();
    if (!colors.has(key)) colors.set(key, { hex: key, count: 0, sources: new Set() });
    const c = colors.get(key);
    c.count++;
    c.sources.add(source);
  };

  (Array.isArray(elements) ? elements : Object.values(elements || {})).forEach(/** Apply add to this entry. */ el => {
    add(el.fill, el.label || el.type);
    add(el.textColor, (el.label || 'text') + ' text');
    add(el.borderColor, (el.label || 'el') + ' border');
    add(el.color, (el.label || 'btn') + ' color');
  });

  return [...colors.values()].sort(/** Compare b.count with a.count. */ (a, b) => b.count - a.count).slice(0, 24);
}

/** Compute slug. */
function slug(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'color';
}

const UI = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;font-size:12px;color:#111;height:100vh;display:flex;flex-direction:column;background:#fff}
.hdr{padding:12px 14px;border-bottom:1px solid #e5e7eb} .hdr h2{font-size:13px;font-weight:600}.hdr p{font-size:11px;color:#6b7280;margin-top:3px}
.list{flex:1;overflow-y:auto;padding:8px}
.row{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;cursor:pointer;border:1px solid transparent}
.row:hover{background:#f9fafb;border-color:#e5e7eb}
.swatch{width:28px;height:28px;border-radius:6px;border:1px solid rgba(0,0,0,0.08);flex-shrink:0}
.meta{flex:1;min-width:0}.hex{font-family:ui-monospace,monospace;font-size:11px;font-weight:600}
.sub{font-size:10px;color:#9ca3af;margin-top:1px}
.btn{margin:10px 14px;padding:9px;background:#4f46e5;color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer}
.btn:disabled{opacity:0.4;cursor:not-allowed}
.empty{padding:24px;text-align:center;color:#6b7280;font-size:12px}
</style></head><body>
<div class="hdr"><h2>Color Tokens</h2><p>Promote canvas colors to design variables</p></div>
<div class="list" id="list"><div class="empty">Scanning…</div></div>
<button class="btn" id="create" disabled>Create variables for all</button>
<script>
let colors=[];
function render(){const list=document.getElementById('list');if(!colors.length){list.innerHTML='<div class="empty">No solid colors found on canvas.</div>';document.getElementById('create').disabled=true;return;}
list.innerHTML=colors.map((c,i)=>'<div class="row"><div class="swatch" style="background:'+c.hex+'"></div><div class="meta"><div class="hex">'+c.hex+'</div><div class="sub">'+c.count+' use(s)</div></div></div>').join('');
document.getElementById('create').disabled=false;}
document.getElementById('create').onclick=()=>parent.postMessage({type:'create-all',colors},'*');
window.addEventListener('message',e=>{if(e.data&&e.data.type==='colors'){colors=e.data.colors;render();}});
window.__moreUI.postMessage({action:'scan'});
<\/script></body></html>`;

more.ui.onmessage = /** Compute more.ui.onmessage. */ async (msg) => {
  if (msg.action === 'scan') {
    const colors = collectColors(await more.getElements());
    more.ui.postMessage({ type: 'colors', colors });
    more.notify(colors.length ? `Found ${colors.length} color(s)` : 'No colors to tokenize');
  }
  if (msg.type === 'create-all' && msg.colors) {
    let n = 0;
    const existing = await more.getVariables();
    const used = new Set((existing || []).map(/** Select v.name. */ v => v.name));
    for (const c of msg.colors) {
      let name = 'color/' + slug(c.hex.replace('#', ''));
      let i = 2;
      while (used.has(name)) { name = 'color/' + slug(c.hex.replace('#', '')) + '-' + i++; }
      used.add(name);
      await more.addVariable({ name, type: 'color', modes: { Default: c.hex } });
      n++;
    }
    more.notify(`✓ Created ${n} color variable(s)`);
  }
};

more.ui.show(UI, { width: 300, height: 440 });
