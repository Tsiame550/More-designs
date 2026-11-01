/* megstudio-inspect.js — In-panel inspectors replacing window.prompt */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * Parse "Title\n1. Option\n2. Option" into { title, choices }.
   * Returns null if not a numbered list prompt.
   */
  function parseChoicePrompt(label) {
    const raw = String(label || '');
    const lines = raw.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (lines.length < 2) return null;
    const choices = [];
    let title = lines[0].replace(/:\s*$/, '');
    for (let i = 1; i < lines.length; i++) {
      const m = lines[i].match(/^(\d+)[\.\)]\s*(.+)$/);
      if (!m) {
        if (choices.length) return null;
        title = (title + ' ' + lines[i]).trim();
        continue;
      }
      choices.push({ value: m[1], label: m[2] });
    }
    if (choices.length < 2) return null;
    return { title: title, choices: choices };
  }

  function inferKind(label, def, opts) {
    opts = opts || {};
    if (opts.kind) return opts.kind;
    if (opts.copyOnly) return 'copy';
    if (opts.choices && opts.choices.length) return 'choice';
    const parsed = parseChoicePrompt(label);
    if (parsed) return 'choice';
    const d = def == null ? '' : String(def);
    const lab = String(label || '');
    if (opts.multiline || lab.length > 80 || d.indexOf('\n') >= 0 || /paste|story|csv|json|rss|xml|data/i.test(lab)) {
      return 'textarea';
    }
    return 'text';
  }

  /**
   * @param {string} label
   * @param {string} [def]
   * @param {{ kind?: string, multiline?: boolean, copyOnly?: boolean, choices?: {value:string,label:string}[], confirmLabel?: string, placeholder?: string }} [opts]
   * @returns {Promise<string|null>}
   */
  function prompt(label, def, opts) {
    opts = opts || {};
    const parsed = parseChoicePrompt(label);
    const kind = inferKind(label, def, opts);
    const title = (parsed && kind === 'choice') ? parsed.title : String(label || 'Input').split('\n')[0].replace(/:\s*$/, '');
    const choices = opts.choices || (parsed && parsed.choices) || [];
    const initial = def != null ? String(def) : (choices[0] ? choices[0].value : '');

    return new Promise(function (resolve) {
      const existing = document.querySelector('.meg-inspect-overlay');
      if (existing) existing.remove();

      const overlay = document.createElement('div');
      overlay.className = 'meg-mag-overlay meg-inspect-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-labelledby', 'meg-inspect-title');

      let bodyHtml = '';
      if (kind === 'choice') {
        bodyHtml =
          '<div class="meg-inspect-choices" role="listbox">' +
          choices.map(function (c, i) {
            const sel = String(c.value) === String(initial) || (!initial && i === 0);
            return '<button type="button" class="meg-inspect-choice' + (sel ? ' is-selected' : '') + '" data-value="' + esc(c.value) + '" role="option" aria-selected="' + (sel ? 'true' : 'false') + '">' +
              '<span class="meg-inspect-choice-num">' + esc(c.value) + '</span>' +
              '<span class="meg-inspect-choice-label">' + esc(c.label) + '</span></button>';
          }).join('') +
          '</div>';
      } else if (kind === 'copy') {
        bodyHtml =
          '<p class="meg-inspect-hint">Copy this value, then close.</p>' +
          '<textarea class="meg-inspect-input" id="meg-inspect-field" rows="3" readonly>' + esc(initial) + '</textarea>';
      } else if (kind === 'textarea') {
        bodyHtml =
          '<textarea class="meg-inspect-input" id="meg-inspect-field" rows="8" spellcheck="true" placeholder="' + esc(opts.placeholder || '') + '">' + esc(initial) + '</textarea>';
      } else {
        bodyHtml =
          '<input class="meg-inspect-input" id="meg-inspect-field" type="text" value="' + esc(initial) + '" placeholder="' + esc(opts.placeholder || '') + '"/>';
      }

      const confirmLabel = opts.confirmLabel || (kind === 'copy' ? 'Copy & close' : 'Apply');
      overlay.innerHTML =
        '<div class="meg-mag-modal meg-inspect-modal">' +
          '<div class="meg-mag-head">' +
            '<strong id="meg-inspect-title">' + esc(title) + '</strong>' +
            '<button type="button" class="meg-mag-close" data-inspect-cancel aria-label="Close">×</button>' +
          '</div>' +
          '<div class="meg-inspect-body">' + bodyHtml + '</div>' +
          '<div class="meg-mag-actions">' +
            '<button type="button" class="tb-btn" data-inspect-cancel>Cancel</button>' +
            '<button type="button" class="tb-btn primary" data-inspect-ok>' + esc(confirmLabel) + '</button>' +
          '</div>' +
        '</div>';

      let selected = initial;
      let settled = false;
      function finish(val) {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKey, true);
        overlay.remove();
        resolve(val);
      }

      function onKey(e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          finish(null);
        } else if (e.key === 'Enter' && kind !== 'textarea' && !(e.target && e.target.tagName === 'TEXTAREA')) {
          e.preventDefault();
          submit();
        }
      }

      function submit() {
        if (kind === 'choice') {
          finish(selected != null && selected !== '' ? String(selected) : null);
          return;
        }
        const field = overlay.querySelector('#meg-inspect-field');
        const val = field ? field.value : '';
        if (kind === 'copy' && global.navigator && global.navigator.clipboard) {
          global.navigator.clipboard.writeText(val).catch(function () { /* ignore */ });
        }
        finish(val);
      }

      overlay.querySelectorAll('[data-inspect-cancel]').forEach(function (btn) {
        btn.addEventListener('click', function () { finish(null); });
      });
      const ok = overlay.querySelector('[data-inspect-ok]');
      if (ok) ok.addEventListener('click', submit);
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) finish(null);
      });

      overlay.querySelectorAll('.meg-inspect-choice').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selected = btn.dataset.value;
          overlay.querySelectorAll('.meg-inspect-choice').forEach(function (b) {
            const on = b === btn;
            b.classList.toggle('is-selected', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
          });
        });
        btn.addEventListener('dblclick', function () {
          selected = btn.dataset.value;
          submit();
        });
      });

      document.body.appendChild(overlay);
      document.addEventListener('keydown', onKey, true);
      const field = overlay.querySelector('#meg-inspect-field');
      if (field) {
        field.focus();
        if (field.select && kind !== 'textarea') field.select();
      } else {
        const sel = overlay.querySelector('.meg-inspect-choice.is-selected') || overlay.querySelector('.meg-inspect-choice');
        if (sel) sel.focus();
      }
    });
  }

  /** Shorthand: numbered options without embedding them in the label. */
  function choose(title, items, defIndex) {
    const choices = (items || []).map(function (item, i) {
      if (item && typeof item === 'object') {
        return { value: String(item.value != null ? item.value : i + 1), label: String(item.label || item.name || item) };
      }
      return { value: String(i + 1), label: String(item) };
    });
    const def = choices[defIndex != null ? defIndex : 0];
    return prompt(title, def ? def.value : '1', { kind: 'choice', choices: choices });
  }

  function copy(label, value) {
    return prompt(label, value, { kind: 'copy', copyOnly: true, confirmLabel: 'Copy & close' });
  }

  global.MegstudioInspect = {
    prompt: prompt,
    choose: choose,
    copy: copy,
    parseChoicePrompt: parseChoicePrompt,
  };
})(typeof window !== 'undefined' ? window : globalThis);
