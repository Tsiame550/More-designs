/* formbuilder.js — Build / fill / export / publish FormBuilder envelopes */
(function () {
  'use strict';

  const API = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3001' : (document.querySelector('meta[name="more-api"]') || {}).content || 'http://localhost:3001';
  const TOKEN = localStorage.getItem('more_api_token') || '';
  if (!TOKEN) { location.href = 'login.html'; return; }

  let fileId = null;
  let fileName = 'Untitled form';
  let doc = emptyDoc();
  let saveTimer = null;
  let mode = 'build';
  let selectedId = '';

  const el = {
    title: document.getElementById('doc-title'),
    status: document.getElementById('save-status'),
    list: document.getElementById('field-list'),
    editor: document.getElementById('field-editor'),
    paperTitle: document.getElementById('paper-title'),
    paperFields: document.getElementById('paper-fields'),
    paperEmpty: document.getElementById('paper-empty'),
    buildPanel: document.getElementById('build-panel'),
  };

  function emptyDoc(title) {
    return {
      product: 'formbuilder',
      version: 1,
      title: title || 'Untitled form',
      source: { product: 'writer', title: '' },
      fields: [],
      index: [],
      settings: FormBuilderExport.normalizeSettings
        ? FormBuilderExport.normalizeSettings({})
        : { notifyEmail: '', webhookUrl: '', thankYouMessage: 'Thanks — your response was saved.', redirectUrl: '', submitLabel: 'Submit' },
      brand: null,
    };
  }

  async function ensureFile() {
    if (fileId) return fileId;
    el.status.textContent = 'Creating cloud form…';
    const r = await fetch(API + '/files', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: fileName || 'Untitled form',
        kind: 'formbuilder',
        data: FormBuilderExport.normalizeEnvelope(doc),
      }),
    });
    const d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(d.error || 'Could not create form file');
    fileId = d.file && d.file.id;
    if (!fileId) throw new Error('No file id');
    location.hash = 'file=' + encodeURIComponent(fileId);
    el.status.textContent = 'Saved to cloud';
    return fileId;
  }

  function paintSettings() {
    if (!doc.settings) doc.settings = FormBuilderExport.normalizeSettings({});
    const s = doc.settings;
    const set = function (id, val) {
      const n = document.getElementById(id);
      if (n) n.value = val || '';
    };
    set('set-notify', s.notifyEmail);
    set('set-webhook', s.webhookUrl);
    set('set-thanks', s.thankYouMessage);
    set('set-redirect', s.redirectUrl);
    set('set-submit-label', s.submitLabel);
  }

  function readSettings() {
    if (!doc.settings) doc.settings = {};
    doc.settings.notifyEmail = (document.getElementById('set-notify') || {}).value || '';
    doc.settings.webhookUrl = (document.getElementById('set-webhook') || {}).value || '';
    doc.settings.thankYouMessage = (document.getElementById('set-thanks') || {}).value || 'Thanks — your response was saved.';
    doc.settings.redirectUrl = (document.getElementById('set-redirect') || {}).value || '';
    doc.settings.submitLabel = (document.getElementById('set-submit-label') || {}).value || 'Submit';
    doc.settings = FormBuilderExport.normalizeSettings(doc.settings);
  }

  async function loadResponses() {
    const list = document.getElementById('fb-resp-list');
    const status = document.getElementById('fb-resp-status');
    if (!list || !status) return;
    if (!fileId) {
      status.textContent = 'Save or publish the form first to collect responses.';
      list.innerHTML = '';
      return;
    }
    status.textContent = 'Loading responses…';
    try {
      const r = await fetch(API + '/files/' + fileId + '/form-responses', {
        headers: { Authorization: 'Bearer ' + TOKEN },
      });
      const d = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(d.error || 'Could not load responses');
      const rows = d.responses || [];
      status.textContent = rows.length + ' response' + (rows.length === 1 ? '' : 's');
      list.innerHTML = '';
      rows.slice(0, 40).forEach(function (row) {
        const card = document.createElement('div');
        card.className = 'resp-card';
        const when = document.createElement('div');
        when.className = 'when';
        when.textContent = row.created_at || '';
        const pre = document.createElement('pre');
        pre.textContent = JSON.stringify(row.payload || {}, null, 2);
        card.appendChild(when);
        card.appendChild(pre);
        list.appendChild(card);
      });
    } catch (err) {
      status.textContent = (err && err.message) || 'Could not load responses';
    }
  }

  function applyBrandFromSpine() {
    try {
      if (!window.moreSpine || !moreSpine.getBrandKit) return;
      const kit = moreSpine.getBrandKit();
      if (!kit) return;
      doc.brand = {
        primary: kit.primary || kit.accent || '#000000',
        accent: kit.accent || kit.primary || '#000000',
        background: kit.background || '#000000',
        text: kit.text || '#FEFFFC',
        name: kit.name || '',
      };
    } catch (_) {}
  }

  function parseHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    const parts = {};
    raw.split('&').forEach(function (pair) {
      const i = pair.indexOf('=');
      if (i < 0) return;
      try {
        parts[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1));
      } catch (_) {}
    });
    return parts;
  }

  function uid() {
    return 'fld-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function syncIndex() {
    doc.index = (doc.fields || []).map(function (f) {
      return { id: f.id, name: f.name, kind: f.kind, label: f.label };
    });
  }

  function selected() {
    return (doc.fields || []).find(function (f) { return f.id === selectedId; }) || null;
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    el.status.textContent = 'Saving…';
    saveTimer = setTimeout(save, 900);
  }

  async function save() {
    try {
      await ensureFile();
    } catch (err) {
      el.status.textContent = (err && err.message) || 'Save failed';
      return;
    }
    syncIndex();
    readSettings();
    applyBrandFromSpine();
    doc.title = fileName;
    try {
      const r = await fetch(API + '/files/' + fileId, {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: FormBuilderExport.normalizeEnvelope(doc), name: fileName }),
      });
      if (!r.ok) throw new Error();
      el.status.textContent = 'Saved';
    } catch (_) {
      el.status.textContent = 'Save failed';
    }
  }

  function paintList() {
    el.list.innerHTML = '';
    (doc.fields || []).forEach(function (f) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'field-card' + (f.id === selectedId ? ' active' : '');
      card.innerHTML = '<strong></strong><span></span>';
      card.querySelector('strong').textContent = f.label || 'Field';
      card.querySelector('span').textContent = (f.kind || 'text') + (f.required ? ' · required' : '');
      card.addEventListener('click', function () {
        selectedId = f.id;
        paint();
      });
      el.list.appendChild(card);
    });
  }

  function paintEditor() {
    const f = selected();
    if (!f || mode !== 'build') {
      el.editor.hidden = true;
      return;
    }
    el.editor.hidden = false;
    document.getElementById('ed-label').value = f.label || '';
    document.getElementById('ed-name').value = f.name || '';
    document.getElementById('ed-kind').value = f.kind || 'text';
    document.getElementById('ed-placeholder').value = f.placeholder || '';
    document.getElementById('ed-options').value = (f.options || []).join('\n');
    document.getElementById('ed-required').checked = !!f.required;
    const showF = document.getElementById('ed-show-field');
    const showE = document.getElementById('ed-show-eq');
    if (showF) showF.value = (f.showIf && f.showIf.field) || '';
    if (showE) showE.value = (f.showIf && f.showIf.equals) || '';
  }

  function renderFillControl(field, editable) {
    const wrap = document.createElement('div');
    if (field.kind === 'checkbox') {
      wrap.className = 'fb-check';
      const lab = document.createElement('label');
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = !!field.value;
      inp.disabled = !editable;
      if (editable) {
        inp.addEventListener('change', function () {
          field.value = !!inp.checked;
          scheduleSave();
        });
      }
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(' ' + (field.label || 'Checkbox')));
      wrap.appendChild(lab);
      return wrap;
    }
    wrap.className = 'fb-field';
    const span = document.createElement('span');
    span.textContent = field.label || 'Field';
    wrap.appendChild(span);

    if (field.kind === 'multiselect') {
      const vals = Array.isArray(field.value) ? field.value : [];
      (field.options || []).forEach(function (o) {
        const lab = document.createElement('label');
        lab.className = 'fb-check';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.value = o;
        cb.checked = vals.indexOf(o) >= 0;
        cb.disabled = !editable;
        if (editable) {
          cb.addEventListener('change', function () {
            const next = Array.isArray(field.value) ? field.value.slice() : [];
            const i = next.indexOf(o);
            if (cb.checked && i < 0) next.push(o);
            if (!cb.checked && i >= 0) next.splice(i, 1);
            field.value = next;
            scheduleSave();
          });
        }
        lab.appendChild(cb);
        lab.appendChild(document.createTextNode(' ' + o));
        wrap.appendChild(lab);
      });
      return wrap;
    }

    if (field.kind === 'rating') {
      const max = Math.max(3, Math.min(10, Number(field.max) || 5));
      const stars = document.createElement('div');
      stars.className = 'fb-stars';
      for (let i = 1; i <= max; i++) {
        const lab = document.createElement('label');
        lab.className = 'fb-star';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'rate-' + (field.id || field.name || 'x');
        radio.value = String(i);
        radio.checked = Number(field.value) === i;
        radio.disabled = !editable;
        if (editable) {
          radio.addEventListener('change', function () {
            field.value = i;
            scheduleSave();
          });
        }
        lab.appendChild(radio);
        lab.appendChild(document.createTextNode(String(i)));
        stars.appendChild(lab);
      }
      wrap.appendChild(stars);
      return wrap;
    }

    let inp;
    if (field.kind === 'select') {
      inp = document.createElement('select');
      (field.options || []).forEach(function (o) {
        const opt = document.createElement('option');
        opt.value = o;
        opt.textContent = o;
        if (String(field.value) === String(o)) opt.selected = true;
        inp.appendChild(opt);
      });
    } else if (field.kind === 'textarea') {
      inp = document.createElement('textarea');
      inp.rows = 4;
      inp.value = field.value || '';
      inp.placeholder = field.placeholder || '';
    } else if (field.kind === 'date') {
      inp = document.createElement('input');
      inp.type = 'date';
      inp.value = field.value || '';
    } else if (field.kind === 'file') {
      inp = document.createElement('input');
      inp.type = 'file';
      if (editable) {
        inp.addEventListener('change', function () {
          const file = inp.files && inp.files[0];
          if (!file) { field.value = ''; scheduleSave(); return; }
          if (file.size > 900000) {
            el.status.textContent = 'File too large (max ~900KB)';
            inp.value = '';
            return;
          }
          const reader = new FileReader();
          reader.onload = function () {
            field.value = reader.result;
            scheduleSave();
          };
          reader.readAsDataURL(file);
        });
      }
      inp.disabled = !editable;
      wrap.appendChild(inp);
      if (field.value) {
        const hint = document.createElement('em');
        hint.style.fontSize = '12px';
        hint.textContent = 'File attached';
        wrap.appendChild(hint);
      }
      return wrap;
    } else {
      inp = document.createElement('input');
      inp.type = 'text';
      inp.value = field.value || '';
      inp.placeholder = field.placeholder || (field.kind === 'signature' ? 'Type full name to sign' : '');
    }
    inp.disabled = !editable;
    if (editable) {
      inp.addEventListener('input', function () {
        field.value = inp.value;
        scheduleSave();
      });
      inp.addEventListener('change', function () {
        field.value = inp.value;
        scheduleSave();
      });
    }
    wrap.appendChild(inp);
    return wrap;
  }

  function paintPaper() {
    el.paperTitle.textContent = doc.title || fileName || 'Untitled form';
    const logo = document.getElementById('paper-logo');
    if (logo) {
      const src = doc.brand && doc.brand.logo;
      logo.hidden = !src;
      logo.src = src || '';
      if (!logo.dataset.photolab) {
        logo.dataset.photolab = '1';
        logo.addEventListener('contextmenu', function (e) {
          if (!logo.src || !window.PhotoLabHandoff) return;
          e.preventDefault();
          PhotoLabHandoff.showMenu(e.clientX, e.clientY, function () {
            editLogoInPhotoLab();
          });
        });
      }
    }
    el.paperFields.innerHTML = '';
    const fields = doc.fields || [];
    el.paperEmpty.hidden = fields.length > 0;
    fields.forEach(function (f) {
      el.paperFields.appendChild(renderFillControl(f, mode === 'fill'));
    });
  }

  function paint() {
    document.getElementById('mode-build').classList.toggle('active', mode === 'build');
    document.getElementById('mode-fill').classList.toggle('active', mode === 'fill');
    el.buildPanel.style.display = mode === 'build' ? '' : 'none';
    paintList();
    paintEditor();
    paintSettings();
    paintPaper();
  }

  function readEditorIntoSelected() {
    const f = selected();
    if (!f) return;
    f.label = document.getElementById('ed-label').value || 'Field';
    f.name = (typeof WriterForms !== 'undefined' && WriterForms.slug)
      ? WriterForms.slug(document.getElementById('ed-name').value || f.label)
      : String(document.getElementById('ed-name').value || 'field');
    f.kind = document.getElementById('ed-kind').value || 'text';
    f.placeholder = document.getElementById('ed-placeholder').value || '';
    f.required = document.getElementById('ed-required').checked;
    f.options = document.getElementById('ed-options').value.split(/\n+/).map(function (s) {
      return s.trim();
    }).filter(Boolean);
    const sf = (document.getElementById('ed-show-field') || {}).value || '';
    const se = (document.getElementById('ed-show-eq') || {}).value || '';
    f.showIf = sf ? { field: sf, equals: se } : null;
    if (typeof WriterForms !== 'undefined' && WriterForms.normalize) {
      const n = WriterForms.normalize(f);
      Object.keys(n).forEach(function (k) { f[k] = n[k]; });
    }
    syncIndex();
    scheduleSave();
    paint();
  }

  function addField(partial) {
    const base = Object.assign({
      id: uid(),
      type: 'field',
      kind: 'text',
      label: 'New field',
      name: 'new_field',
      value: '',
      options: [],
      required: false,
      placeholder: '',
    }, partial || {});
    const field = (typeof WriterForms !== 'undefined' && WriterForms.normalize)
      ? WriterForms.normalize(base)
      : base;
    if (!field.id) field.id = uid();
    doc.fields.push(field);
    selectedId = field.id;
    syncIndex();
    scheduleSave();
    paint();
  }

  function applyStarter(id) {
    const starters = {
      contact: [
        { kind: 'text', label: 'Full name', name: 'full_name', required: true },
        { kind: 'text', label: 'Email', name: 'email', required: true, placeholder: 'you@company.com' },
        { kind: 'text', label: 'Message', name: 'message', placeholder: 'How can we help?' },
      ],
      intake: [
        { kind: 'text', label: 'Company', name: 'company', required: true },
        { kind: 'select', label: 'Project type', name: 'project_type', options: ['Website', 'Edition', 'Brand'], required: true },
        { kind: 'multiselect', label: 'Needs', name: 'needs', options: ['Design', 'Code export', 'Deploy', 'Print'] },
        { kind: 'rating', label: 'Urgency', name: 'urgency', max: 5 },
        { kind: 'textarea', label: 'Notes', name: 'notes', placeholder: 'Scope, audience, deadline…' },
        { kind: 'date', label: 'Target launch', name: 'launch_date' },
        { kind: 'checkbox', label: 'I agree to the scope outline', name: 'agree', required: true },
      ],
      signup: [
        { kind: 'text', label: 'Name', name: 'name', required: true },
        { kind: 'text', label: 'Work email', name: 'email', required: true },
        { kind: 'signature', label: 'Signature', name: 'signature', required: true },
      ],
    };
    const rows = starters[id] || starters.contact;
    doc.fields = [];
    rows.forEach(function (r) { addField(r); });
  }

  async function load(id) {
    const r = await fetch(API + '/files/' + id, { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) throw new Error('Could not open form');
    const d = await r.json();
    fileId = id;
    fileName = d.file.name;
    if (window.moreSpine && moreSpine.rememberProject) moreSpine.rememberProject(fileId, 'formbuilder');
    doc = FormBuilderExport.normalizeEnvelope(d.file.data || emptyDoc(fileName));
    if (!Array.isArray(doc.fields)) doc.fields = [];
    el.title.value = fileName;
    selectedId = doc.fields[0] ? doc.fields[0].id : '';
    paint();
    applyPhotoLabResult();
    paintLiveChip();
    loadResponses();
  }

  function readWriterForm() {
    try {
      const raw = localStorage.getItem('more-writer-form');
      if (!raw) return null;
      const env = JSON.parse(raw);
      if (!env || (env.product !== 'formbuilder' && !Array.isArray(env.fields))) return null;
      return env;
    } catch (_) {
      return null;
    }
  }

  function noteWriterLink() {
    const hash = parseHash();
    if (!hash.writerFile || !fileId) return;
    try {
      localStorage.setItem('more-writer-form-link', JSON.stringify({
        writerFileId: hash.writerFile,
        formFileId: fileId,
      }));
      localStorage.removeItem('more-writer-form');
    } catch (_) {}
  }

  function applyWriterHandoff(hash) {
    const env = readWriterForm();
    if (!env) return false;
    const fromThisWriter = !hash.writerFile || !env.source || !env.source.fileId || env.source.fileId === hash.writerFile;
    if (!fromThisWriter) return false;
    if (fileId && typeof FormBuilderExport !== 'undefined' && FormBuilderExport.replaceFromWriter) {
      doc = FormBuilderExport.replaceFromWriter(doc, env);
      fileName = doc.title || fileName;
      if (el.title) el.title.value = fileName;
      selectedId = doc.fields[0] ? doc.fields[0].id : '';
      noteWriterLink();
      scheduleSave();
      return true;
    }
    doc = env.product === 'formbuilder' ? env : Object.assign(emptyDoc(), env);
    fileName = doc.title || fileName;
    if (el.title) el.title.value = fileName;
    selectedId = doc.fields[0] ? doc.fields[0].id : '';
    return true;
  }

  async function boot() {
    if (window.moreSpine) moreSpine.init({ tool: 'formbuilder' });
    const hash = parseHash();
    if (hash.file) {
      if (window.moreLoad) moreLoad.boot(null, 'Opening form…');
      await load(hash.file);
      if (hash.writerFile) applyWriterHandoff(hash);
      if (window.moreLoad) moreLoad.done();
    } else {
      if (hash.writerFile) applyWriterHandoff(hash);
      if (window.moreLoad) moreLoad.done();
      el.status.textContent = 'New form — edits auto-save to the cloud';
      paint();
    }
  }

  async function editLogoInPhotoLab() {
    const src = doc && doc.brand && doc.brand.logo;
    if (!src || !fileId || !window.PhotoLabHandoff) return;
    try {
      await save();
      await PhotoLabHandoff.open({
        src: src,
        fileId: (doc.brand && doc.brand.photolabFile) || '',
        name: (fileName || 'Form') + ' logo',
        returnTo: 'formbuilder',
        returnFile: fileId,
        returnTarget: 'logo',
        returnHref: 'formbuilder.html#file=' + encodeURIComponent(fileId),
      });
    } catch (err) {
      el.status.textContent = (err && err.message) || 'Could not open PhotoLab';
    }
  }

  function applyPhotoLabResult() {
    if (!window.PhotoLabHandoff || !doc || !fileId) return;
    const result = PhotoLabHandoff.peekResult();
    if (!result || result.returnTo !== 'formbuilder' || result.returnFile !== fileId || !result.src) return;
    PhotoLabHandoff.clearResult();
    if (!doc.brand) doc.brand = {};
    doc.brand.logo = result.poster || result.src;
    if (result.photoFile) doc.brand.photolabFile = result.photoFile;
    paint();
    scheduleSave();
    el.status.textContent = 'Logo updated';
  }

  const libraryBtn = document.getElementById('btn-library');
  if (libraryBtn) {
    libraryBtn.addEventListener('click', function () {
      if (!window.MoreLibrary || !doc) return;
      MoreLibrary.open({
        category: 'logos',
        onPick: async function (item) {
          if (item.kind === 'video') throw new Error('A logo has to be an image');
          const data = await MoreLibrary.toDataUrl(item, 700000);
          if (!doc.brand) doc.brand = {};
          doc.brand.logo = data || item.src;
          paint();
          scheduleSave();
        },
      });
    });
  }

  document.getElementById('btn-back').addEventListener('click', function () {
    const hash = parseHash();
    if (hash.writerFile) {
      location.href = 'writer.html#file=' + encodeURIComponent(hash.writerFile);
      return;
    }
    location.href = 'dashboard.html#writer';
  });
  el.title.addEventListener('input', function () {
    fileName = el.title.value.trim() || 'Untitled form';
    doc.title = fileName;
    scheduleSave();
    paintPaper();
  });
  document.getElementById('mode-build').addEventListener('click', function () {
    mode = 'build';
    paint();
  });
  document.getElementById('mode-fill').addEventListener('click', function () {
    mode = 'fill';
    paint();
  });
  document.getElementById('btn-add-field').addEventListener('click', function () {
    addField();
  });
  document.getElementById('btn-remove-field').addEventListener('click', function () {
    if (!selectedId) return;
    doc.fields = doc.fields.filter(function (f) { return f.id !== selectedId; });
    selectedId = doc.fields[0] ? doc.fields[0].id : '';
    syncIndex();
    scheduleSave();
    paint();
  });
  document.getElementById('btn-up').addEventListener('click', function () {
    const i = doc.fields.findIndex(function (f) { return f.id === selectedId; });
    if (i <= 0) return;
    const t = doc.fields[i - 1];
    doc.fields[i - 1] = doc.fields[i];
    doc.fields[i] = t;
    syncIndex();
    scheduleSave();
    paint();
  });
  document.getElementById('btn-down').addEventListener('click', function () {
    const i = doc.fields.findIndex(function (f) { return f.id === selectedId; });
    if (i < 0 || i >= doc.fields.length - 1) return;
    const t = doc.fields[i + 1];
    doc.fields[i + 1] = doc.fields[i];
    doc.fields[i] = t;
    syncIndex();
    scheduleSave();
    paint();
  });
  ['ed-label', 'ed-name', 'ed-kind', 'ed-placeholder', 'ed-options', 'ed-show-field', 'ed-show-eq'].forEach(function (id) {
    const n = document.getElementById(id);
    if (!n) return;
    n.addEventListener('change', readEditorIntoSelected);
    n.addEventListener('input', function () {
      if (id === 'ed-options') return;
      readEditorIntoSelected();
    });
  });
  document.getElementById('ed-required').addEventListener('change', readEditorIntoSelected);
  document.getElementById('ed-options').addEventListener('change', readEditorIntoSelected);
  ['set-notify', 'set-webhook', 'set-thanks', 'set-redirect', 'set-submit-label'].forEach(function (id) {
    const n = document.getElementById(id);
    if (!n) return;
    n.addEventListener('change', function () { readSettings(); scheduleSave(); });
    n.addEventListener('input', function () { readSettings(); scheduleSave(); });
  });
  const btnResp = document.getElementById('btn-responses');
  if (btnResp) btnResp.addEventListener('click', loadResponses);
  const btnCsv = document.getElementById('btn-export-csv');
  if (btnCsv) btnCsv.addEventListener('click', function () {
    if (!fileId) { el.status.textContent = 'Save the form first'; return; }
    fetch(API + '/files/' + fileId + '/form-responses/export.csv', {
      headers: { Authorization: 'Bearer ' + TOKEN },
    }).then(function (r) {
      if (!r.ok) throw new Error('CSV export failed');
      return r.blob();
    }).then(function (blob) {
      FormBuilderExport.download(blob, FormBuilderExport.slug(fileName) + '-responses.csv', 'text/csv');
      el.status.textContent = 'CSV downloaded';
    }).catch(function (err) {
      el.status.textContent = (err && err.message) || 'CSV export failed';
    });
  });

  document.querySelectorAll('#fb-starters [data-starter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyStarter(btn.getAttribute('data-starter'));
    });
  });

  document.getElementById('btn-export-html').addEventListener('click', function () {
    readSettings();
    applyBrandFromSpine();
    const html = FormBuilderExport.toHtml(doc, { apiBase: API, fileId: fileId || '' });
    FormBuilderExport.download(html, FormBuilderExport.slug(fileName) + '.html', 'text/html');
    el.status.textContent = 'HTML downloaded';
  });
  document.getElementById('btn-print').addEventListener('click', function () {
    readSettings();
    applyBrandFromSpine();
    const html = FormBuilderExport.toHtml(doc, { apiBase: API, fileId: fileId || '' });
    const w = window.open('', '_blank');
    if (!w) { el.status.textContent = 'Allow popups to print'; return; }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(function () { w.print(); }, 300);
  });
  document.getElementById('btn-publish').addEventListener('click', async function () {
    const pubBtn = this;
    if (window.moreLoad) moreLoad.action(pubBtn, true, 'Publishing…');
    try {
      await ensureFile();
    } catch (err) {
      el.status.textContent = (err && err.message) || 'Save the form first';
      if (window.moreLoad) moreLoad.action(pubBtn, false);
      return;
    }
    readSettings();
    applyBrandFromSpine();
    if (typeof WriterPublish !== 'undefined') {
      WriterPublish.ensure(doc);
      const issues = WriterPublish.checklist(Object.assign({}, doc, { product: 'formbuilder' }));
      if (issues.length) {
        el.status.textContent = issues[0].message;
        if (window.moreLoad) moreLoad.action(pubBtn, false);
        return;
      }
    } else if (!doc.fields || !doc.fields.length) {
      el.status.textContent = 'Add at least one field before publishing';
      if (window.moreLoad) moreLoad.action(pubBtn, false);
      return;
    }
    if (!window.Deploy || !Deploy.deployZipBlob) {
      el.status.textContent = 'Deploy is unavailable';
      if (window.moreLoad) moreLoad.action(pubBtn, false);
      return;
    }
    try {
      el.status.textContent = 'Publishing…';
      await save();
      const zip = FormBuilderExport.toSiteZip(doc, { apiBase: API, fileId: fileId });
      const data = await Deploy.deployZipBlob('more', zip, {
        format: 'html',
        scope: 'full',
        fileId: fileId,
      });
      if (!data) {
        el.status.textContent = 'Publish did not complete';
        return;
      }
      if (data && data.url) {
        if (typeof WriterPublish !== 'undefined') WriterPublish.record(doc, data, { provider: 'more' });
        const chip = document.getElementById('live-chip');
        if (chip) {
          chip.hidden = false;
          chip.href = data.url;
          chip.title = data.url;
        }
        el.status.textContent = 'Live: ' + data.url;
        try {
          if (typeof WriterPublish !== 'undefined') await WriterPublish.copyUrl(data.url);
        } catch (_) {}
        window.open(data.url, '_blank', 'noopener');
        scheduleSave();
        loadResponses();
      } else {
        el.status.textContent = 'Publish accepted';
      }
    } catch (err) {
      el.status.textContent = window.moreLoad
        ? moreLoad.say((err && err.message) || 'Publish failed')
        : ((err && err.message) || 'Publish failed');
    } finally {
      if (window.moreLoad) moreLoad.action(pubBtn, false);
    }
  });

  function paintLiveChip() {
    const chip = document.getElementById('live-chip');
    if (!chip) return;
    const url = (typeof WriterPublish !== 'undefined') ? WriterPublish.lastUrl(doc) : '';
    if (url) {
      chip.hidden = false;
      chip.href = url;
      chip.title = url;
    } else {
      chip.hidden = true;
    }
  }

  async function bootOrFail() {
    try {
      await boot();
    } catch (err) {
      const msg = window.moreLoad
        ? moreLoad.say((err && err.message) || 'Couldn’t open this form')
        : ((err && err.message) || 'Could not load form');
      el.status.textContent = msg;
      if (window.moreLoad) {
        moreLoad.fail(null, { message: msg, home: 'dashboard.html#writer', retry: bootOrFail });
      }
    }
  }
  bootOrFail();
})();
