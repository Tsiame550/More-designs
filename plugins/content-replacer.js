// @name        Content Replacer
// @version     1.0.0
// @description Find and replace text across all text layers, form labels, placeholders,
//              and button labels — swap lorem ipsum for real copy in one pass.
// @permissions read, write, ui
// @author      more

const UI = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;font-size:12px;color:#111;height:100vh;display:flex;flex-direction:column;background:#fff}
.hdr{padding:12px 14px;border-bottom:1px solid #e5e7eb}.hdr h2{font-size:13px;font-weight:600}
.field{padding:10px 14px;display:flex;flex-direction:column;gap:4px}.field label{font-size:10px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:.05em}
.field input,.field textarea{border:1px solid #d1d5db;border-radius:6px;padding:7px 9px;font-size:12px;font-family:inherit}
.field textarea{min-height:52px;resize:vertical}
.opts{padding:0 14px 8px;display:flex;flex-direction:column;gap:6px;font-size:11px;color:#374151}
.btn{margin:8px 14px 12px;padding:9px;background:#4f46e5;color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer}
#result{padding:0 14px 12px;font-size:11px;color:#047857;min-height:18px}
</style></head><body>
<div class="hdr"><h2>Content Replacer</h2></div>
<div class="field"><label>Find</label><input id="find" placeholder="Lorem ipsum"/></div>
<div class="field"><label>Replace with</label><textarea id="replace" placeholder="Your product copy"></textarea></div>
<div class="opts">
<label><input type="checkbox" id="labels" checked/> Form labels & button text</label>
<label><input type="checkbox" id="placeholders" checked/> Placeholders</label>
<label><input type="checkbox" id="text" checked/> Text layers</label>
<label><input type="checkbox" id="case"/> Match case</label>
</div>
<button class="btn" id="run">Replace all</button>
<div id="result"></div>
<script>
document.getElementById('run').onclick=()=>{
  parent.postMessage({type:'replace',find:document.getElementById('find').value,replace:document.getElementById('replace').value,
    labels:document.getElementById('labels').checked,placeholders:document.getElementById('placeholders').checked,
    text:document.getElementById('text').checked,matchCase:document.getElementById('case').checked},'*');
};
window.addEventListener('message',e=>{if(e.data&&e.data.type==='done')document.getElementById('result').textContent='Updated '+e.data.count+' element(s)';});
<\/script></body></html>`;

/** Replace in. Returns the transformed text. */
function replaceIn(str, find, rep, matchCase) {
  if (!str || !find) return str;
  if (matchCase) return str.split(find).join(rep);
  const re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return str.replace(re, rep);
}

more.ui.onmessage = /** Compute more.ui.onmessage. */ async (msg) => {
  if (msg.type !== 'replace' || !msg.find) {
    more.notify('Enter text to find', { error: true });
    return;
  }
  const els = await more.getElements();
  let count = 0;
  for (const el of els) {
    const patch = {};
    if (msg.text && el.type === 'text' && el.text) {
      const next = replaceIn(el.text, msg.find, msg.replace, msg.matchCase);
      if (next !== el.text) { patch.text = next; }
    }
    if (msg.labels) {
      ['label', 'text', 'message'].forEach(/** Update patch.k from the current entry. */ k => {
        if (el[k]) {
          const next = replaceIn(el[k], msg.find, msg.replace, msg.matchCase);
          if (next !== el[k]) patch[k] = next;
        }
      });
    }
    if (msg.placeholders && el.placeholder) {
      const next = replaceIn(el.placeholder, msg.find, msg.replace, msg.matchCase);
      if (next !== el.placeholder) patch.placeholder = next;
    }
    if (Object.keys(patch).length) {
      await more.updateElement(el.id, patch);
      count++;
    }
  }
  more.ui.postMessage({ type: 'done', count });
  more.notify(count ? `✓ Replaced in ${count} element(s)` : 'No matches found');
};

more.ui.show(UI, { width: 300, height: 380 });
