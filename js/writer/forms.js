/**
 * writer/forms.js — Field blocks + FormBuilder field kinds.
 */
const WriterForms = (/** Initialize the forms module in its private scope. */ () => {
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

  /** Compute kinds. Returns a derived array. */
  function kinds() {
    return Object.keys(KINDS).map(/** Build a result with id, label. */ function (id) {
      return { id: id, label: KINDS[id].label };
    });
  }

  /** Compute slug. */
  function slug(s) {
    return String(s || 'field').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field';
  }

  /** Normalize field. Returns an object containing id, type, kind, name, label, value. */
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
      options: Array.isArray(field.options) ? field.options.map(/** Compute string. */ function (o) { return String(o); }).filter(Boolean) : [],
      required: !!field.required,
      placeholder: String(field.placeholder || ''),
      max: kind === 'rating' ? Math.max(3, Math.min(10, Number(field.max) || 5)) : (field.max || null),
      showIf: showIf && showIf.field ? showIf : null,
    };
  }

  /** Compute upsert field. Returns fields from doc. */
  function upsertField(doc, field) {
    if (!doc.fields) doc.fields = [];
    const rec = {
      id: field.id,
      name: field.name,
      kind: field.kind,
      label: field.label,
    };
    const i = doc.fields.findIndex(/** Reuse f and match f.id to field.id. */ function (f) { return f && f.id === field.id; });
    if (i >= 0) doc.fields[i] = Object.assign({}, doc.fields[i], rec);
    else doc.fields.push(rec);
    return doc.fields;
  }

  /** Remove field. */
  function removeField(doc, id) {
    if (!doc.fields) return;
    doc.fields = doc.fields.filter(/** Reuse f and exclude matching f.id and id. */ function (f) { return f && f.id !== id; });
  }

  /** Set value. */
  function setValue(field, value) {
    if (field.kind === 'checkbox') field.value = !!value;
    else if (field.kind === 'multiselect') {
      field.value = Array.isArray(value) ? value.map(String) : (value ? [String(value)] : []);
    } else if (field.kind === 'rating') field.value = Math.max(0, Number(value) || 0);
    else field.value = value;
  }

  /** Compute plain. */
  function plain(field) {
    if (field.kind === 'checkbox') return (field.value ? '[x] ' : '[ ] ') + field.label;
    if (field.kind === 'signature') return field.label + ': ' + (field.value ? '[signed]' : '[unsigned]');
    if (field.kind === 'multiselect') return field.label + ': ' + (Array.isArray(field.value) ? field.value.join(', ') : '');
    if (field.kind === 'rating') return field.label + ': ' + (field.value || 0) + '/' + (field.max || 5);
    if (field.kind === 'file') return field.label + ': ' + (field.value ? '[file]' : '[none]');
    return field.label + ': ' + (field.value || '');
  }

  /** Export envelope. Returns an object containing product, version, title, source, fields, index. */
  function exportEnvelope(doc, opts) {
    opts = opts || {};
    const fields = [];
    (doc.content || []).forEach(/** Update f.id from the current entry. */ function (b) {
      if (!b || b.type !== 'field') return;
      const f = normalize(b);
      f.id = b.id;
      fields.push(f);
    });
    if (!fields.length && Array.isArray(doc.fields)) {
      doc.fields.forEach(/** Apply normalize to this entry. */ function (f) {
        fields.push(normalize(Object.assign({}, f, { id: f.id })));
      });
    }
    return {
      product: 'formbuilder',
      version: 1,
      title: opts.title || (doc.meta && doc.meta.title) || 'Untitled form',
      source: { product: 'writer', title: (doc.meta && doc.meta.title) || '', fileId: opts.fileId || null },
      fields: fields,
      index: fields.map(/** Build a result with id, name, kind, label, required, options. */ function (f) {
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
