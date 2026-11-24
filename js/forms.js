/* ═══════════════════════════════════════════════════════════════════
   forms.js  —  Form elements: canvas render, export, property panel
═══════════════════════════════════════════════════════════════════ */
(/** Initialize the forms module in its private scope. */ function (global) {
  'use strict';

  const FORM_TYPES = new Set([
    'form-container', 'form-input', 'form-textarea', 'form-select',
    'form-checkbox', 'form-radio', 'form-button', 'form-validation', 'form-db',
  ]);

  /** Check whether form type. Returns whether the condition matches. */
  function isFormType(type) {
    return FORM_TYPES.has(type);
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute field name. */
  function fieldName(el) {
    return el.name || el.field || (el.label || 'field').toLowerCase().replace(/\s+/g, '_');
  }

  /** Check whether form ref. */
  function needsFormRef(type) {
    return type !== 'form-container' && type !== 'form-validation';
  }

  /** Pick form id for a new field: sole form on page, or nearest / containing form-container. */
  function inferFormRef(el, elements) {
    const forms = Object.values(elements || {}).filter(/** Reuse f and check f.type against form-container and select f.form name. */ function (f) {
      return f && f.type === 'form-container' && f.formName;
    });
    if (!forms.length) return '';
    if (forms.length === 1) return forms[0].formName;
    const cx = (el.x || 0) + (el.width || 0) / 2;
    const cy = (el.y || 0) + (el.height || 0) / 2;
    let best = null;
    let bestScore = Infinity;
    forms.forEach(/** Update bestScore, best from forms. */ function (form) {
      const inside = cx >= form.x && cx <= form.x + (form.width || 0) &&
        cy >= form.y && cy <= form.y + (form.height || 0);
      const fx = form.x + (form.width || 0) / 2;
      const fy = form.y + (form.height || 0) / 2;
      const score = inside ? 0 : (cx - fx) * (cx - fx) + (cy - fy) * (cy - fy);
      if (score < bestScore) {
        bestScore = score;
        best = form;
      }
    });
    return best ? best.formName : '';
  }

  /** Compute unique form name. */
  function uniqueFormName(elements) {
    const used = new Set(Object.values(elements || {})
      .filter(/** Reuse f and check f.type against form-container and select f.form name. */ function (f) { return f && f.type === 'form-container' && f.formName; })
      .map(/** Select f.form name. */ function (f) { return f.formName; }));
    let base = 'my-form';
    if (!used.has(base)) return base;
    let n = 2;
    while (used.has(base + '-' + n)) n++;
    return base + '-' + n;
  }

  /** Compute page forms. Returns a derived array. */
  function pageForms(elements) {
    return Object.values(elements || {}).filter(/** Reuse el and exclude el. group child and check el.type against form-container. */ function (el) {
      return el && !el._groupChild && el.type === 'form-container';
    });
  }

  // Rename the owner and its references in one undoable document change.
  /** Compute rename form. Records undo history and marks the document as changed. */
  function renameForm(id, name) {
    const elements = State.peekElements(), form = elements[id];
    if (!form || form._groupChild || form.type !== 'form-container') return 'Select a form to rename.';
    name = String(name || '').trim();
    if (!name || /\s/.test(name)) return 'Use a non-empty form name without spaces.';
    if (pageForms(elements).some(/** Complete pageForms.some. */ function (other) { return other.id !== id && (other.formName || 'form-' + other.id) === name; })) return 'Another form already uses this name.';
    const previous = form.formName || 'form-' + form.id;
    if (previous === name) return '';
    const updates = [];
    Object.values(elements).forEach(/** Apply visit to this entry. */ function (root) {
      if (root._groupChild) return;
      const copy = JSON.parse(JSON.stringify(root)); let changed = false;
      /** Visit el. */
      function visit(el) {
        if (el.id === id) { el.formName = name; changed = true; }
        if (el.formRef === previous) { el.formRef = name; changed = true; }
        (el.children || []).forEach(visit);
      }
      visit(copy); if (changed) updates.push(copy);
    });
    State.pushHistory();
    updates.forEach(/** Apply State.updateElementSilent to this entry. */ function (el) { State.updateElementSilent(el.id, el); });
    State.notifyElements(); State.markDirty();
    if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
    return '';
  }

  /** Apply base styles. */
  function applyBaseStyles(node, el) {
    node.style.width = '100%';
    node.style.height = '100%';
    node.style.boxSizing = 'border-box';
    node.style.fontFamily = el.fontFamily || 'Geist, system-ui, sans-serif';
    node.style.fontSize = (el.fontSize || 14) + 'px';
    node.style.color = el.color || '#111827';
    node.style.background = el.fill || '#ffffff';
    node.style.border = '1px solid ' + (el.borderColor || '#D1D5DB');
    node.style.borderRadius = (el.cornerRadius != null ? el.cornerRadius : (el.borderRadius || 6)) + 'px';
    node.style.outline = 'none';
    node.style.transition = 'border-color 0.15s, box-shadow 0.15s';
  }

  /** Compute accessible name. */
  function accessibleName(el) {
    const label=String(el.fieldLabel || el.label || '').trim();
    return (label && !/^form-(input|textarea|select|db)$/.test(label) ? label : '') || placeholder(el) || (el.inputType==='email'?'Email':el.inputType==='password'?'Password':fieldName(el));
  }

  /** Compute stamp control. */
  function stampControl(node, el) {
    node.setAttribute('aria-label', accessibleName(el));
    if (supportsFieldLabels(el.type)) {
      node.id = controlId(el);
      if (el.helperText) node.setAttribute('aria-describedby', controlId(el) + '-help');
      if (el.showFieldLabel || el.helperText) node.style.cssText += ';flex:1 1 auto;min-height:24px;height:0;';
    }
    node.setAttribute('data-more-field', fieldName(el));
    if (el.required) node.required = true;
    if (el.minLength != null) node.minLength = el.minLength;
    if (el.maxLength != null) node.maxLength = el.maxLength;
    if (el.pattern) node.pattern = el.pattern;
    if (el.formRef) node.setAttribute('form', el.formRef);
    if (el.variableName || el.field) {
      node.setAttribute('data-sv-variable', el.variableName || el.field);
    }
  }

  /** Compute placeholder. */
  function placeholder(el) {
    return el.placeholder || (el.text && el.type !== 'form-checkbox' ? el.text : '') || '';
  }

  /** Load variable value. Returns the result of moreFormRuntime.getVar. */
  function loadVariableValue(el) {
    var key = el.variableName || el.field;
    if (!key || typeof moreFormRuntime === 'undefined') return el.defaultValue || '';
    return moreFormRuntime.getVar(key);
  }

  /** Compute submission url. */
  function submissionUrl(value) {
    if (typeof value !== 'string' || !value.trim() || /[\x00-\x1f\x7f]/.test(value)) return '';
    try { return ['http:', 'https:'].includes(new URL(value, 'https://more.invalid/').protocol) ? value.trim() : ''; } catch (_) { return ''; }
  }

  function projectConnection(){
    const fileId=(typeof ApiBridge!=='undefined'&&ApiBridge.fileId)||'';
    if(!fileId)return null;
    try{const base=new URL(String(global._more_API_BASE||location.origin),location.origin).href.replace(/\/$/,'');return {fileId,base,url:base+'/forms/'+encodeURIComponent(fileId)+'/submit'};}catch(_){return null;}
  }

  async function viewProjectResponses(){
    const connection=projectConnection();if(!connection)return;
    document.getElementById('more-form-responses')?.remove();
    const dialog=document.createElement('dialog');dialog.id='more-form-responses';dialog.style.cssText='max-width:800px;width:85vw;border:1px solid #ddd;border-radius:12px;padding:24px;background:#fff;color:#17233e';
    dialog.innerHTML='<h2>Project responses</h2><button type="button">Close</button><div role="status">Loading responses…</div>';
    dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());document.body.appendChild(dialog);dialog.showModal();
    try{
      const token=localStorage.getItem('more_api_token')||'';
      const response=await fetch(connection.base+'/files/'+encodeURIComponent(connection.fileId)+'/form-responses',{headers:{Authorization:'Bearer '+token}});
      const result=await response.json();if(!response.ok)throw Error(result.error||'Could not load responses.');
      const area=dialog.querySelector('[role=status]');area.textContent='';
      if(!result.responses?.length){area.textContent='No responses yet.';return;}
      for(const row of result.responses){const article=document.createElement('article');article.style.cssText='padding:16px 0;border-top:1px solid #ddd;white-space:pre-wrap';article.textContent=[row.created_at,...Object.entries(row.payload||{}).map(([key,value])=>key+': '+String(value))].join('\n');area.appendChild(article);}
    }catch(error){dialog.querySelector('[role=status]').textContent=error.message;}
  }

  /** Compute form attributes. */
  function formAttributes(el) {
    const project=el.formDestination==='project'&&!el.formAction;
    const action = submissionUrl(el.formAction)||(project?projectConnection()?.url||'':''), id = el.formName || 'form-' + el.id;
    return (project?' data-more-project-form="1"':'') + ' id="' + esc(id) + '" name="' + esc(id) + '" action="' + esc(action || '#') + '" method="' + (!project && el.formMethod === 'get' ? 'get' : 'post') + '"' +
      (el.nativeValidation === false ? ' novalidate' : '') + ' data-more-form="1" data-more-connected="' + (action ? '1' : '0') +
      '" data-more-submit-mode="' + (!project && el.formSubmitMode === 'navigate' ? 'navigate' : 'inline') + '" data-more-success="' + esc(el.formSuccessMessage || 'Your submission was accepted.') +
      '" data-more-error="' + esc(el.formErrorMessage || 'Unable to submit. Please try again.') + '"';
  }

  // Self-contained: this same function is embedded in standalone HTML exports.
  /** Compute submission runtime. */
  function submissionRuntime() {
    function statusStyle(node) {
      const host = node.ownerDocument.defaultView;
      const api = host.MoreExportStyles || host.ExportStyleRuntime.install(host);
      return api.forElement(node);
    }
    document.querySelectorAll('form[data-more-form]').forEach(/** Update form.dataset.moreSubmitBound from document.querySelectorAll. */ function (form) {
      if (form.dataset.moreSubmitBound) return;
      form.dataset.moreSubmitBound = '1';
      let pending = false;
      /** Compute status. */
      function status(message, state) {
        let node = form.querySelector('.more-form-status');
        if (!node) {
          node = document.createElement('p'); node.className = 'more-form-status';
          statusStyle(node).cssText = 'position:absolute;left:12px;right:12px;bottom:8px;margin:0;font:12px/1.4 system-ui,sans-serif;' + (form.dataset.moreProjectForm==='1'?'background:#fff;padding:6px 8px;border-radius:4px;':'');
          form.appendChild(node);
        }
        node.setAttribute('role', state === 'error' ? 'alert' : 'status');
        node.setAttribute('aria-live', state === 'error' ? 'assertive' : 'polite');
        node.dataset.state = state; node.textContent = message;
        statusStyle(node).color = state === 'error' ? '#b42318' : '#166534';
      }
      form.addEventListener('submit', /** Handle submit for form; run form.checkValidity and event.preventDefault. Performs a network request. */ async function (event) {
        if (event.defaultPrevented) return;
        if (!form.noValidate && !form.checkValidity()) { event.preventDefault(); form.reportValidity(); return; }
        if (form.dataset.moreConnected !== '1') { event.preventDefault(); status(form.dataset.moreProjectForm==='1'?'Save this project to connect its response inbox.':'Add a submission URL to connect this form.', 'error'); return; }
        if (form.dataset.moreSubmitMode === 'navigate') return;
        event.preventDefault(); if (pending) return; pending = true;
        const controls = Array.from(form.elements).filter(/** Check node.type against submit. */ function (node) { return node.type === 'submit'; });
        const disabled = controls.map(/** Select node.disabled. */ function (node) { return node.disabled; });
        const data = new FormData(form);
        if(form.dataset.moreProjectForm==='1')data.set('_more_form',form.id);
        controls.forEach(/** Update node.disabled from controls. */ function (node) { node.disabled = true; }); form.setAttribute('aria-busy', 'true'); status('Submitting…', 'loading');
        const controller = new AbortController(), timer = setTimeout(/** Defer controller.abort until this scheduled callback. */ function () { controller.abort(); }, 15000);
        try {
          const method = form.method.toUpperCase(), url = new URL(form.getAttribute('action'), document.baseURI);
          const options = { method: method, headers: { Accept: 'application/json' }, signal: controller.signal };
          if (method === 'GET') data.forEach(/** Apply url.searchParams.append to this entry. */ function (value, key) { if (typeof value === 'string') url.searchParams.append(key, value); });
          else options.body = form.dataset.moreProjectForm === '1' ? new URLSearchParams(data) : data;
          const response = form.dataset.moreProjectForm==='1' && typeof window.moreProjectFormSubmit==='function'
            ? await window.moreProjectFormSubmit(form.id,new URLSearchParams(data).toString()) : await fetch(url, options); if (!response.ok) throw new Error('Submission rejected');
          status(form.dataset.moreSuccess, 'success');
        } catch (_) { status(form.dataset.moreError, 'error'); }
        finally { clearTimeout(timer); pending = false; form.removeAttribute('aria-busy'); controls.forEach(/** Update node.disabled from controls. */ function (node, i) { node.disabled = disabled[i]; }); }
      });
    });
  }

  /* ── Canvas renderers ─────────────────────────────────────────── */
  const renderers = {

    'form-container': /** Compute form container. */ function (container, el) {
      const form = document.createElement('form');
      const attrs = document.createElement('div');
      attrs.innerHTML = '<form' + formAttributes(el) + '></form>';
      Array.from(attrs.firstElementChild.attributes).forEach(/** Apply form.setAttribute to this entry. */ function (attr) { form.setAttribute(attr.name, attr.value); });
      form.style.width = '100%';
      form.style.height = '100%';
      form.style.boxSizing = 'border-box';
      form.style.border = '1px dashed #93C5FD';
      form.style.borderRadius = (el.borderRadius || 8) + 'px';
      form.style.background = el.fill || 'rgba(239,246,255,0.35)';
      form.style.padding = (el.padding || 12) + 'px';
      form.style.display = 'flex';
      form.style.flexDirection = 'column';
      form.style.gap = '8px';
      form.style.alignItems = 'stretch';
      form.style.justifyContent = 'flex-start';
      const title = document.createElement('div');
      title.textContent = el.label || 'Form';
      title.style.fontSize = '11px';
      title.style.fontWeight = '600';
      title.style.color = '#1D4ED8';
      title.style.opacity = '0.85';
      form.appendChild(title);
      const hint = document.createElement('div');
      hint.textContent = el.formName ? ('name="' + el.formName + '"') : 'Drop fields inside or link via Form ref';
      hint.style.fontSize = '10px';
      hint.style.color = '#64748B';
      form.appendChild(hint);
      if (el.formName) form.id = el.formName;
      container.appendChild(form);
    },

    'form-input': /** Compute form input. */ function (container, el) {
      const input = document.createElement('input');
      input.type = el.inputType || 'text';
      input.placeholder = placeholder(el);
      input.disabled = !!el.disabled;
      input.readOnly = !!el.readOnly;
      applyBaseStyles(input, el);
      input.style.padding = '0 10px';
      stampControl(input, el);
      const val = loadVariableValue(el);
      if (val !== '') input.value = val;
      appendField(container, input, el);
    },

    'form-textarea': /** Compute form textarea. */ function (container, el) {
      const ta = document.createElement('textarea');
      ta.placeholder = placeholder(el);
      ta.disabled = !!el.disabled;
      ta.readOnly = !!el.readOnly;
      ta.rows = el.rows || 3;
      applyBaseStyles(ta, el);
      ta.style.padding = '8px 10px';
      ta.style.resize = el.resize || 'vertical';
      ta.style.height = '100%';
      stampControl(ta, el);
      const val = loadVariableValue(el);
      if (val !== '') ta.value = val;
      appendField(container, ta, el);
    },

    'form-select': /** Compute form select. */ function (container, el) {
      const sel = document.createElement('select');
      sel.disabled = !!el.disabled;
      applyBaseStyles(sel, el);
      sel.style.padding = '0 10px';
      sel.style.cursor = 'pointer';
      stampControl(sel, el);
      (el.options || [{ label: 'Option 1', value: '1' }]).forEach(/** Update opt.value, opt.textContent, opt.selected from the current entry. */ function (o) {
        const opt = document.createElement('option');
        opt.value = o.value != null ? o.value : o.label;
        opt.textContent = o.label || o.value || '';
        if (o.selected) opt.selected = true;
        sel.appendChild(opt);
      });
      appendField(container, sel, el);
    },

    'form-checkbox': /** Compute form checkbox. */ function (container, el) {
      const label = document.createElement('label');
      label.style.display = 'flex';
      label.style.alignItems = 'center';
      label.style.gap = '8px';
      label.style.width = '100%';
      label.style.height = '100%';
      label.style.cursor = 'pointer';
      label.style.fontFamily = el.fontFamily || 'Geist, system-ui, sans-serif';
      label.style.fontSize = (el.fontSize || 14) + 'px';
      label.style.color = el.color || '#111827';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!el.checked;
      cb.disabled = !!el.disabled;
      cb.style.width = '16px';
      cb.style.height = '16px';
      cb.style.flexShrink = '0';
      cb.style.accentColor = el.accentColor || '#4f46e5';
      stampControl(cb, el);
      const span = document.createElement('span');
      span.textContent = el.label || el.text || 'Checkbox';
      label.appendChild(cb);
      label.appendChild(span);
      container.appendChild(label);
    },

    'form-radio': /** Compute form radio. */ function (container, el) {
      const wrap = document.createElement('div');
      wrap.style.display = 'flex';
      wrap.style.flexDirection = el.direction === 'horizontal' ? 'row' : 'column';
      wrap.style.gap = '8px';
      wrap.style.width = '100%';
      wrap.style.height = '100%';
      wrap.style.fontFamily = el.fontFamily || 'Geist, system-ui, sans-serif';
      wrap.style.fontSize = (el.fontSize || 14) + 'px';
      wrap.style.color = el.color || '#111827';
      const groupName = el.name || fieldName(el);
      (el.options || [{ label: 'Option 1', value: '1' }]).forEach(/** Update lbl.style.display, lbl.style.alignItems, lbl.style.gap from the current entry. */ function (o) {
        const lbl = document.createElement('label');
        lbl.style.display = 'flex';
        lbl.style.alignItems = 'center';
        lbl.style.gap = '6px';
        lbl.style.cursor = 'pointer';
        const r = document.createElement('input');
        r.type = 'radio';
        r.name = groupName;
        r.value = o.value != null ? o.value : o.label;
        r.checked = !!o.selected;
        r.disabled = !!el.disabled;
        r.style.accentColor = el.accentColor || '#4f46e5';
        stampControl(r, el);
        const span = document.createElement('span');
        span.textContent = o.label || o.value || '';
        lbl.appendChild(r);
        lbl.appendChild(span);
        wrap.appendChild(lbl);
      });
      container.appendChild(wrap);
    },

    'form-button': /** Compute form button. */ function (container, el) {
      const btn = document.createElement('button');
      btn.textContent = el.label || el.text || 'Button';
      btn.disabled = !!el.disabled;
      btn.type = el.buttonType || 'button';
      const variant = el.variant || 'primary';
      const bg = el.fill || (variant === 'primary' ? '#4f46e5' : variant === 'secondary' ? '#f3f4f6' : 'transparent');
      const fg = el.color || (variant === 'primary' ? '#ffffff' : '#111827');
      const border = el.borderColor || (variant === 'outline' ? '#D1D5DB' : 'transparent');
      btn.style.width = '100%';
      btn.style.height = '100%';
      btn.style.boxSizing = 'border-box';
      btn.style.background = bg;
      btn.style.color = fg;
      btn.style.border = '1px solid ' + border;
      btn.style.borderRadius = (el.cornerRadius != null ? el.cornerRadius : (el.borderRadius || 6)) + 'px';
      btn.style.fontFamily = el.fontFamily || 'Geist, system-ui, sans-serif';
      btn.style.fontSize = (el.fontSize || 14) + 'px';
      btn.style.fontWeight = el.fontWeight || '500';
      btn.style.cursor = el.disabled ? 'not-allowed' : 'pointer';
      btn.style.outline = 'none';
      if (el.formRef) btn.setAttribute('form', el.formRef);
      if (el.linkUrl) {
        btn.setAttribute('data-sv-link-url', el.linkUrl);
        btn.setAttribute('data-sv-link-target', el.linkTarget || (el.openInNewTab === false ? '_self' : '_blank'));
      }
      const stateClass = 'more-button-' + String(el.id).replace(/[^a-zA-Z0-9_-]/g, '_');
      btn.classList.add(stateClass);
      const style = document.createElement('style'); style.textContent = buttonStateCSS('.' + stateClass, el); container.appendChild(style);
      container.appendChild(btn);
    },

    'form-validation': /** Compute form validation. */ function (container, el) {
      const msg = document.createElement('div');
      const type = el.validationType || 'error';
      const colors = {
        error: { bg: '#FEF2F2', border: '#FCA5A5', text: '#B91C1C' },
        success: { bg: '#F0FDF4', border: '#86EFAC', text: '#15803D' },
        warning: { bg: '#FFFBEB', border: '#FCD34D', text: '#B45309' },
        info: { bg: '#EFF6FF', border: '#93C5FD', text: '#1D4ED8' },
      };
      const c = colors[type] || colors.error;
      msg.setAttribute('role', type === 'error' ? 'alert' : 'status');
      msg.style.width = '100%';
      msg.style.height = '100%';
      msg.style.boxSizing = 'border-box';
      msg.style.background = c.bg;
      msg.style.border = '1px solid ' + c.border;
      msg.style.borderRadius = (el.cornerRadius || 6) + 'px';
      msg.style.color = c.text;
      msg.style.fontFamily = el.fontFamily || 'Geist, system-ui, sans-serif';
      msg.style.fontSize = (el.fontSize || 13) + 'px';
      msg.style.padding = '6px 10px';
      msg.style.display = el.validationVisible ? 'flex' : 'none';
      msg.style.alignItems = 'center';
      msg.textContent = el.message || el.text || 'Validation message';
      container.appendChild(msg);
    },

    'form-db': /** Compute form db. */ function (container, el) {
      const wrap = document.createElement('div');
      wrap.style.position = 'relative';
      wrap.style.width = '100%';
      wrap.style.height = '100%';
      const input = document.createElement('input');
      input.type = el.inputType || 'text';
      input.placeholder = placeholder(el) || el.field || 'Bound field';
      input.disabled = !!el.disabled;
      applyBaseStyles(input, el);
      input.style.padding = '0 32px 0 10px';
      input.style.background = el.fill || '#F9FAFB';
      stampControl(input, el);
      const val = loadVariableValue(el);
      if (val !== '') input.value = val;
      else if (el.defaultValue) input.value = el.defaultValue;
      const badge = document.createElement('span');
      badge.textContent = '⛁';
      badge.title = (el.variableName || el.field) ? ('Variable: ' + (el.variableName || el.field)) : 'DB linked';
      badge.style.position = 'absolute';
      badge.style.right = '8px';
      badge.style.top = '50%';
      badge.style.transform = 'translateY(-50%)';
      badge.style.fontSize = '14px';
      badge.style.pointerEvents = 'none';
      badge.style.opacity = '0.55';
      appendField(wrap, input, el);
      wrap.appendChild(badge);
      container.appendChild(wrap);
    },
  };

  /* ── HTML export (codegen / zip) ──────────────────────────────── */
  /** Export inner html. Returns the result of fieldDecoration. */
  function exportInnerHTML(el, scope) {
    if (scope) el = Object.assign({}, el, { _formControlId: 'more-control-' + scope });
    return fieldDecoration(el, exportControlHTML(el));
  }

  /** Export control html. */
  function exportControlHTML(el) {
    const name = fieldName(el);
    const accessible = ' aria-label="' + esc(accessibleName(el)) + '"' + (supportsFieldLabels(el.type) ?
      ' id="' + esc(controlId(el)) + '"' + (el.helperText ? ' aria-describedby="' + esc(controlId(el) + '-help') + '"' : '') +
      (el.showFieldLabel || el.helperText ? ' style="flex:1 1 auto;min-height:24px;height:0;"' : '') : '');
    const req = el.required ? ' required' : '';
    const ro = el.readOnly ? ' readonly' : '';
    const dis = el.disabled ? ' disabled' : '';
    const ph = placeholder(el);
    const formAttr = el.formRef ? ' form="' + esc(el.formRef) + '"' : '';
    const varAttr = (el.variableName || el.field)
      ? ' data-sv-variable="' + esc(el.variableName || el.field) + '"' : '';
    const minL = el.minLength != null ? ' minlength="' + el.minLength + '"' : '';
    const maxL = el.maxLength != null ? ' maxlength="' + el.maxLength + '"' : '';
    const pat = el.pattern ? ' pattern="' + esc(el.pattern) + '"' : '';

    switch (el.type) {
      case 'form-container':
        return '';
      case 'form-input':
        return '<input type="' + esc(el.inputType || 'text') + '" name="' + esc(name) + '"' +
          (ph ? ' placeholder="' + esc(ph) + '"' : '') + accessible + formAttr + varAttr + req + ro + dis + minL + maxL + pat +
          (el.defaultValue ? ' value="' + esc(el.defaultValue) + '"' : '') + ' />';
      case 'form-textarea':
        return '<textarea name="' + esc(name) + '"' +
          (ph ? ' placeholder="' + esc(ph) + '"' : '') + accessible + formAttr + varAttr + req + ro + dis + minL + maxL + pat +
          ' rows="' + (el.rows || 3) + '">' + esc(el.defaultValue || '') + '</textarea>';
      case 'form-select': {
        let opts = (el.options || [{ label: 'Option 1', value: '1' }]).map(/** Complete map; run esc. */ function (o) {
          const sel = o.selected ? ' selected' : '';
          return '<option value="' + esc(o.value != null ? o.value : o.label) + '"' + sel + '>' +
            esc(o.label || o.value || '') + '</option>';
        }).join('\n  ');
        return '<select name="' + esc(name) + '"' + accessible + formAttr + varAttr + req + dis + '>\n  ' + opts + '\n</select>';
      }
      case 'form-checkbox':
        return '<label style="display:flex;align-items:center;gap:8px;height:100%;cursor:pointer;">' +
          '<input type="checkbox" name="' + esc(name) + '"' + (el.checked ? ' checked' : '') + formAttr + varAttr + req + dis + ' />' +
          '<span>' + esc(el.label || el.text || 'Checkbox') + '</span></label>';
      case 'form-radio': {
        const gname = esc(el.name || name);
        return (el.options || [{ label: 'Option 1', value: '1' }]).map(/** Complete map; run esc. */ function (o) {
          return '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;margin-bottom:4px;">' +
            '<input type="radio" name="' + gname + '" value="' + esc(o.value != null ? o.value : o.label) + '"' +
            (o.selected ? ' checked' : '') + formAttr + req + dis + ' />' +
            '<span>' + esc(o.label || o.value || '') + '</span></label>';
        }).join('\n');
      }
      case 'form-button': {
        var linkAttr = el.linkUrl
          ? ' data-sv-link-url="' + esc(el.linkUrl) + '" data-sv-link-target="' +
            esc(el.linkTarget || (el.openInNewTab === false ? '_self' : '_blank')) + '"'
          : '';
        return '<button type="' + esc(el.buttonType || 'button') + '"' + formAttr + dis + linkAttr + '>' +
          esc(el.label || el.text || 'Button') + '</button>';
      }
      case 'form-validation':
        return '<div role="' + (el.validationType === 'error' ? 'alert' : 'status') + '" class="sv-validation"' +
          ' style="display:' + (el.validationVisible ? 'flex' : 'none') + ';align-items:center;height:100%;padding:6px 10px;">' +
          esc(el.message || el.text || 'Validation message') + '</div>';
      case 'form-db':
        return '<input type="' + esc(el.inputType || 'text') + '" name="' + esc(name) + '"' + varAttr + formAttr +
          (ph ? ' placeholder="' + esc(ph) + '"' : '') + accessible + req + ro + dis + minL + maxL + pat +
          (el.defaultValue ? ' value="' + esc(el.defaultValue) + '"' : '') + ' data-sv-db="1" />';
      default:
        return '<!-- unknown form type -->';
    }
  }

  /** Compute state color. Returns the value selected by the condition. */
  function stateColor(value) {
    return typeof value === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value) ? value : '';
  }

  /** Compute button state css. Returns the result of lines.join. */
  function buttonStateCSS(selector, el) {
    const lines = [selector + '{transition:background-color 120ms ease,color 120ms ease;}',
      selector + ':focus-visible{outline:2px solid #6d4aff !important;outline-offset:3px;}',
      selector + ':disabled{cursor:not-allowed;opacity:.55;}'];
    const selectors = {hover: ':hover:not(:disabled)', focus: ':focus-visible:not(:disabled)', active: ':active:not(:disabled)', disabled: ':disabled'};
    Object.keys(selectors).forEach(/** Apply stateColor to this entry. */ function (state) {
      const values = (el.buttonStates || {})[state] || {}, rules = [];
      if (stateColor(values.fill)) rules.push('background:' + values.fill + ' !important');
      if (stateColor(values.color)) rules.push('color:' + values.color + ' !important');
      if (rules.length) lines.push(selector + selectors[state] + '{' + rules.join(';') + ';}');
    });
    lines.push('@media(prefers-reduced-motion:reduce){' + selector + '{transition:none;}}');
    return lines.join('\n');
  }

  /** Check whether field states. Returns the result of includes. */
  function supportsFieldStates(type) {
    return ['form-input', 'form-textarea', 'form-select', 'form-db'].includes(type);
  }

  /** Compute field state css. Returns the result of rules.join. */
  function fieldStateCSS(selector, el) {
    const rules = [selector + '{transition:border-color 120ms ease,background-color 120ms ease,color 120ms ease;}',
      selector + ':focus-visible{outline:2px solid #6d4aff !important;outline-offset:2px;}',
      selector + ':user-invalid:not(:disabled){border-color:#b42318 !important;}',
      selector + ':disabled{cursor:not-allowed;opacity:.55;}'];
    const states = {focus: ':focus-visible:not(:disabled)', invalid: ':user-invalid:not(:disabled)', disabled: ':disabled'};
    Object.keys(states).forEach(/** Apply forEach to this entry. */ function (state) {
      const values = (el.fieldStates || {})[state] || {}, declarations = [];
      [['fill','background'],['color','color'],['borderColor','border-color']].forEach(/** Apply stateColor to this entry. */ function (pair) {
        if (stateColor(values[pair[0]])) declarations.push(pair[1] + ':' + values[pair[0]] + ' !important');
      });
      if (declarations.length) rules.push(selector + states[state] + '{' + declarations.join(';') + ';}');
    });
    rules.push('@media(prefers-reduced-motion:reduce){' + selector + '{transition:none !important;}}');
    return rules.join('\n');
  }

  /** Check whether field labels. Returns the result of includes. */
  function supportsFieldLabels(type) { return ['form-input','form-textarea','form-select'].includes(type); }
  /** Compute control id. */
  function controlId(el) { return el._formControlId || 'more-control-' + el.id; }

  /** Compute field decoration. */
  function fieldDecoration(el, content) {
    if (!supportsFieldLabels(el.type) || (!el.showFieldLabel && !el.helperText)) return content;
    const label = el.showFieldLabel ? '<label for="' + esc(controlId(el)) + '" style="flex:none;font:500 12px/16px system-ui,sans-serif;color:inherit;overflow-wrap:anywhere;">' +
      esc(accessibleName(el)) + (el.required ? ' <span aria-hidden="true">*</span>' : '') + '</label>' : '';
    const help = el.helperText ? '<span id="' + esc(controlId(el) + '-help') + '" style="flex:none;font:11px/15px system-ui,sans-serif;color:inherit;overflow-wrap:anywhere;">' + esc(el.helperText) + '</span>' : '';
    return '<div class="more-field-shell" style="display:flex;flex-direction:column;gap:4px;width:100%;height:100%;box-sizing:border-box;text-align:left;">' + label + content + help + '</div>';
  }

  /** Append field. */
  function appendField(container, node, el) {
    if (supportsFieldStates(el.type)) {
      const name = 'more-field-' + String(el.id).replace(/[^a-zA-Z0-9_-]/g, '_');
      node.classList.add(name);
      const style = document.createElement('style'); style.textContent = fieldStateCSS('.' + name, el); container.appendChild(style);
    }
    if (supportsFieldLabels(el.type) && (el.showFieldLabel || el.helperText)) {
      const holder = document.createElement('div');
      holder.innerHTML = fieldDecoration(el, '<span data-more-field-slot></span>');
      holder.querySelector('[data-more-field-slot]').replaceWith(node);
      container.appendChild(holder.firstElementChild);
    } else container.appendChild(node);
  }

  /** Export field css. Returns the result of lines.join. */
  function exportFieldCSS(className, el) {
    const r = el.cornerRadius != null ? el.cornerRadius : (el.borderRadius || 6);
    const lines = [
      '.' + className + ' input, .' + className + ' textarea, .' + className + ' select, .' + className + ' button {',
      '  width: 100%; height: 100%; box-sizing: border-box;',
      '  font-family: ' + (el.fontFamily || 'Geist, system-ui, sans-serif') + ';',
      '  font-size: ' + (el.fontSize || 14) + 'px;',
      '  color: ' + (el.color || '#111827') + ';',
      '  background: ' + (el.fill || '#ffffff') + ';',
      '  border: 1px solid ' + (el.borderColor || '#D1D5DB') + ';',
      '  border-radius: ' + r + 'px;',
      '  padding: 0 10px;',
      '}',
      '.' + className + ' textarea { padding: 8px 10px; resize: vertical; }',
      '.' + className + ' button { cursor: pointer; font-weight: 500; }',
    ];
    if (supportsFieldStates(el.type)) {
      ['input','textarea','select'].forEach(/** Apply fieldStateCSS to this entry. */ function (tag) { lines.push(fieldStateCSS('.' + className + ' ' + tag, el)); });
    }
    if (el.type === 'form-button') {
      lines.push(buttonStateCSS('.' + className + ' button', el));
      const variant = el.variant || 'primary';
      const bg = el.fill || (variant === 'primary' ? '#4f46e5' : '#f3f4f6');
      const fg = el.color || (variant === 'primary' ? '#ffffff' : '#111827');
      const border = variant === 'outline' ? '1px solid ' + (el.borderColor || '#D1D5DB') : 'none';
      lines.push('.' + className + ' button { background: ' + bg + '; color: ' + fg + '; border: ' + border + '; font-weight: ' + (el.fontWeight || 500) + '; }');
    }
    if (el.type === 'form-container') {
      lines.push('.' + className + ' form { width: 100%; height: 100%; border: 1px solid #E5E7EB; border-radius: ' + r + 'px; padding: ' + (el.padding || 12) + 'px; }');
    }
    return lines.join('\n');
  }

  /** Compute semantic export tag. */
  function semanticExportTag(type) {
    if (type === 'form-container') return 'form';
    return 'div';
  }

  /* ── Presets for components sidebar ───────────────────────────── */
  const PRESETS = [
    { comp: 'Form', icon: '▣', w: 360, h: 280, def: { type: 'form-container', label: 'Form', formName: 'my-form', fill: 'rgba(239,246,255,0.35)', borderRadius: 8, padding: 12 } },
    { comp: 'Input', icon: '▭', w: 280, h: 44, def: { type: 'form-input', label: 'Email', inputType: 'email', placeholder: 'you@example.com', fill: '#F9FAFB', borderColor: '#D1D5DB', cornerRadius: 8 } },
    { comp: 'Textarea', icon: '▤', w: 320, h: 96, def: { type: 'form-textarea', label: 'Message', placeholder: 'Your message…', rows: 4, fill: '#F9FAFB', borderColor: '#D1D5DB', cornerRadius: 8 } },
    { comp: 'Select', icon: '▾', w: 240, h: 44, def: { type: 'form-select', label: 'Country', options: [{ label: 'United States', value: 'us' }, { label: 'Canada', value: 'ca' }, { label: 'United Kingdom', value: 'uk' }], fill: '#fff', borderColor: '#D1D5DB', cornerRadius: 8 } },
    { comp: 'Checkbox', icon: '☑', w: 200, h: 32, def: { type: 'form-checkbox', label: 'I agree to terms', checked: false } },
    { comp: 'Radio', icon: '◎', w: 220, h: 72, def: { type: 'form-radio', label: 'Plan', name: 'plan', options: [{ label: 'Free', value: 'free', selected: true }, { label: 'Pro', value: 'pro' }] } },
    { comp: 'Submit', icon: '■', w: 160, h: 44, def: { type: 'form-button', label: 'Submit', buttonType: 'submit', variant: 'primary', fill: '#4f46e5', color: '#fff', cornerRadius: 8 } },
    { comp: 'Reset', icon: '↺', w: 120, h: 44, def: { type: 'form-button', label: 'Reset', buttonType: 'reset', variant: 'secondary', fill: '#f3f4f6', color: '#111827', cornerRadius: 8 } },
    { comp: 'Link', icon: '↗', w: 160, h: 44, def: { type: 'form-button', label: 'Learn more', buttonType: 'button', variant: 'outline', fill: 'transparent', color: '#4f46e5', borderColor: '#4f46e5', cornerRadius: 8, linkUrl: 'https://example.com', openInNewTab: true } },
    { comp: 'Validation', icon: '!', w: 280, h: 36, def: { type: 'form-validation', label: 'Error', message: 'Please check this field.', validationType: 'error', validationVisible: false } },
    { comp: 'DB field', icon: '⛁', w: 280, h: 44, def: { type: 'form-db', label: 'User name', field: 'user_name', variableName: 'user_name', placeholder: 'Loaded from variable…', fill: '#F9FAFB', borderColor: '#D1D5DB', cornerRadius: 8 } },
  ];

  /** Create preset. Returns the value selected by the condition. */
  function createPreset(compName) {
    const p = PRESETS.find(/** Match x.comp to comp name. */ x => x.comp === compName);
    return p ? JSON.parse(JSON.stringify(p)) : null;
  }

  /* ── Property panel ───────────────────────────────────────────── */
  /** Compute populate panel. */
  function populatePanel(el) {
    const section = document.getElementById('prop-section-form');
    const body = document.getElementById('prop-section-form-body');
    if (!section || !body || !el || !isFormType(el.type)) return;

    const id = el.id;
    const patch = /** Compute patch. */ function (props, silent) {
      if (typeof State === 'undefined') return;
      const current = State.getElement(id);
      if (!current || Object.keys(props).every(/** Match json.stringify to json.stringify. */ function (key) { return JSON.stringify(current[key]) === JSON.stringify(props[key]); })) return;
      if (silent && State.updateElementSilent) State.updateElementSilent(id, props);
      else if (State.updateElement) State.updateElement(id, props);
      if (typeof Canvas !== 'undefined') {
        if (Canvas.renderElement) Canvas.renderElement(id);
        else if (Canvas.renderAll) Canvas.renderAll();
      }
    };

    const row = /** Compute row. */ function (label, control) {
      return '<div class="prop-field prop-field-full" style="margin-bottom:6px;"><label class="prop-label">' + label + '</label>' + control + '</div>';
    };

    let html = '';

    if (el.type === 'form-container') {
      html += row('Form name (id)', '<input class="prop-input" id="form-prop-name" type="text" value="' + esc(el.formName || '') + '" placeholder="login-form" />');
      html += row('Native validation', '<label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="form-prop-native-val"' + (el.nativeValidation !== false ? ' checked' : '') + ' /> Use browser validation</label>');
    }

    if (el.type === 'form-container') {
      if(el.formDestination==='project'&&!el.formAction){const connected=projectConnection();html+=row('Project inbox','<span style="font-size:12px">'+(connected?'Collects responses in this project.':'Save the project to connect responses.')+'</span><button type="button" class="prop-input" id="form-view-responses"'+(connected?'':' disabled')+'>View responses</button>');}
      html += row('Submission URL', '<input class="prop-input" id="form-prop-action" value="' + esc(el.formAction || '') + '" placeholder="https://your-service.example/submit" />');
      if(el.formDestination!=='project'||el.formAction)html += row('Method', '<select class="prop-select" id="form-prop-method"><option value="post">POST</option><option value="get"' + (el.formMethod === 'get' ? ' selected' : '') + '>GET</option></select>');
      if(el.formDestination!=='project'||el.formAction)html += row('After submit', '<select class="prop-select" id="form-prop-submit-mode"><option value="inline">Show feedback here</option><option value="navigate"' + (el.formSubmitMode === 'navigate' ? ' selected' : '') + '>Open response page</option></select>');
      html += row('Success message', '<input class="prop-input" id="form-prop-success" value="' + esc(el.formSuccessMessage || 'Your submission was accepted.') + '" />');
      html += row('Error message', '<input class="prop-input" id="form-prop-error" value="' + esc(el.formErrorMessage || 'Unable to submit. Please try again.') + '" />');
    }

    if (el.type === 'form-input' || el.type === 'form-db') {
      const types = ['text', 'email', 'password', 'number', 'tel', 'url', 'search', 'date'];
      html += row('Input type', '<select class="prop-select" id="form-prop-input-type">' +
        types.map(/** Complete types.map. */ function (t) { return '<option value="' + t + '"' + ((el.inputType || 'text') === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>');
    }

    if (el.type !== 'form-container' && el.type !== 'form-validation' && el.type !== 'form-radio' && el.type !== 'form-button') {
      html += row('Placeholder', '<input class="prop-input" id="form-prop-placeholder" type="text" value="' + esc(el.placeholder || '') + '" />');
      html += row('Field name', '<input class="prop-input" id="form-prop-field-name" type="text" value="' + esc(el.name || el.field || '') + '" />');
    }

    if (supportsFieldLabels(el.type)) {
      html += row('Visible label', '<label style="font-size:12px;"><input id="form-prop-show-label" type="checkbox"' + (el.showFieldLabel ? ' checked' : '') + ' /> Show label above field</label>');
      html += row('Label text', '<input class="prop-input" id="form-prop-field-label" value="' + esc(el.fieldLabel || '') + '" placeholder="' + esc(accessibleName(el)) + '" />');
      html += row('Helper text', '<textarea class="prop-textarea" id="form-prop-helper-text" rows="2" placeholder="Short instructions">' + esc(el.helperText || '') + '</textarea>');
    }

    if (needsFormRef(el.type)) {
      const forms = pageForms(State.peekElements()), ref = el.formRef || '';
      const known = forms.some(/** Complete forms.some. */ function (form) { return (form.formName || 'form-' + form.id) === ref; });
      html += row('Belongs to form', '<select class="prop-select" id="form-prop-form-ref"><option value="">Not connected</option>' +
        (!known && ref ? '<option selected value="' + esc(ref) + '">Missing form: ' + esc(ref) + '</option>' : '') +
        forms.map(/** Complete forms.map; run esc. */ function (form) { const name = form.formName || 'form-' + form.id; return '<option value="' + esc(name) + '"' + (ref === name ? ' selected' : '') + '>' + esc(name) + '</option>'; }).join('') + '</select>');
    }

    if (el.type === 'form-db' || el.type === 'form-input' || el.type === 'form-textarea') {
      html += row('Variable binding', '<input class="prop-input" id="form-prop-variable" type="text" value="' + esc(el.variableName || el.field || '') + '" placeholder="variable_name" />');
      html += row('Default value', '<input class="prop-input" id="form-prop-default" type="text" value="' + esc(el.defaultValue || '') + '" />');
    }

    if (['form-input','form-textarea','form-db','form-select','form-checkbox','form-radio'].includes(el.type)) {
      html += row('Required', '<label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="form-prop-required"' + (el.required ? ' checked' : '') + ' /> Required field</label>');
    }
    if (['form-input','form-textarea','form-db'].includes(el.type)) {
      ['minLength','maxLength'].forEach(/** Update html from the current entry. */ function (key) { html += row(key === 'minLength' ? 'Minimum characters' : 'Maximum characters', '<input class="prop-input" id="form-prop-' + key + '" type="number" min="0" value="' + (el[key] == null ? '' : el[key]) + '" />'); });
      html += row('Pattern (regex)', '<input class="prop-input" id="form-prop-pattern" type="text" value="' + esc(el.pattern || '') + '" placeholder="[A-Za-z]+" />');
    }

    if (el.type === 'form-textarea') {
      html += row('Rows', '<input class="prop-input" id="form-prop-rows" type="number" min="2" max="20" value="' + (el.rows || 3) + '" />');
    }

    if (el.type === 'form-select' || el.type === 'form-radio') {
      const optsText = (el.options || []).map(/** Complete map. */ function (o) { return (o.label || '') + '|' + (o.value != null ? o.value : o.label); }).join('\n');
      html += row('Options (label|value per line)', '<textarea class="prop-textarea" id="form-prop-options" rows="4" style="width:100%;font-size:11px;">' + esc(optsText) + '</textarea>');
    }

    if (el.type === 'form-checkbox') {
      html += row('Label', '<input class="prop-input" id="form-prop-checkbox-label" type="text" value="' + esc(el.label || el.text || '') + '" />');
      html += row('Checked', '<label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="form-prop-checked"' + (el.checked ? ' checked' : '') + ' /> Checked by default</label>');
    }

    if (el.type === 'form-button') {
      html += row('Label', '<input class="prop-input" id="form-prop-btn-label" type="text" value="' + esc(el.label || el.text || '') + '" />');
      html += '<details id="form-button-states"><summary style="font-size:12px;cursor:pointer;margin:8px 0;">Interaction appearances</summary>';
      [['hover','Hover'],['active','Pressed'],['focus','Keyboard focus'],['disabled','Disabled']].forEach(/** Apply forEach to this entry. */ function (pair) {
        const values = (el.buttonStates || {})[pair[0]] || {};
        ['fill','color'].forEach(/** Update html from the current entry. */ function (key) {
          html += row(pair[1] + (key === 'fill' ? ' background' : ' text'), '<input class="prop-input" id="form-state-' + pair[0] + '-' + key + '" value="' + esc(values[key] || '') + '" placeholder="Inherit · #3366ff" />');
        });
      });
      html += '<p style="font-size:11px;color:var(--color-text-secondary);">Leave blank to inherit. Test hover, press and Tab focus in Preview.</p></details>';
      html += row('Button type', '<select class="prop-select" id="form-prop-btn-type"><option value="button"' + ((el.buttonType || 'button') === 'button' ? ' selected' : '') + '>button (generic / link)</option><option value="submit"' + (el.buttonType === 'submit' ? ' selected' : '') + '>submit</option><option value="reset"' + (el.buttonType === 'reset' ? ' selected' : '') + '>reset</option></select>');
      if ((el.buttonType || 'button') === 'button') {
        html += row('Link URL', '<input class="prop-input" id="form-prop-link-url" type="url" value="' + esc(el.linkUrl || '') + '" placeholder="https://example.com" />');
        html += row('Open in new tab', '<label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="form-prop-link-new-tab"' + (el.openInNewTab !== false ? ' checked' : '') + ' /> Open link in new tab</label>');
      }
    }

    if (el.type === 'form-validation') {
      const vtypes = ['error', 'success', 'warning', 'info'];
      html += row('Message', '<input class="prop-input" id="form-prop-message" type="text" value="' + esc(el.message || el.text || '') + '" />');
      html += row('Type', '<select class="prop-select" id="form-prop-val-type">' +
        vtypes.map(/** Complete vtypes.map. */ function (t) { return '<option value="' + t + '"' + ((el.validationType || 'error') === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>');
      html += row('Visible', '<label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="form-prop-val-visible"' + (el.validationVisible ? ' checked' : '') + ' /> Show on canvas</label>');
    }

    if (supportsFieldStates(el.type)) {
      html += '<details id="form-field-states"><summary style="font-size:12px;cursor:pointer;margin:8px 0;">Field appearances</summary>';
      [['focus','Focus'],['invalid','Invalid'],['disabled','Disabled']].forEach(/** Apply forEach to this entry. */ function (pair) {
        const values = (el.fieldStates || {})[pair[0]] || {};
        [['fill','background'],['color','text'],['borderColor','border']].forEach(/** Update html from the current entry. */ function (property) {
          html += row(pair[1] + ' ' + property[1], '<input class="prop-input" id="form-field-state-' + pair[0] + '-' + property[0] + '" value="' + esc(values[property[0]] || '') + '" placeholder="Default · #3366ff" />');
        });
      });
      html += '<p style="font-size:11px;color:var(--color-text-secondary);">Invalid styling appears after interaction or a submit attempt. Test in Preview.</p></details>';
    }

    html += row('Disabled', '<label style="font-size:12px;display:flex;align-items:center;gap:6px;"><input type="checkbox" id="form-prop-disabled"' + (el.disabled ? ' checked' : '') + ' /> Disabled</label>');

    body.innerHTML = html;

    const bind = /** Bind sel and fn. */ function (sel, fn) {
      const node = body.querySelector(sel);
      if (!node) return;
      const evt = node.tagName === 'SELECT' || node.type === 'checkbox' ? 'change' : 'blur';
      node.addEventListener(evt, fn);
    };

    bind('#form-prop-name', /** Complete bind; run body.querySelector and renameForm. */ function () {
      const node = body.querySelector('#form-prop-name');
      const error = renameForm(id, node.value);
      node.setCustomValidity(error); if (error) node.reportValidity();
    });
    bind('#form-prop-native-val', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ nativeValidation: body.querySelector('#form-prop-native-val').checked });
    });
    bind('#form-prop-input-type', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ inputType: body.querySelector('#form-prop-input-type').value });
    });
    bind('#form-prop-placeholder', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ placeholder: body.querySelector('#form-prop-placeholder').value });
    });
    bind('#form-prop-field-name', /** Complete bind; run body.querySelector and patch. */ function () {
      const v = body.querySelector('#form-prop-field-name').value.trim();
      patch({ name: v, field: v });
    });
    /** Compute patch field copy. */
    function patchFieldCopy(props) {
      const current = State.getElement(id), next = Object.assign({}, current, props);
      const minimum = (next.showFieldLabel ? 20 : 0) + (next.helperText ? 34 : 0) + (next.type === 'form-textarea' ? 72 : 44);
      if (current.height < minimum && (next.showFieldLabel || next.helperText)) props.height = minimum;
      patch(props);
    }
    bind('#form-prop-show-label', /** Complete bind; run patchFieldCopy and body.querySelector. */ function () { patchFieldCopy({ showFieldLabel: body.querySelector('#form-prop-show-label').checked }); });
    bind('#form-prop-field-label', /** Complete bind; run patchFieldCopy and body.querySelector. */ function () { patchFieldCopy({ fieldLabel: body.querySelector('#form-prop-field-label').value.trim() }); });
    bind('#form-prop-helper-text', /** Complete bind; run patchFieldCopy and body.querySelector. */ function () { patchFieldCopy({ helperText: body.querySelector('#form-prop-helper-text').value.trim() }); });
    bind('#form-prop-form-ref', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ formRef: body.querySelector('#form-prop-form-ref').value.trim() });
    });
    bind('#form-prop-variable', /** Complete bind; run body.querySelector and patch. */ function () {
      const v = body.querySelector('#form-prop-variable').value.trim();
      patch({ variableName: v, field: v });
    });
    bind('#form-prop-default', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ defaultValue: body.querySelector('#form-prop-default').value });
    });
    body.querySelector('#form-view-responses')?.addEventListener('click',viewProjectResponses);
    bind('#form-prop-action', /** Complete bind; run body.querySelector and node.setCustomValidity. */ function () {
      const node = body.querySelector('#form-prop-action'), value = node.value.trim();
      node.setCustomValidity(value && !submissionUrl(value) ? 'Use an HTTP(S) or relative URL.' : '');
      if (!node.reportValidity()) return;
      patch({ formAction: value });
    });
    [['method','formMethod'],['submit-mode','formSubmitMode'],['success','formSuccessMessage'],['error','formErrorMessage']].forEach(/** Apply bind to this entry. */ function (pair) {
      bind('#form-prop-' + pair[0], /** Complete bind; run patch and body.querySelector. */ function () { patch({ [pair[1]]: body.querySelector('#form-prop-' + pair[0]).value }); });
    });
    ['minLength','maxLength'].forEach(/** Apply bind to this entry. */ function (key) {
      bind('#form-prop-' + key, /** Complete bind; run body.querySelector and patch. */ function () { const value = body.querySelector('#form-prop-' + key).value; patch({ [key]: value === '' ? null : Math.max(0, Math.round(Number(value))) }); });
    });
    bind('#form-prop-required', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ required: body.querySelector('#form-prop-required').checked });
    });
    bind('#form-prop-pattern', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ pattern: body.querySelector('#form-prop-pattern').value.trim() });
    });
    bind('#form-prop-rows', /** Complete bind; run patch and parseInt. */ function () {
      patch({ rows: parseInt(body.querySelector('#form-prop-rows').value, 10) || 3 });
    });
    bind('#form-prop-options', /** Complete bind; run body.querySelector and patch. */ function () {
      const lines = body.querySelector('#form-prop-options').value.split('\n').filter(Boolean);
      const options = lines.map(/** Build a result with label, value. */ function (line) {
        const parts = line.split('|');
        return { label: (parts[0] || '').trim(), value: (parts[1] != null ? parts[1] : parts[0] || '').trim() };
      });
      patch({ options: options.length ? options : [{ label: 'Option 1', value: '1' }] });
    });
    bind('#form-prop-checkbox-label', /** Complete bind; run body.querySelector and patch. */ function () {
      const v = body.querySelector('#form-prop-checkbox-label').value;
      patch({ label: v, text: v });
    });
    bind('#form-prop-checked', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ checked: body.querySelector('#form-prop-checked').checked });
    });
    ['hover','active','focus','disabled'].forEach(/** Apply forEach to this entry. */ function (state) {
      ['fill','color'].forEach(/** Apply bind to this entry. */ function (key) {
        bind('#form-state-' + state + '-' + key, /** Complete bind; run body.querySelector and node.setCustomValidity. */ function () {
          const node = body.querySelector('#form-state-' + state + '-' + key), value = node.value.trim();
          node.setCustomValidity(value && !stateColor(value) ? 'Use a hex color such as #3366ff, or leave blank.' : '');
          if (!node.reportValidity()) return;
          const current = State.getElement(id), states = JSON.parse(JSON.stringify(current.buttonStates || {}));
          if (((states[state] || {})[key] || '') === value) return;
          states[state] = Object.assign({}, states[state], { [key]: value });
          patch({ buttonStates: states });
        });
      });
    });
    bind('#form-prop-btn-label', /** Complete bind; run body.querySelector and patch. */ function () {
      const v = body.querySelector('#form-prop-btn-label').value;
      patch({ label: v, text: v });
    });
    bind('#form-prop-btn-type', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ buttonType: body.querySelector('#form-prop-btn-type').value });
      if (typeof Panel !== 'undefined' && Panel.refresh && State.getElement) {
        setTimeout(/** Defer Panel.refresh until this scheduled callback. */ function () { Panel.refresh(id); }, 0);
      }
    });
    bind('#form-prop-link-url', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ linkUrl: body.querySelector('#form-prop-link-url').value.trim() });
    });
    bind('#form-prop-link-new-tab', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ openInNewTab: body.querySelector('#form-prop-link-new-tab').checked });
    });
    bind('#form-prop-message', /** Complete bind; run body.querySelector and patch. */ function () {
      const v = body.querySelector('#form-prop-message').value;
      patch({ message: v, text: v });
    });
    bind('#form-prop-val-type', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ validationType: body.querySelector('#form-prop-val-type').value });
    });
    bind('#form-prop-val-visible', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ validationVisible: body.querySelector('#form-prop-val-visible').checked });
    });
    ['focus','invalid','disabled'].forEach(/** Apply forEach to this entry. */ function (state) {
      ['fill','color','borderColor'].forEach(/** Apply bind to this entry. */ function (key) {
        bind('#form-field-state-' + state + '-' + key, /** Complete bind; run body.querySelector and node.setCustomValidity. */ function () {
          const node = body.querySelector('#form-field-state-' + state + '-' + key), value = node.value.trim();
          node.setCustomValidity(value && !stateColor(value) ? 'Use a hex color such as #3366ff, or leave blank.' : '');
          if (!node.reportValidity()) return;
          const current = State.getElement(id), states = JSON.parse(JSON.stringify(current.fieldStates || {}));
          if (((states[state] || {})[key] || '') === value) return;
          states[state] = Object.assign({}, states[state], { [key]: value });
          patch({ fieldStates: states });
        });
      });
    });
    bind('#form-prop-disabled', /** Complete bind; run patch and body.querySelector. */ function () {
      patch({ disabled: body.querySelector('#form-prop-disabled').checked });
    });
  }

  /** Compute page has forms. Returns whether the condition matches. */
  function pageHasForms(elements) {
    return Object.values(elements || {}).some(/** Reuse el and check whether form type. */ function (el) { return el && isFormType(el.type); });
  }

  /** Compute variable defaults. Returns out. */
  function variableDefaults() {
    if (typeof State === 'undefined' || !State.getVariables) return {};
    const out = {};
    State.getVariables().forEach(/** Update out from State.getVariables. */ function (v) {
      const val = v.modes && (v.modes.Default != null ? v.modes.Default : Object.values(v.modes)[0]);
      if (v.name) out[v.name] = val;
    });
    return out;
  }

  /** Build page init script. */
  function buildPageInitScript(protoLinks, elements) {
    const elementById = {};
    Object.values(elements || {}).forEach(/** Update elementById from Object.values. */ function (el) { if (el && el.id) elementById[el.id] = el; });
    const slugById = {};
    if (typeof State !== 'undefined' && State.getPages) {
      State.getPages().forEach(/** Update slugById from State.getPages. */ function (p) { slugById[p.id] = p.slug || p.name || p.id; });
    }
    const links = (protoLinks || []).map(/** Compute assign. */ function (l) {
      return Object.assign({}, l, {
        targetPageSlug: l.targetPageId ? (slugById[l.targetPageId] || l.targetPageId) : null,
      });
    });
    const cfg = {
      variables: variableDefaults(),
      protoLinks: links,
      elementById: elementById,
    };
    return '(function(){if(window.moreFormRuntime){moreFormRuntime.init(' +
      JSON.stringify(cfg) + ');}})();';
  }

  /** Mount on canvas. */
  function mountOnCanvas(inner, el, interactive) {
    inner.style.cssText = 'position:absolute;inset:0;box-sizing:border-box;overflow:hidden;pointer-events:' +
      (interactive ? 'auto' : 'none') + ';background:transparent !important;border:none !important;';
    const renderer = renderers[el.type];
    if (renderer) {
      inner.innerHTML = '';
      renderer(inner, el);
    }
    inner.querySelectorAll('input,textarea,select,button').forEach(/** Update node.readOnly, node.tabIndex from inner.querySelectorAll. */ function (node) {
      if (!interactive) {
        if (node.type !== 'checkbox' && node.type !== 'radio') node.readOnly = true;
        node.tabIndex = -1;
      } else {
        if (!el.readOnly) node.removeAttribute('readonly');
        node.tabIndex = 0;
      }
    });
    if (interactive) submissionRuntime();
    if (interactive && typeof moreFormRuntime !== 'undefined') {
      moreFormRuntime.bindFields();
      if (moreFormRuntime.wireButtonLinks) moreFormRuntime.wireButtonLinks();
    }
  }

  const Forms = {
    renameForm: renameForm,
    isFormType: isFormType,
    needsFormRef: needsFormRef,
    inferFormRef: inferFormRef,
    uniqueFormName: uniqueFormName,
    FORM_TYPES: FORM_TYPES,
    PRESETS: PRESETS,
    createPreset: createPreset,
    renderFormElement: /** Render form element. */ function (container, el) {
      const type = el.type || '';
      const renderer = renderers[type];
      if (typeof renderer !== 'function') {
        console.warn('[Forms] Unknown form element type:', type);
        return;
      }
      try {
        container.innerHTML = '';
        renderer(container, el);
      } catch (err) {
        console.warn('[Forms] renderFormElement error:', err);
        container.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:12px;color:#9CA3AF;">' + esc(type) + '</div>';
      }
    },
    registerRenderer: /** Register renderer. */ function (type, renderer) {
      if (typeof type === 'string' && typeof renderer === 'function') renderers[type] = renderer;
    },
    formAttributes: formAttributes,
    projectConnection: projectConnection,
    exportSubmissionScript: /** Export submission script. */ function () { return '(' + submissionRuntime.toString() + ')();'; },
    exportInnerHTML: exportInnerHTML,
    exportFieldCSS: exportFieldCSS,
    semanticExportTag: semanticExportTag,
    populatePanel: populatePanel,
    pageHasForms: pageHasForms,
    variableDefaults: variableDefaults,
    buildPageInitScript: buildPageInitScript,
    mountOnCanvas: mountOnCanvas,
  };

  global.Forms = Forms;
})(typeof window !== 'undefined' ? window : globalThis);
