/**
 * writer/forms.js — Field blocks + FormBuilder field kinds.
 */
const WriterForms = (() => {
  'use strict';

  const KINDS = {
    text: { label: 'Text' },
    textarea: { label: 'Long text' },
    date: { label: 'Date' },
    select: { label: 'Dropdown' },
    multiselect: { label: 'Multi-select' },
    checkbox: { label: 'Checkbox' },
    rating: { label: 'Rating' },
    file: { label: 'File upload' },
    signature: { label: 'Signature field' },
  };

  function kinds() {
    return Object.keys(KINDS).map(function (id) {
      return { id: id, label: KINDS[id].label };
    });
  }

  function slug(s) {
    return String(s || 'field').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field';
  }

  function normalize(field) {
    field = field || {};
    const kind = KINDS[field.kind] ? field.kind : 'text';
    const name = slug(field.name || field.label || 'field');
    const showIf = field.showIf && typeof field.showIf === 'object'
      ? {
          field: String(field.showIf.field || ''),
          equals: String(field.showIf.equals != null ? field.showIf.equals : ''),
        }
      : null;
    return {
      id: field.id || '',
      type: 'field',
      kind: kind,
      name: name,
      label: String(field.label || 'Field'),
      value: field.value == null
        ? (kind === 'checkbox' ? false : (kind === 'multiselect' ? [] : (kind === 'rating' ? 0 : '')))
        : field.value,
      options: Array.isArray(field.options) ? field.options.map(function (o) { return String(o); }).filter(Boolean) : [],
      required: !!field.required,
      placeholder: String(field.placeholder || ''),
      max: kind === 'rating' ? Math.max(3, Math.min(10, Number(field.max) || 5)) : (field.max || null),
      showIf: showIf && showIf.field ? showIf : null,
    };
  }

  function upsertField(doc, field) {
    if (!doc.fields) doc.fields = [];
    const rec = {
      id: field.id,
      name: field.name,
      kind: field.kind,
      label: field.label,
    };
    const i = doc.fields.findIndex(function (f) { return f && f.id === field.id; });
    if (i >= 0) doc.fields[i] = Object.assign({}, doc.fields[i], rec);
    else doc.fields.push(rec);
    return doc.fields;
  }

  function removeField(doc, id) {
    if (!doc.fields) return;
    doc.fields = doc.fields.filter(function (f) { return f && f.id !== id; });
  }

  function setValue(field, value) {
    if (field.kind === 'checkbox') field.value = !!value;
    else if (field.kind === 'multiselect') {
      field.value = Array.isArray(value) ? value.map(String) : (value ? [String(value)] : []);
    } else if (field.kind === 'rating') field.value = Math.max(0, Number(value) || 0);
    else field.value = value;
  }

  function plain(field) {
    if (field.kind === 'checkbox') return (field.value ? '[x] ' : '[ ] ') + field.label;
    if (field.kind === 'signature') return field.label + ': ' + (field.value ? '[signed]' : '[unsigned]');
    if (field.kind === 'multiselect') return field.label + ': ' + (Array.isArray(field.value) ? field.value.join(', ') : '');
    if (field.kind === 'rating') return field.label + ': ' + (field.value || 0) + '/' + (field.max || 5);
    if (field.kind === 'file') return field.label + ': ' + (field.value ? '[file]' : '[none]');
    return field.label + ': ' + (field.value || '');
  }

  function exportEnvelope(doc, opts) {
    opts = opts || {};
    const fields = [];
    (doc.content || []).forEach(function (b) {
      if (!b || b.type !== 'field') return;
      const f = normalize(b);
      f.id = b.id;
      fields.push(f);
    });
    if (!fields.length && Array.isArray(doc.fields)) {
      doc.fields.forEach(function (f) {
        fields.push(normalize(Object.assign({}, f, { id: f.id })));
      });
    }
    return {
      product: 'formbuilder',
      version: 1,
      title: opts.title || (doc.meta && doc.meta.title) || 'Untitled form',
      source: { product: 'writer', title: (doc.meta && doc.meta.title) || '', fileId: opts.fileId || null },
      fields: fields,
      index: fields.map(function (f) {
        return {
          id: f.id,
          name: f.name,
          kind: f.kind,
          label: f.label,
          required: !!f.required,
          options: Array.isArray(f.options) ? f.options.slice() : [],
        };
      }),
      settings: (typeof FormBuilderExport !== 'undefined' && FormBuilderExport.normalizeSettings)
        ? FormBuilderExport.normalizeSettings(doc.settings)
        : Object.assign({
          notifyEmail: '',
          webhookUrl: '',
          thankYouMessage: 'Thanks — your response was saved.',
          redirectUrl: '',
          submitLabel: 'Submit',
        }, (doc.settings && typeof doc.settings === 'object') ? doc.settings : {}),
      brand: doc.brand || doc.brandPalette || null,
      brandKitId: doc.brandKitId || (doc.brandKit && doc.brandKit.id) || '',
    };
  }

  return { KINDS, kinds, slug, normalize, upsertField, removeField, setValue, plain, exportEnvelope };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterForms = WriterForms;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterForms;
