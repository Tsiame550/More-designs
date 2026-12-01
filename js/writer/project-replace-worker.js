'use strict';
importScripts('/js/writer/model.js');
self.onmessage = /** Compute self.onmessage. */ event => {
  try {
    const { doc, query, replacement, regex, caseSensitive } = event.data;
    const pattern = regex ? query : String(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const expression = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
    let count = 0;
    const change = /** Compute change. */ block => {
      const original = String(block.text || '');
      const matches = [...original.matchAll(expression)];
      for (const match of matches.reverse()) {
        const inserted = String(replacement).replace(/\$(\$|&|\d{1,2})/g, /** Complete String.replace; build the formatted text or select match or reuse raw or select match. */ (raw, key) => key === '$' ? '$' : key === '&' ? match[0] : match[Number(key)] == null ? raw : match[Number(key)]);
        WriterModel.deleteText(block, match.index, match.index + match[0].length);
        WriterModel.insertText(block, match.index, inserted);
        count++;
      }
    };
    for (const block of doc.content || []) {
      if (WriterModel.isTextBlock(block)) change(block);
      else if (block.type === 'table') for (const row of block.rows || []) for (const cell of row) change(cell);
    }
    self.postMessage({ doc, count });
  } catch (error) { self.postMessage({ error: error.message }); }
};
