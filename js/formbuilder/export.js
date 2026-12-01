/**
 * formbuilder/export.js — Fillable HTML with live submit + site ZIP for Deploy.
 */
const FormBuilderExport = (/** Initialize the export module in its private scope. */ () => {
  'use strict';

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Normalize settings. Returns an object containing notifyEmail, webhookUrl, thankYouMessage, redirectUrl, submitLabel. */
  function normalizeSettings(s) {
    s = s || {};
    return {
      notifyEmail: String(s.notifyEmail || ''),
      webhookUrl: String(s.webhookUrl || ''),
      thankYouMessage: String(s.thankYouMessage || 'Thanks — your response was saved.'),
      redirectUrl: String(s.redirectUrl || ''),
      submitLabel: String(s.submitLabel || 'Submit'),
    };
  }

  /** Normalize envelope. Returns an object containing product, version, title, source, fields, index. */
  function normalizeEnvelope(doc) {
    doc = doc || {};
    const fields = Array.isArray(doc.fields)
      ? doc.fields.map(/** Normalize the supplied value or reuse f. */ function (f) {
          return (typeof WriterForms !== 'undefined' && WriterForms.normalize)
            ? WriterForms.normalize(f)
            : f;
        })
      : [];
    return {
      product: 'formbuilder',
      version: doc.version || 1,
      title: doc.title || 'Untitled form',
      source: doc.source || { product: 'writer', title: '' },
      fields: fields,
      index: Array.isArray(doc.index) ? doc.index : fields.map(/** Build a result with id, name, kind, label. */ function (f) {
        return { id: f.id, name: f.name, kind: f.kind, label: f.label };
      }),
      settings: normalizeSettings(doc.settings),
      brand: doc.brand || null,
      publish: doc.publish || null,
    };
  }

  /** Compute brand css. Returns an object containing accent, bg, text, soft. */
  function brandCss(brand) {
    const pink = '#000000';
    const soft = '#000000';
    const accent = (brand && (brand.primary || brand.accent)) || pink;
    const bg = (brand && brand.background) || soft;
    const text = (brand && brand.text) || '#831843';
    return {
      accent: accent,
      bg: bg,
      text: text,
      soft: soft,
    };
  }

  /** Compute field control. */
  function fieldControl(field) {
    const name = esc(field.name || field.id || 'field');
    const req = field.required ? ' required' : '';
    const ph = esc(field.placeholder || '');
    const show = field.showIf && field.showIf.field
      ? ' data-show-if="' + esc(field.showIf.field) + '" data-show-eq="' + esc(field.showIf.equals) + '"'
      : '';
    const wrapOpen = '<div class="fb-wrap"' + show + '>';
    const wrapClose = '</div>';

    if (field.kind === 'checkbox') {
      return wrapOpen + '<label class="fb-check"><input type="checkbox" name="' + name + '"' +
        (field.value ? ' checked' : '') + req + ' /> ' + esc(field.label) + '</label>' + wrapClose;
    }
    if (field.kind === 'select') {
      const opts = (field.options || []).map(/** Complete map; run String and esc. */ function (o) {
        const sel = String(field.value) === String(o) ? ' selected' : '';
        return '<option value="' + esc(o) + '"' + sel + '>' + esc(o) + '</option>';
      }).join('');
      return wrapOpen + '<label class="fb-field"><span>' + esc(field.label) + '</span>' +
        '<select name="' + name + '"' + req + '>' + opts + '</select></label>' + wrapClose;
    }
    if (field.kind === 'multiselect') {
      const opts = (field.options || []).map(/** Complete map; run field.value.indexOf and esc. */ function (o) {
        const checked = Array.isArray(field.value) && field.value.indexOf(o) >= 0 ? ' checked' : '';
        return '<label class="fb-check"><input type="checkbox" name="' + name + '" value="' + esc(o) + '"' +
          checked + ' /> ' + esc(o) + '</label>';
      }).join('');
      return wrapOpen + '<fieldset class="fb-field"><span>' + esc(field.label) + '</span>' + opts +
        '</fieldset>' + wrapClose;
    }
    if (field.kind === 'date') {
      return wrapOpen + '<label class="fb-field"><span>' + esc(field.label) + '</span>' +
        '<input type="date" name="' + name + '" value="' + esc(field.value || '') + '"' + req + ' /></label>' + wrapClose;
    }
    if (field.kind === 'textarea') {
      return wrapOpen + '<label class="fb-field"><span>' + esc(field.label) + '</span>' +
        '<textarea name="' + name + '" rows="4" placeholder="' + ph + '"' + req + '>' +
        esc(field.value || '') + '</textarea></label>' + wrapClose;
    }
    if (field.kind === 'rating') {
      const max = Math.max(3, Math.min(10, Number(field.max) || 5));
      let stars = '';
      for (let i = 1; i <= max; i++) {
        stars += '<label class="fb-star"><input type="radio" name="' + name + '" value="' + i + '"' +
          (Number(field.value) === i ? ' checked' : '') + req + ' /><span>' + i + '</span></label>';
      }
      return wrapOpen + '<fieldset class="fb-field fb-rating"><span>' + esc(field.label) + '</span>' +
        '<div class="fb-stars">' + stars + '</div></fieldset>' + wrapClose;
    }
    if (field.kind === 'file') {
      return wrapOpen + '<label class="fb-field"><span>' + esc(field.label) + '</span>' +
        '<input type="file" name="' + name + '" data-file="1"' + req + ' /></label>' + wrapClose;
    }
    if (field.kind === 'signature') {
      return wrapOpen + '<label class="fb-field"><span>' + esc(field.label) + '</span>' +
        '<input type="text" name="' + name + '" value="' + esc(field.value || '') +
        '" placeholder="Type full name to sign"' + req + ' /></label>' + wrapClose;
    }
    return wrapOpen + '<label class="fb-field"><span>' + esc(field.label) + '</span>' +
      '<input type="text" name="' + name + '" value="' + esc(field.value || '') +
      '" placeholder="' + ph + '"' + req + ' /></label>' + wrapClose;
  }

  /** Convert to html. */
  function toHtml(doc, opts) {
    opts = opts || {};
    const env = normalizeEnvelope(doc);
    const theme = brandCss(env.brand);
    const body = (env.fields || []).map(fieldControl).join('\n');
    const apiBase = String(opts.apiBase || '').replace(/\/$/, '');
    const fileId = String(opts.fileId || '');
    const canSubmit = !!(apiBase && fileId);
    const submitLabel = esc(env.settings.submitLabel || 'Submit');
    const thankYou = esc(env.settings.thankYouMessage || 'Thanks — your response was saved.');

    const script = canSubmit ? (
      '<script>\n' +
      '(function(){\n' +
      'var API=' + JSON.stringify(apiBase) + ';\n' +
      'var FILE=' + JSON.stringify(fileId) + ';\n' +
      'var form=document.getElementById("more-form");\n' +
      'var status=document.getElementById("fb-status");\n' +
      'function applyShowIf(){\n' +
      '  form.querySelectorAll("[data-show-if]").forEach(function(wrap){\n' +
      '    var name=wrap.getAttribute("data-show-if");\n' +
      '    var eq=wrap.getAttribute("data-show-eq")||"";\n' +
      '    var el=form.elements.namedItem(name);\n' +
      '    var val="";\n' +
      '    if(!el){ wrap.hidden=true; return; }\n' +
      '    if(el.type==="checkbox") val=el.checked?"true":"false";\n' +
      '    else if(el.length!=null && el[0] && el[0].type==="radio"){\n' +
      '      for(var i=0;i<el.length;i++) if(el[i].checked) val=el[i].value;\n' +
      '    } else val=el.value||"";\n' +
      '    wrap.hidden=String(val)!==String(eq);\n' +
      '    wrap.querySelectorAll("input,select,textarea").forEach(function(inp){ inp.disabled=wrap.hidden; });\n' +
      '  });\n' +
      '}\n' +
      'form.addEventListener("change", applyShowIf);\n' +
      'applyShowIf();\n' +
      'form.addEventListener("submit", async function(e){\n' +
      '  e.preventDefault();\n' +
      '  if(status) status.textContent="Sending…";\n' +
      '  var answers={};\n' +
      '  var fd=new FormData(form);\n' +
      '  for(var pair of fd.entries()){\n' +
      '    var k=pair[0], v=pair[1];\n' +
      '    if(k==="_gotcha") continue;\n' +
      '    if(v && typeof v==="object" && v.name!=null){\n' +
      '      if(v.size>900000){ if(status) status.textContent="File too large (max ~900KB)"; return; }\n' +
      '      v=await new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){res(r.result);}; r.onerror=rej; r.readAsDataURL(v); });\n' +
      '    }\n' +
      '    if(answers[k]==null) answers[k]=v;\n' +
      '    else if(Array.isArray(answers[k])) answers[k].push(v);\n' +
      '    else answers[k]=[answers[k], v];\n' +
      '  }\n' +
      '  form.querySelectorAll("input[type=checkbox]").forEach(function(cb){\n' +
      '    if(cb.name==="_gotcha") return;\n' +
      '    if(cb.value==="on" || !cb.value) answers[cb.name]=!!cb.checked;\n' +
      '  });\n' +
      '  try{\n' +
      '    var r=await fetch(API+"/forms/"+encodeURIComponent(FILE)+"/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({answers:answers,_gotcha:form._gotcha&&form._gotcha.value})});\n' +
      '    var d=await r.json().catch(function(){return {};});\n' +
      '    if(!r.ok) throw new Error(d.error||"Submit failed");\n' +
      '    if(status) status.textContent=d.message||' + JSON.stringify(env.settings.thankYouMessage || 'Thanks — your response was saved.') + ';\n' +
      '    form.querySelectorAll("input,select,textarea,button").forEach(function(n){ n.disabled=true; });\n' +
      '    if(d.redirect) location.href=d.redirect;\n' +
      '  }catch(err){ if(status) status.textContent=(err&&err.message)||"Submit failed"; }\n' +
      '});\n' +
      '})();\n' +
      '</script>\n'
    ) : (
      '<script>\n' +
      'document.getElementById("more-form").addEventListener("submit",function(e){\n' +
      '  e.preventDefault();\n' +
      '  var status=document.getElementById("fb-status");\n' +
      '  if(status) status.textContent=' + JSON.stringify(thankYou.replace(/&quot;/g, '"')) + ';\n' +
      '  e.target.querySelectorAll("input,select,textarea,button").forEach(function(n){ n.disabled=true; });\n' +
      '});\n' +
      '</script>\n'
    );

    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + esc(env.title) + '</title>\n<style>\n' +
      'body{font-family:Georgia,serif;max-width:40rem;margin:2rem auto;padding:0 1.25rem;color:' + esc(theme.text) + ';line-height:1.5;background:' + esc(theme.bg) + '}\n' +
      'h1{font-size:1.75rem;font-weight:600;margin:0 0 1.5rem;color:' + esc(theme.text) + '}\n' +
      'form{background:#fff;border:1px solid #f9a8d4;border-radius:12px;padding:1.5rem;box-shadow:0 8px 24px rgba(236,72,153,.1)}\n' +
      '.fb-field{display:flex;flex-direction:column;gap:.35rem;margin-bottom:1rem;font-size:.95rem;border:none;padding:0}\n' +
      '.fb-field>span{font-weight:600;color:' + esc(theme.text) + '}\n' +
      '.fb-field input,.fb-field select,.fb-field textarea{height:2.5rem;border:1px solid #f9a8d4;border-radius:8px;padding:0 .75rem;font:inherit}\n' +
      '.fb-field textarea{height:auto;padding:.75rem;min-height:6rem}\n' +
      '.fb-check{display:flex;align-items:center;gap:.5rem;margin-bottom:.75rem}\n' +
      '.fb-stars{display:flex;flex-wrap:wrap;gap:.35rem}\n' +
      '.fb-star{display:inline-flex;align-items:center;gap:.25rem;padding:.35rem .55rem;border:1px solid #f9a8d4;border-radius:999px;background:#fff;cursor:pointer}\n' +
      '.fb-star input{margin:0}\n' +
      '.fb-honeypot{position:absolute;left:-9999px;opacity:0;height:0;width:0;overflow:hidden}\n' +
      '#fb-status{margin-top:1rem;font-size:.9rem;color:' + esc(theme.accent) + '}\n' +
      'button[type=submit]{margin-top:.5rem;height:2.5rem;padding:0 1.25rem;border:none;border-radius:8px;background:' + esc(theme.accent) + ';color:#fff;font:inherit;cursor:pointer}\n' +
      '@media print{body{background:#fff}form{box-shadow:none;border:none}}\n' +
      '</style>\n</head>\n<body>\n' +
      ((env.brand && env.brand.logo) ? '<img src="' + esc(env.brand.logo) + '" alt="" style="height:40px;width:auto;display:block;margin:0 0 1rem">\n' : '') +
      '<h1>' + esc(env.title) + '</h1>\n' +
      '<form id="more-form" novalidate>\n' +
      '<div class="fb-honeypot" aria-hidden="true"><label>Leave blank<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" /></label></div>\n' +
      body + '\n' +
      '<button type="submit">' + submitLabel + '</button>\n' +
      '<p id="fb-status" role="status"></p>\n' +
      '</form>\n' +
      '<p style="margin-top:1.5rem;font-size:.8rem;color:#be185d">Made in more FormBuilder</p>\n' +
      script +
      '</body>\n</html>';
  }

  /** Compute crc32. */
  function crc32(data) {
    let c = ~0;
    for (let i = 0; i < data.length; i++) {
      c ^= data[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return ~c >>> 0;
  }

  /** Compute u8. Returns arr. */
  function u8(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const s = String(str || '');
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i) & 0xff;
    return arr;
  }

  /** Compute zip store. Returns out. */
  function zipStore(files) {
    const locals = [];
    const centrals = [];
    let offset = 0;
    files.forEach(/** Update offset from files. */ function (f) {
      const name = u8(f.name);
      const data = f.data instanceof Uint8Array ? f.data : u8(String(f.data));
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length + data.length);
      const v = new DataView(local.buffer);
      v.setUint32(0, 0x04034b50, true);
      v.setUint16(4, 20, true);
      v.setUint32(14, crc, true);
      v.setUint32(18, data.length, true);
      v.setUint32(22, data.length, true);
      v.setUint16(26, name.length, true);
      local.set(name, 30);
      local.set(data, 30 + name.length);
      locals.push(local);
      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      central.set(name, 46);
      centrals.push(central);
      offset += local.length;
    });
    const centralSize = centrals.reduce(/** Combine n and b.length. */ function (n, b) { return n + b.length; }, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    const out = new Uint8Array(offset + centralSize + 22);
    let p = 0;
    locals.forEach(/** Update p from locals. */ function (b) { out.set(b, p); p += b.length; });
    centrals.forEach(/** Update p from centrals. */ function (b) { out.set(b, p); p += b.length; });
    out.set(end, p);
    return out;
  }

  /** Convert to site zip. Returns a new Blob value. */
  function toSiteZip(doc, opts) {
    const html = toHtml(doc, opts);
    const bytes = zipStore([{ name: 'index.html', data: html }]);
    return new Blob([bytes], { type: 'application/zip' });
  }

  /** Download bytes or blob and filename and mime. */
  function download(bytesOrBlob, filename, mime) {
    const blob = bytesOrBlob instanceof Blob
      ? bytesOrBlob
      : new Blob([bytesOrBlob], { type: mime || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(/** Defer URL.revokeObjectURL and a.remove until this scheduled callback. */ function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }

  /** Compute slug. */
  function slug(name) {
    return String(name || 'form').replace(/[^\w]+/g, ' ').trim().replace(/\s+/g, '-') || 'form';
  }

  /**
   * Replace the fields on an existing form with a Writer handoff.
   * The file, publish URL, and notification settings stay put.
   */
  function replaceFromWriter(live, incoming) {
    const next = normalizeEnvelope(live || {});
    const src = normalizeEnvelope(incoming || {});
    next.fields = src.fields;
    next.index = src.index.length ? src.index : next.index;
    if (src.title) next.title = src.title;
    if (incoming && incoming.brand) next.brand = incoming.brand;
    if (incoming && incoming.brandKitId) next.brandKitId = incoming.brandKitId;
    if (src.source && (src.source.fileId || src.source.product)) next.source = src.source;
    return next;
  }

  return { normalizeEnvelope, normalizeSettings, toHtml, toSiteZip, download, slug, brandCss, replaceFromWriter };
})();

if (typeof globalThis !== 'undefined') globalThis.FormBuilderExport = FormBuilderExport;
if (typeof module !== 'undefined' && module.exports) module.exports = FormBuilderExport;
