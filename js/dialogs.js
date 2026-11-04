/**
 * dialogs.js — In-app confirmations, notices, and inputs.
 * Replaces window.alert / window.confirm / window.prompt.
 *
 *   MoreDialog.alert(message, opts?)   → Promise<void>
 *   MoreDialog.confirm(message, opts?) → Promise<boolean>
 *   MoreDialog.prompt(message, defaultValue?, opts?) → Promise<string|null>
 *
 * opts: { title, confirmLabel, cancelLabel, danger, placeholder,
 *         multiline, copy, choices, required }
 */
(/** Initialize the dialogs module in its private scope. */ function (global) {
  'use strict';

  var STYLE_ID = 'more-dialog-styles';
  var queue = Promise.resolve();

  /** Compute enqueue. Returns run. */
  function enqueue(task) {
    var run = queue.then(task, task);
    queue = run.then(/** Continue the enqueue workflow after completion. */ function () {}, /** Continue the enqueue workflow after completion. */ function () {});
    return run;
  }

  /** Compute inject styles. */
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.more-dialog-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.45);font-family:Geist,"Helvetica Neue",Arial,sans-serif;color:#000}',
      '@media (prefers-reduced-motion:no-preference){.more-dialog-overlay{animation:more-dialog-fade 140ms ease}.more-dialog{animation:more-dialog-in 160ms ease}}',
      '@keyframes more-dialog-fade{from{opacity:0}to{opacity:1}}',
      '@keyframes more-dialog-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
      '.more-dialog{width:min(440px,calc(100vw - 32px));max-height:min(86vh,640px);overflow:auto;background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:12px;box-shadow:0 8px 40px rgba(0,0,0,.16);padding:20px 20px 16px}',
      '.more-dialog-title{margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em;line-height:1.35;color:#000}',
      '.more-dialog-body{margin:8px 0 0;font-size:13px;line-height:1.5;color:#333;white-space:pre-wrap}',
      '.more-dialog-field{display:block;width:100%;margin-top:14px;box-sizing:border-box;border:1px solid rgba(0,0,0,.18);border-radius:8px;padding:8px 10px;font:inherit;font-size:13px;color:#000;background:#fff;resize:vertical}',
      '.more-dialog-field:focus{outline:none;border-color:#000;box-shadow:0 0 0 3px rgba(0,0,0,.08)}',
      'textarea.more-dialog-field{min-height:120px;line-height:1.45}',
      '.more-dialog-choices{display:flex;flex-direction:column;gap:6px;margin-top:14px;max-height:min(46vh,320px);overflow:auto}',
      '.more-dialog-choice{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;padding:8px 10px;border:1px solid rgba(0,0,0,.14);border-radius:8px;background:#fff;font:inherit;font-size:13px;color:#000;cursor:pointer}',
      '.more-dialog-choice:hover{background:#F5F5F5}',
      '.more-dialog-choice.is-selected{border-color:#000;background:#F5F5F5}',
      '.more-dialog-choice-num{flex-shrink:0;min-width:22px;height:22px;padding:0 6px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;background:#EEEEEE;color:#333}',
      '.more-dialog-choice.is-selected .more-dialog-choice-num{background:#000;color:#fff}',
      '.more-dialog-choice-label{line-height:1.4;padding-top:2px}',
      '.more-dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}',
      '.more-dialog-btn{height:34px;padding:0 14px;border-radius:8px;font:inherit;font-size:13px;font-weight:500;cursor:pointer;border:1px solid rgba(0,0,0,.18);background:#fff;color:#000}',
      '.more-dialog-btn:hover{background:#F5F5F5}',
      '.more-dialog-btn-primary{background:#000;border-color:#000;color:#fff}',
      '.more-dialog-btn-primary:hover{background:#262626}',
      '.more-dialog-btn-danger{background:#B91C1C;border-color:#B91C1C;color:#fff}',
      '.more-dialog-btn-danger:hover{background:#991B1B}',
      '@media (max-width:480px){.more-dialog-actions{flex-direction:column-reverse}.more-dialog-btn{width:100%}}'
    ].join('');
    document.head.appendChild(style);
  }

  /** Compute when ready. Returns a new Promise value. */
  function whenReady() {
    if (document.body) return Promise.resolve();
    return new Promise(/** Connect completion and rejection for the when ready promise. */ function (resolve) {
      document.addEventListener('DOMContentLoaded', /** Handle DOMContentLoaded for document; run resolve. */ function () { resolve(); }, { once: true });
    });
  }

  /** Split message. Returns an object containing title, body. */
  function splitMessage(message, fallbackTitle) {
    var text = String(message == null ? '' : message).trim();
    if (!text) return { title: fallbackTitle, body: '' };
    var nl = text.indexOf('\n');
    if (nl >= 0) {
      var first = text.slice(0, nl).trim();
      var rest = text.slice(nl + 1).trim();
      if (first && first.length <= 120) return { title: first, body: rest };
    }
    var q = text.indexOf('? ');
    if (q > 0 && q < 100) {
      return { title: text.slice(0, q + 1), body: text.slice(q + 2).trim() };
    }
    if (text.length <= 110) return { title: text, body: '' };
    return { title: fallbackTitle, body: text };
  }

  /** Check whether dangerous. Returns the result of test. */
  function looksDangerous(text) {
    return /delete|revoke|purge|remove|permanently|sign out|leave the team|unpublish|clear all|clear this|to trash|cannot be undone/i.test(text);
  }

  /** Compute infer confirm label. */
  function inferConfirmLabel(title, kind) {
    var t = String(title || '');
    if (kind === 'alert') return 'OK';
    if (kind === 'copy') return 'Copy';
    if (kind === 'text' || kind === 'textarea' || kind === 'choice' || kind === 'prompt') return 'OK';
    if (/^delete/i.test(t) || /permanently delete/i.test(t)) return 'Delete';
    if (/^revoke/i.test(t)) return 'Revoke';
    if (/^remove/i.test(t)) return 'Remove';
    if (/^purge/i.test(t)) return 'Purge';
    if (/^clear/i.test(t)) return 'Clear';
    if (/^sign out/i.test(t)) return 'Sign out';
    if (/^unpublish/i.test(t)) return 'Unpublish';
    if (/trash/i.test(t)) return 'Move to trash';
    if (/^leave /i.test(t)) return 'Leave';
    if (/^restore/i.test(t)) return 'Restore';
    if (/^transfer/i.test(t)) return 'Transfer';
    if (/^replace/i.test(t) || /replaced/i.test(t)) return 'Replace';
    if (/^start a new/i.test(t)) return 'Start new file';
    if (/^open this/i.test(t)) return 'Open';
    if (kind === 'prompt' || kind === 'choice' || kind === 'textarea') return 'Continue';
    return 'Confirm';
  }

  /** Parse choices. Returns an object containing title, choices. */
  function parseChoices(label) {
    var raw = String(label || '');
    var lines = raw.split(/\r?\n/).map(/** Trim the supplied value. */ function (l) { return l.trim(); }).filter(Boolean);
    if (lines.length < 2) return null;
    var choices = [];
    var title = lines[0].replace(/:\s*$/, '');
    var i;
    for (i = 1; i < lines.length; i++) {
      var numbered = lines[i].match(/^(\d+)[\.\)]\s*(.+)$/);
      var named = lines[i].match(/^(\S+)\s+[—–-]\s+(.+)$/);
      if (numbered) choices.push({ value: numbered[1], label: numbered[2] });
      else if (named) choices.push({ value: named[1], label: named[2] });
      else if (!choices.length) title = (title + ' ' + lines[i]).trim();
      else return null;
    }
    if (choices.length < 2) return null;
    return { title: title, choices: choices };
  }

  /** Compute infer kind. */
  function inferKind(message, def, opts) {
    if (opts.kind) return opts.kind;
    if (opts.copy) return 'copy';
    if (opts.choices && opts.choices.length) return 'choice';
    if (parseChoices(message)) return 'choice';
    var d = def == null ? '' : String(def);
    var lab = String(message || '');
    if (opts.multiline || lab.length > 180 || d.indexOf('\n') >= 0 || /paste|story|csv|json|rss|xml/i.test(lab)) {
      return 'textarea';
    }
    return 'text';
  }

  /** Compute el. Returns node. */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /** Compute trap tab. */
  function trapTab(overlay, event) {
    if (event.key !== 'Tab') return;
    var nodes = overlay.querySelectorAll('button, input, textarea, [href], [tabindex]:not([tabindex="-1"])');
    var list = [];
    var i;
    for (i = 0; i < nodes.length; i++) {
      if (!nodes[i].disabled) list.push(nodes[i]);
    }
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /** Open config. Returns the result of enqueue. */
  function open(config) {
    return enqueue(/** Complete enqueue; compute then. */ function () {
      return whenReady().then(/** Create a new Promise. */ function () {
        return new Promise(/** Connect completion and rejection for the open promise. */ function (resolve) {
          injectStyles();
          var previous = document.activeElement;
          var overlay = el('div', 'more-dialog-overlay');
          overlay.setAttribute('role', config.kind === 'alert' || config.kind === 'confirm' ? 'alertdialog' : 'dialog');
          overlay.setAttribute('aria-modal', 'true');
          overlay.setAttribute('aria-labelledby', 'more-dialog-title');
          if (config.body) overlay.setAttribute('aria-describedby', 'more-dialog-body');

          var card = el('div', 'more-dialog');
          var title = el('h2', 'more-dialog-title', config.title || 'Notice');
          title.id = 'more-dialog-title';
          card.appendChild(title);
          if (config.body) {
            var body = el('p', 'more-dialog-body', config.body);
            body.id = 'more-dialog-body';
            card.appendChild(body);
          }

          var field = null;
          var selected = config.initial != null ? String(config.initial) : '';
          if (config.kind === 'choice') {
            var list = el('div', 'more-dialog-choices');
            list.setAttribute('role', 'listbox');
            config.choices.forEach(/** Update selected, btn.type, btn.dataset.value from config.choices. */ function (choice, index) {
              var on = String(choice.value) === selected || (!selected && index === 0);
              if (on) selected = String(choice.value);
              var btn = el('button', 'more-dialog-choice' + (on ? ' is-selected' : ''));
              btn.type = 'button';
              btn.setAttribute('role', 'option');
              btn.setAttribute('aria-selected', on ? 'true' : 'false');
              btn.dataset.value = choice.value;
              var num = el('span', 'more-dialog-choice-num', choice.value);
              var lab = el('span', 'more-dialog-choice-label', choice.label);
              btn.appendChild(num);
              btn.appendChild(lab);
              btn.addEventListener('click', /** Handle click for btn; run list.querySelectorAll and all.n.classList.toggle. */ function () {
                selected = btn.dataset.value;
                var all = list.querySelectorAll('.more-dialog-choice');
                var n;
                for (n = 0; n < all.length; n++) {
                  var hit = all[n] === btn;
                  all[n].classList.toggle('is-selected', hit);
                  all[n].setAttribute('aria-selected', hit ? 'true' : 'false');
                }
              });
              btn.addEventListener('dblclick', /** Handle dblclick for btn; run finish. */ function () {
                selected = btn.dataset.value;
                finish(selected);
              });
              list.appendChild(btn);
            });
            card.appendChild(list);
          } else if (config.kind === 'text' || config.kind === 'textarea' || config.kind === 'copy') {
            field = document.createElement(config.kind === 'text' ? 'input' : 'textarea');
            field.className = 'more-dialog-field';
            if (config.kind === 'text') field.type = 'text';
            else field.rows = config.kind === 'copy' ? 3 : 8;
            if (config.kind === 'copy') field.readOnly = true;
            field.value = config.initial != null ? String(config.initial) : '';
            if (config.placeholder) field.placeholder = config.placeholder;
            field.setAttribute('aria-label', config.title || 'Input');
            card.appendChild(field);
          }

          var actions = el('div', 'more-dialog-actions');
          var cancelBtn = null;
          if (config.kind !== 'alert') {
            cancelBtn = el('button', 'more-dialog-btn', config.cancelLabel || 'Cancel');
            cancelBtn.type = 'button';
            actions.appendChild(cancelBtn);
          }
          var okClass = 'more-dialog-btn more-dialog-btn-primary';
          if (config.danger) okClass += ' more-dialog-btn-danger';
          var okBtn = el('button', okClass, config.confirmLabel || 'OK');
          okBtn.type = 'button';
          actions.appendChild(okBtn);
          card.appendChild(actions);
          overlay.appendChild(card);

          var settled = false;
          /** Compute finish. */
          function finish(value) {
            if (settled) return;
            settled = true;
            document.removeEventListener('keydown', onKey, true);
            overlay.remove();
            if (previous && previous.focus) {
              try { previous.focus(); } catch (err) { /* element may be gone */ }
            }
            resolve(value);
          }

          /** Compute submit. */
          function submit() {
            if (config.kind === 'alert') {
              finish(true);
              return;
            }
            if (config.kind === 'confirm') {
              finish(true);
              return;
            }
            if (config.kind === 'choice') {
              finish(selected !== '' ? selected : null);
              return;
            }
            var val = field ? field.value : '';
            if (config.required && !String(val).trim()) {
              if (field) field.focus();
              return;
            }
            if (config.kind === 'copy' && global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
              global.navigator.clipboard.writeText(val).catch(/** Ignore this rejected optional operation. */ function () {});
            }
            finish(val);
          }

          /** Handle key. */
          function onKey(event) {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              finish(config.kind === 'alert' ? true : (config.kind === 'confirm' ? false : null));
              return;
            }
            if (event.key === 'Enter' && config.kind !== 'textarea' && !(event.target && event.target.tagName === 'TEXTAREA')) {
              event.preventDefault();
              event.stopPropagation();
              submit();
              return;
            }
            trapTab(overlay, event);
          }

          if (cancelBtn) cancelBtn.addEventListener('click', /** Handle click for cancelBtn; run finish. */ function () {
            finish(config.kind === 'confirm' ? false : null);
          });
          okBtn.addEventListener('click', submit);
          overlay.addEventListener('click', /** Handle click for overlay; run finish. */ function (event) {
            if (event.target !== overlay) return;
            finish(config.kind === 'alert' ? true : (config.kind === 'confirm' ? false : null));
          });

          document.body.appendChild(overlay);
          document.addEventListener('keydown', onKey, true);
          if (field) {
            field.focus();
            if (field.select && config.kind !== 'textarea') field.select();
          } else if (config.kind === 'choice') {
            var current = overlay.querySelector('.more-dialog-choice.is-selected') || overlay.querySelector('.more-dialog-choice');
            if (current) current.focus();
          } else {
            okBtn.focus();
          }
        });
      });
    });
  }

  /** Compute alert dialog. Returns the result of open.then. */
  function alertDialog(message, opts) {
    opts = opts || {};
    var parts = splitMessage(message, opts.title || 'Notice');
    var title = opts.title || parts.title;
    var body = opts.title ? (parts.body || parts.title) : parts.body;
    if (opts.title && parts.title === opts.title) body = parts.body;
    if (!opts.title && !body) body = '';
    return open({
      kind: 'alert',
      title: title,
      body: body,
      confirmLabel: opts.confirmLabel || 'OK',
      danger: !!opts.danger
    }).then(/** Continue the alert dialog workflow after completion. */ function () {});
  }

  /** Confirm dialog. Returns the result of open.then. */
  function confirmDialog(message, opts) {
    opts = opts || {};
    var parts = splitMessage(message, opts.title || 'Confirm');
    var title = opts.title || parts.title;
    var body = opts.title ? String(message || '') : parts.body;
    if (opts.title) {
      body = parts.body && parts.title !== title ? String(message || '') : parts.body;
      if (!body && parts.title !== title) body = String(message || '');
    }
    var blob = title + '\n' + body;
    var danger = opts.danger != null ? !!opts.danger : looksDangerous(blob);
    return open({
      kind: 'confirm',
      title: title,
      body: body,
      confirmLabel: opts.confirmLabel || inferConfirmLabel(title, 'confirm'),
      cancelLabel: opts.cancelLabel || 'Cancel',
      danger: danger
    }).then(/** Check value against true. */ function (value) { return value === true; });
  }

  /** Prompt for dialog. Returns the result of open.then. */
  function promptDialog(message, def, opts) {
    if (def && typeof def === 'object') {
      opts = def;
      def = opts.value != null ? opts.value : '';
    }
    opts = opts || {};
    var parsed = parseChoices(message);
    var kind = inferKind(message, def, opts);
    var choices = opts.choices || (parsed && parsed.choices) || [];
    var parts = splitMessage(message, opts.title || (kind === 'copy' ? 'Copy' : 'Enter a value'));
    var title = opts.title || (parsed && kind === 'choice' ? parsed.title : parts.title);
    var body = '';
    if (kind !== 'choice') body = opts.title ? String(message || '') : parts.body;
    if (opts.title && kind !== 'choice' && parts.title === title) body = parts.body;
    var initial = def != null ? String(def) : (choices[0] ? choices[0].value : '');
    return open({
      kind: kind,
      title: title,
      body: body,
      initial: initial,
      choices: choices,
      placeholder: opts.placeholder || '',
      confirmLabel: opts.confirmLabel || inferConfirmLabel(title, kind),
      cancelLabel: opts.cancelLabel || 'Cancel',
      required: !!opts.required,
      danger: !!opts.danger
    }).then(/** Choose the value for the matching condition. */ function (value) {
      if (kind === 'confirm') return value;
      return value == null ? null : String(value);
    });
  }

  global.MoreDialog = {
    alert: alertDialog,
    confirm: confirmDialog,
    prompt: promptDialog,
    parseChoices: parseChoices
  };
})(typeof window !== 'undefined' ? window : globalThis);
