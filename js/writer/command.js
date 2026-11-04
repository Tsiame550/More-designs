/**
 * writer/command.js — Command palette + slash catalog (agency speed).
 */
const WriterCommand = (/** Initialize the command module in its private scope. */ () => {
  'use strict';

  const CATALOG = [
    { id: 'bold', title: 'Bold', group: 'Format', keys: 'Ctrl+B', slash: 'bold' },
    { id: 'italic', title: 'Italic', group: 'Format', keys: 'Ctrl+I', slash: 'italic' },
    { id: 'underline', title: 'Underline', group: 'Format', keys: 'Ctrl+U', slash: 'u' },
    { id: 'strike', title: 'Strikethrough', group: 'Format', slash: 'strike' },
    { id: 'highlight', title: 'Highlight', group: 'Format', slash: 'hl' },
    { id: 'h1', title: 'Heading 1', group: 'Style', slash: 'h1' },
    { id: 'h2', title: 'Heading 2', group: 'Style', slash: 'h2' },
    { id: 'h3', title: 'Heading 3', group: 'Style', slash: 'h3' },
    { id: 'normal', title: 'Normal paragraph', group: 'Style', slash: 'p' },
    { id: 'ul', title: 'Bullet list', group: 'Style', slash: 'ul' },
    { id: 'ol', title: 'Numbered list', group: 'Style', slash: 'ol' },
    { id: 'table', title: 'Insert table', group: 'Insert', slash: 'table' },
    { id: 'qr', title: 'Insert QR code', group: 'Insert', slash: 'qr' },
    { id: 'barcode', title: 'Insert barcode', group: 'Insert', slash: 'barcode' },
    { id: 'stamp', title: 'Insert stamp', group: 'Insert', slash: 'stamp' },
    { id: 'sign', title: 'Insert signature', group: 'Insert', slash: 'sign' },
    { id: 'field', title: 'Insert form field', group: 'Insert', slash: 'field' },
    { id: 'chart', title: 'Insert chart', group: 'Insert', slash: 'chart' },
    { id: 'toc', title: 'Table of contents', group: 'References', slash: 'toc' },
    { id: 'footnote', title: 'Footnote', group: 'References', slash: 'fn' },
    { id: 'xref', title: 'Cross-reference', group: 'References', slash: 'xref' },
    { id: 'cite', title: 'Citation / research', group: 'References', slash: 'cite' },
    { id: 'break', title: 'Page break', group: 'Layout', slash: 'break' },
    { id: 'column-break', title: 'Column break', group: 'Layout', slash: 'colbreak' },
    { id: 'section-break', title: 'Section break', group: 'Layout', slash: 'section' },
    { id: 'find', title: 'Find and replace', group: 'Review', keys: 'Ctrl+F', slash: 'find' },
    { id: 'proof', title: 'Proof spacing', group: 'Review', slash: 'proof' },
    { id: 'track-mode', title: 'Track changes', group: 'Review', slash: 'track' },
    { id: 'comments-panel', title: 'Comments', group: 'Review', slash: 'comments' },
    { id: 'coach', title: 'Writing coach', group: 'AI', slash: 'coach' },
    { id: 'ship', title: 'Ship desk', group: 'Ship', keys: 'Ctrl+.', slash: 'ship' },
    { id: 'publish', title: 'Publish live URL', group: 'Ship', slash: 'publish' },
    { id: 'export-html', title: 'Export HTML', group: 'Ship', slash: 'html' },
    { id: 'export-markdown', title: 'Export Markdown', group: 'Ship', slash: 'md' },
    { id: 'import-markdown', title: 'Import Markdown', group: 'Ship', slash: 'mdin' },
    { id: 'export-pdf', title: 'Export PDF', group: 'Ship', slash: 'pdf' },
    { id: 'export-docx', title: 'Export DOCX', group: 'Ship', slash: 'docx' },
    { id: 'send-design', title: 'Send to Design', group: 'Ship', slash: 'design' },
    { id: 'send-studio', title: 'Send to Studio', group: 'Ship', slash: 'meg' },
    { id: 'focus', title: 'Focus mode', group: 'View', keys: 'Ctrl+\\', slash: 'focus' },
    { id: 'select-all', title: 'Select all', group: 'Edit', keys: 'Ctrl+A', slash: 'select' },
    { id: 'delete', title: 'Delete', group: 'Edit', keys: 'Del', slash: 'delete' },
    { id: 'undo', title: 'Undo', group: 'Edit', keys: 'Ctrl+Z', slash: 'undo' },
    { id: 'redo', title: 'Redo', group: 'Edit', keys: 'Ctrl+Y', slash: 'redo' },
  ];

  /** Compute catalog. Returns the result of CATALOG.slice. */
  function catalog() {
    return CATALOG.slice();
  }

  /** Filter query. Returns a derived array. */
  function filter(query) {
    const q = String(query || '').replace(/^\//, '').trim().toLowerCase();
    if (!q) return CATALOG.slice();
    return CATALOG.filter(/** Check to lower case.index of against 0. */ function (c) {
      return (c.title + ' ' + c.id + ' ' + (c.slash || '') + ' ' + (c.group || '')).toLowerCase().indexOf(q) >= 0;
    });
  }

  /** Parse slash. Returns an object containing id, args, unknown. */
  function parseSlash(text) {
    const raw = String(text || '').trim();
    const m = raw.match(/^\/([a-z0-9-]+)(?:\s+([\s\S]*))?$/i);
    if (!m) return null;
    const token = m[1].toLowerCase();
    const item = CATALOG.find(/** Match c.slash to token or match c.id to token. */ function (c) { return c.slash === token || c.id === token; });
    if (!item) return { id: token, args: String(m[2] || '').trim(), unknown: true };
    return { id: item.id, args: String(m[2] || '').trim(), unknown: false };
  }

  /** Parse table args. Returns an object containing rows, cols. */
  function parseTableArgs(args) {
    const m = String(args || '').match(/(\d+)\s*[x×,]\s*(\d+)/i);
    if (!m) return { rows: 3, cols: 3 };
    return { rows: Math.max(1, Math.min(50, Number(m[1]))), cols: Math.max(1, Math.min(20, Number(m[2]))) };
  }

  return { catalog, filter, parseSlash, parseTableArgs };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterCommand = WriterCommand;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterCommand;
