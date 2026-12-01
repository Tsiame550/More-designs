// @name        Export QA
// @version     1.0.0
// @description Pre-ship checklist: form refs, button semantics, missing labels,
//              and visual-only buttons masquerading as CTAs. Shows a pass/fail report.
// @permissions read, ui
// @author      more

const FORM_TYPES = new Set([
  'form-container', 'form-input', 'form-textarea', 'form-select',
  'form-checkbox', 'form-radio', 'form-button', 'form-validation', 'form-db',
]);

/** Compute audit. Returns an object containing issues, errors, warnings, ready. */
function audit(elements) {
  const els = Array.isArray(elements) ? elements : Object.values(elements || {});
  const issues = [];
  const forms = els.filter(/** Check e.type against form-container. */ e => e.type === 'form-container');
  const formNames = new Set(forms.map(/** Select f.form name. */ f => f.formName).filter(Boolean));

  els.forEach(/** Apply test to this entry. */ el => {
    const lbl = el.label || el.id || '(unnamed)';

    if (FORM_TYPES.has(el.type) && el.type !== 'form-container' && el.type !== 'form-validation') {
      if (!el.formRef) {
        issues.push({ sev: 'error', msg: `"${lbl}" has no Form ref — submit/reset won't work in export.` });
      } else if (!formNames.has(el.formRef)) {
        issues.push({ sev: 'error', msg: `"${lbl}" references missing form "${el.formRef}".` });
      }
    }

    if (el.type === 'form-button' && el.buttonType === 'submit' && !el.formRef) {
      issues.push({ sev: 'error', msg: `Submit button "${lbl}" isn't linked to a form.` });
    }

    if (el.type === 'rect' && /button|submit|cta|sign up|log in|get started/i.test(el.label || el.text || '')) {
      issues.push({
        sev: 'warning',
        msg: `"${lbl}" looks like a CTA but is a visual rect — use Form elements → Submit/Link.`,
      });
    }

    if (el.type === 'form-container' && !el.formName) {
      issues.push({ sev: 'warning', msg: `Form "${lbl}" has no form name (id).` });
    }
  });

  if (forms.length && !els.some(/** Check e.type against form-button and check e.button type against submit. */ e => e.type === 'form-button' && e.buttonType === 'submit')) {
    issues.push({ sev: 'info', msg: 'Page has a form but no submit button.' });
  }

  const errors = issues.filter(/** Check i.sev against error. */ i => i.sev === 'error').length;
  const warnings = issues.filter(/** Check i.sev against warning. */ i => i.sev === 'warning').length;
  return { issues, errors, warnings, ready: errors === 0 };
}

const UI = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;font-size:12px;color:#111;height:100vh;display:flex;flex-direction:column}
.hdr{padding:12px 14px;border-bottom:1px solid #e5e7eb;background:#fafafa}
.hdr h2{font-size:13px;font-weight:600}.hdr p{font-size:11px;color:#6b7280;margin-top:3px}
.badge{display:inline-block;margin-top:8px;padding:4px 10px;border-radius:20px;font-size:11px;font-weight:600}
.badge.pass{background:#ecfdf5;color:#047857}.badge.fail{background:#fef2f2;color:#b91c1c}
.list{flex:1;overflow-y:auto;padding:8px 0}
.item{padding:8px 12px;border-left:3px solid #d1d5db;margin:0 0 1px 8px;font-size:11px;line-height:1.45}
.item.error{border-color:#ef4444;background:#fef2f2}.item.warning{border-color:#f59e0b;background:#fffbeb}.item.info{border-color:#3b82f6;background:#eff6ff}
.ft{padding:8px 12px;border-top:1px solid #e5e7eb;font-size:10px;color:#6b7280}
</style></head><body>
<div class="hdr"><h2>Export QA</h2><p>Ship-readiness for forms & semantics</p><div id="badge"></div></div>
<div class="list" id="list"></div>
<div class="ft" id="ft"></div>
<script>
window.addEventListener('message',e=>{const d=e.data;if(!d||!d.__moreToUI)return;const m=d.__moreToUI;if(m.type!=='report')return;
const b=document.getElementById('badge');b.className='badge '+(m.ready?'pass':'fail');b.textContent=m.ready?'✓ Ready to export':'✗ Fix errors before export';
const list=document.getElementById('list');list.innerHTML='';(m.issues||[]).forEach(i=>{const d=document.createElement('div');d.className='item '+i.sev;d.textContent=i.msg;list.appendChild(d);});
document.getElementById('ft').textContent=(m.issues||[]).length+' check(s) · '+m.errors+' error(s) · '+m.warnings+' warning(s)';});
window.__moreUI.postMessage({action:'ready'});
<\/script></body></html>`;

more.ui.onmessage = /** Compute more.ui.onmessage. */ async (msg) => {
  if (msg.action === 'ready') {
    const report = audit(await more.getElements());
    more.ui.postMessage({ type: 'report', ...report });
    more.notify(report.ready ? '✓ Export QA: ready to ship!' : `Export QA: ${report.errors} error(s) to fix`);
  }
};

more.ui.show(UI, { width: 320, height: 420 });
