/* Structured references and timeline checks; no inferred story facts or automatic edits. */
const WriterPlanning = (/** Initialize the planning module in its private scope. */ () => {
  'use strict';
  const fold = /** Compute fold. Returns the result of String.normalize.trim.toLocaleLowerCase. */ text => String(text || '').normalize('NFC').trim().toLocaleLowerCase();
  const escape = /** Escape text. Returns the transformed text. */ text => String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** Compute included. Returns a new Set value. */
  function included(project) {
    const excluded = new Set();
    for (const n of project.nodes) if (n.include === false || n.status === 'Cut') for (const id of WriterProject.descendants(project, n.id)) excluded.add(id);
    return new Set(project.nodes.filter(/** Exclude excluded.has. */ n => !excluded.has(n.id)).map(/** Select n.id. */ n => n.id));
  }
  /** Check whether. */
  function matches(node, filter = {}, includedIds) {
    if (filter.query && !fold([node.title,node.synopsis,node.label,node.status,node.pov].join(' ')).includes(fold(filter.query))) return false;
    if (filter.kind && node.kind !== filter.kind || filter.status && node.status !== filter.status) return false;
    if (filter.label && !fold(node.label).includes(fold(filter.label)) || filter.pov && !fold(node.pov).includes(fold(filter.pov))) return false;
    if (filter.unwritten && Number(node.words) > 0) return false;
    if (filter.include === 'included' && !includedIds?.has(node.id) || filter.include === 'excluded' && includedIds?.has(node.id)) return false;
    return true;
  }
  /** Compute iso. Returns the value selected by the condition. */
  function iso(text) {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(String(text || '')); if (!match) return null;
    const date = new Date(0); date.setUTCFullYear(+match[1], +match[2] - 1, +match[3]); date.setUTCHours(+(match[4] || 0), +(match[5] || 0), 0, 0);
    return date.getUTCFullYear() === +match[1] && date.getUTCMonth() === +match[2] - 1 && date.getUTCDate() === +match[3] && +(match[4] || 0) < 24 && +(match[5] || 0) < 60 ? date.getTime() : null;
  }
  /** Compute timeline. Returns the result of rows.map.sort. */
  function timeline(project, filter = {}, order = 'date') {
    const includedIds = included(project), rows = WriterProject.ordered(project).filter(/** Complete WriterProject.ordered.filter; run matches. */ n => (n.date || n.endDate || n.timelineOrder !== '' && n.timelineOrder != null) && matches(n, filter, includedIds));
    return rows.map(/** Build a result with manuscriptIndex. */ (n, index) => ({ ...n, manuscriptIndex: index })).sort(/** Compute locale compare or compare a.manuscript index with b.manuscript index. */ (a, b) => {
      if (order === 'manual') { const x = a.timelineOrder === '' || a.timelineOrder == null ? Infinity : Number(a.timelineOrder), y = b.timelineOrder === '' || b.timelineOrder == null ? Infinity : Number(b.timelineOrder); return x - y || a.manuscriptIndex - b.manuscriptIndex; }
      const x = iso(a.date), y = iso(b.date); if (x != null && y != null) return x - y || a.manuscriptIndex - b.manuscriptIndex;
      if (x != null || y != null) return x != null ? -1 : 1;
      return String(a.date || '').localeCompare(String(b.date || ''), undefined, { numeric: true }) || a.manuscriptIndex - b.manuscriptIndex;
    });
  }
  /** Compute aliases. Returns an array. */
  function aliases(entry) { return [...new Set([entry.name, ...String(entry.fields?.Aliases || '').split(/[,;\n]/)].map(/** Trim the supplied value. */ x => x.trim()).filter(Boolean))]; }
  /** Compute metadata issues. Returns issues. */
  function metadataIssues(project) {
    const issues = [], ids = new Set(project.nodes.map(/** Select n.id. */ n => n.id)), deleted = new Set((project.trash || []).flatMap(/** Complete flatMap; transform the collection into result values. */ t => t.nodes.map(/** Select n.id. */ n => n.id))), entities = new Set(project.bible.map(/** Select e.id. */ e => e.id)), owners = new Map(), characters = new Set();
    for (const e of project.bible) {
      for (const name of aliases(e)) { const key = fold(name); if (!owners.has(key)) owners.set(key, []); owners.get(key).push(e); if (/character/i.test(e.type)) characters.add(key); }
      for (const id of e.sceneIds || []) if (!ids.has(id)) issues.push({ kind: 'reference', entryId: e.id, message: e.name + ' links to ' + (deleted.has(id) ? 'a deleted manuscript item.' : 'a missing manuscript item.') });
      for (const r of e.relations || []) if (!entities.has(r.targetId) || r.targetId === e.id) issues.push({ kind: 'relationship', entryId: e.id, message: e.name + ' has a ' + (r.targetId === e.id ? 'self-referencing' : 'missing') + ' relationship target.' });
    }
    for (const [name, list] of owners) if (new Set(list.map(/** Select e.id. */ e => e.id)).size > 1) issues.push({ kind: 'alias', entryId: list[0].id, message: 'Possible ambiguous name or alias “' + name + '”: ' + list.map(/** Select e.name. */ e => e.name).join(', ') + '.' });
    for (const n of project.nodes) {
      if (n.pov && !characters.has(fold(n.pov))) issues.push({ kind: 'pov', sceneId: n.id, message: 'POV “' + n.pov + '” in ' + n.title + ' has no matching Character entry or alias.' });
      if (n.date && /^\d{4}-\d{2}-\d{2}/.test(n.date) && iso(n.date) == null) issues.push({ kind: 'date', sceneId: n.id, message: n.title + ' has an invalid ISO story date.' });
      if (n.endDate && /^\d{4}-\d{2}-\d{2}/.test(n.endDate) && iso(n.endDate) == null) issues.push({ kind: 'date', sceneId: n.id, message: n.title + ' has an invalid ISO end date.' });
      if (iso(n.date) != null && iso(n.endDate) != null && iso(n.endDate) < iso(n.date)) issues.push({ kind: 'date', sceneId: n.id, message: n.title + ' ends before it starts.' });
    }
    return issues;
  }
  /** Compute consistency. Returns an object containing issues, limited, scanned, revision. */
  async function consistency(project, limit = 200) {
    const issues = metadataIssues(project), ids = included(project);
    const entities = project.bible.slice(0, 200).map(/** Build a result with entry, terms. */ e => ({ entry: e, terms: aliases(e).slice(0,20).filter(/** Check name.length against 3 and check name.length against 160. */ name => name.length >= 3 && name.length <= 160).map(/** Build a result with name, pattern. */ name => ({ name, pattern: new RegExp('(?<![\\p{L}\\p{N}])' + escape(name) + '(?![\\p{L}\\p{N}])', 'giu') })) }));
    let scanned = 0;
    for (const n of WriterProject.ordered(project)) {
      if (!ids.has(n.id) || issues.length >= limit) continue;
      const record = await WriterProject.get('scenes', n.id); if (!record) continue; scanned++;
      const text = WriterProject.text(record.doc);
      for (const { entry, terms } of entities) {
        let mentioned = false, variant = '';
        for (const term of terms) { term.pattern.lastIndex = 0; const match = term.pattern.exec(text); if (match) { mentioned = true; if (match[0] !== term.name) variant = match[0]; } }
        if (mentioned && !(entry.sceneIds || []).includes(n.id)) issues.push({ kind: 'appearance', entryId: entry.id, sceneId: n.id, message: entry.name + ' is mentioned in ' + n.title + ' but has no appearance link.' });
        if (variant) issues.push({ kind: 'capitalization', entryId: entry.id, sceneId: n.id, message: 'Check capitalization “' + variant + '” against ' + entry.name + ' and its aliases in ' + n.title + '.' });
        if (issues.length >= limit) break;
      }
    }
    return { issues: issues.slice(0, limit), limited: issues.length >= limit || project.bible.length > 200 || project.bible.some(/** Check aliases.length against 20 or compute some. */ e => aliases(e).length > 20 || aliases(e).some(/** Check name.length against 160. */ name => name.length > 160)), scanned, revision: project.revision };
  }
  const imageUrls = new Map();
  /** Compute image source. Returns url. */
  async function imageSource(project, entry) {
    if (!entry.imageAttachmentId) return /^data:image\/(?:png|jpeg);base64,[a-z\d+/=]+$/i.test(entry.image || '') ? entry.image : '';
    const key = project.id + ':' + entry.imageAttachmentId;
    if (imageUrls.has(key)) return imageUrls.get(key);
    const file = await WriterProject.get('attachments', entry.imageAttachmentId);
    if (!file || file.projectId !== project.id || !/^image\/(?:png|jpeg)$/.test(file.type) || !file.blob) return '';
    const url = URL.createObjectURL(file.blob); imageUrls.set(key,url);
    if (imageUrls.size > 20) { const first = imageUrls.keys().next().value; URL.revokeObjectURL(imageUrls.get(first)); imageUrls.delete(first); }
    return url;
  }
  /** Compute image. Returns data. */
  async function image(file) {
    if (!/^image\/(?:png|jpeg|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) throw Error('Choose a PNG, JPEG or WebP image under 5 MB.');
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode(); if (img.naturalWidth * img.naturalHeight > 25000000) throw Error('Keep reference images under 25 megapixels.');
      const scale = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight)), canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d'); if (file.type !== 'image/png') { ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); } ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const data = canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', .85); if (data.length > 1800000) throw Error('This reference image is too large after resizing. Choose a simpler image.'); return data;
    } finally { URL.revokeObjectURL(url); }
  }
  return { matches, included, iso, timeline, aliases, metadataIssues, consistency, image, imageSource };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterPlanning = WriterPlanning;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterPlanning;
