/**
 * writer/chart.js — SVG charts from a live table or pasted CSV (one or two series).
 */
const WriterChart = (/** Initialize the chart module in its private scope. */ () => {
  'use strict';

  const COLORS = ['#1D4ED8', '#0F766E', '#B45309', '#7C3AED', '#BE123C', '#374151'];
  const TOTAL_RE = /^(total|subtotal|grand total|sum|balance due)$/i;

  /** Compute cell text. Returns the result of String. */
  function cellText(cell) {
    if (cell == null) return '';
    if (typeof cell === 'string' || typeof cell === 'number') return String(cell);
    return String(cell.text != null ? cell.text : '');
  }

  /** Parse number. Returns an object containing ok, value. */
  function parseNumber(raw) {
    const s = String(raw == null ? '' : raw).trim();
    if (!s) return { ok: false, value: 0 };
    const compact = s.replace(/\s/g, '').replace(/^[($€£]/, '').replace(/[)%]$/, '');
    const neg = /^\(.*\)$/.test(compact);
    const n = parseFloat(compact.replace(/[(),]/g, '').replace(/[^0-9.-]/g, ''));
    if (isNaN(n)) return { ok: false, value: 0 };
    return { ok: true, value: neg ? -n : n };
  }

  /** Format number. Returns the result of String. */
  function formatNumber(n) {
    const v = Number(n) || 0;
    if (Math.abs(v) >= 1000) {
      return v.toLocaleString('en-US', { maximumFractionDigits: v % 1 ? 1 : 0 });
    }
    if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    return String(Math.round(v * 100) / 100);
  }

  /** Parse csv. Returns a derived array. */
  function parseCsv(text) {
    const lines = String(text || '').trim().split(/\r?\n/).filter(/** Trim the supplied value. */ function (l) { return l.trim(); });
    return lines.map(/** Reuse out. */ function (line) {
      const out = [];
      let cur = '';
      let inQuote = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { inQuote = !inQuote; continue; }
        if ((ch === ',' || ch === '\t') && !inQuote) { out.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      out.push(cur.trim());
      return out;
    }).filter(/** Compute some. */ function (row) { return row.some(/** Reuse c. */ function (c) { return c; }); });
  }

  /** Compute list columns. Returns cols. */
  function listColumns(table) {
    const rows = (table && table.rows) || [];
    const width = rows.reduce(/** Compute max. */ function (m, row) { return Math.max(m, (row || []).length); }, 0);
    const header = table && table.headerRow && rows[0] ? rows[0] : null;
    const start = table && table.headerRow ? 1 : 0;
    const cols = [];
    for (let c = 0; c < width; c++) {
      let hits = 0;
      let cells = 0;
      for (let r = start; r < rows.length; r++) {
        if (table && table.footerRow && r === rows.length - 1) continue;
        const t = cellText((rows[r] || [])[c]);
        if (!t) continue;
        cells += 1;
        if (parseNumber(t).ok) hits += 1;
      }
      cols.push({
        index: c,
        name: header ? (cellText(header[c]).trim() || ('Column ' + (c + 1))) : ('Column ' + (c + 1)),
        numeric: cells > 0 && hits / cells >= 0.6,
      });
    }
    return cols;
  }

  /** Compute table label. */
  function tableLabel(table, index) {
    if (table && table.caption) return table.caption;
    const cols = listColumns(table).map(/** Select c.name. */ function (c) { return c.name; }).slice(0, 4);
    return 'Table ' + ((index || 0) + 1) + (cols.length ? ': ' + cols.join(', ') : '');
  }

  /** Check whether total row. Returns whether the condition matches. */
  function isTotalRow(row, firstCol) {
    return TOTAL_RE.test(cellText((row || [])[firstCol == null ? 0 : firstCol]).trim());
  }

  /** Compute suggest from table. Returns an object containing labelCol, valueCol, valueCol2, skipFooter. */
  function suggestFromTable(table) {
    const cols = listColumns(table);
    let labelCol = 0;
    const textCol = cols.find(/** Exclude c.numeric. */ function (c) { return !c.numeric; });
    if (textCol) labelCol = textCol.index;
    const numeric = cols.filter(/** Select c.numeric and exclude matching c.index and label col. */ function (c) { return c.numeric && c.index !== labelCol; });
    let valueCol = cols.length > 1 ? 1 : 0;
    if (numeric.length) {
      valueCol = numeric[numeric.length - 1].index;
    }
    return {
      labelCol: labelCol,
      valueCol: valueCol,
      valueCol2: null,
      skipFooter: !!(table && (table.footerRow || ((table.rows || []).some(/** Check whether total row. */ function (row) { return isTotalRow(row, labelCol); })))),
    };
  }

  /** Compute pairs from arrays. Returns the value selected by the condition. */
  function pairsFromArrays(labels, values) {
    const L = labels || [];
    const V = values || [];
    const n = Math.max(L.length, V.length);
    const pairs = [];
    for (let i = 0; i < n; i++) {
      pairs.push({ label: String(L[i] == null ? ('Item ' + (i + 1)) : L[i]), value: Number(V[i]) || 0 });
    }
    return pairs.length ? pairs : [{ label: 'A', value: 1 }];
  }

  /** Convert from table. Returns an object containing labels, values, values2, labelCol, valueCol, valueCol2. */
  function fromTable(table, opts) {
    opts = opts || {};
    const rows = (table && table.rows) || [];
    if (!rows.length) return { labels: ['A', 'B'], values: [1, 2], values2: null };
    const guess = suggestFromTable(table);
    const labelCol = opts.labelCol == null ? guess.labelCol : Number(opts.labelCol);
    const valueCol = opts.valueCol == null ? guess.valueCol : Number(opts.valueCol);
    const valueCol2 = opts.valueCol2 == null || opts.valueCol2 === '' || opts.valueCol2 === -1
      ? null
      : Number(opts.valueCol2);
    const skipFooter = opts.skipFooter == null ? guess.skipFooter : !!opts.skipFooter;
    const start = table.headerRow ? 1 : 0;
    const last = rows.length - 1;
    const labels = [];
    const values = [];
    const values2 = valueCol2 == null || valueCol2 === valueCol ? null : [];
    for (let r = start; r < rows.length; r++) {
      if (skipFooter && table.footerRow && r === last) continue;
      const row = rows[r] || [];
      if (skipFooter && isTotalRow(row, labelCol)) continue;
      const lab = cellText(row[labelCol]).trim();
      const parsed = parseNumber(cellText(row[valueCol]));
      if (!lab && !parsed.ok) continue;
      labels.push(lab || ('Row ' + (r + 1)));
      values.push(parsed.ok ? parsed.value : 0);
      if (values2) {
        const p2 = parseNumber(cellText(row[valueCol2]));
        values2.push(p2.ok ? p2.value : 0);
      }
    }
    if (!labels.length) return { labels: ['Empty'], values: [0], values2: null };
    return {
      labels: labels,
      values: values,
      values2: values2,
      labelCol: labelCol,
      valueCol: valueCol,
      valueCol2: values2 ? valueCol2 : null,
      skipFooter: skipFooter,
    };
  }

  /** Convert from csv. Returns an object containing labels, values, values2. */
  function fromCsv(text, opts) {
    opts = opts || {};
    const rows = parseCsv(text);
    if (!rows.length) return { labels: [], values: [], values2: null };
    let start = 0;
    if (opts.header === true) start = 1;
    else if (opts.header !== false && rows.length > 1 && !parseNumber(rows[0][1]).ok) start = 1;
    const labels = [];
    const values = [];
    const hasSecond = rows.some(/** Complete rows.some; run parseNumber. */ function (r, i) { return i >= start && r.length > 2 && parseNumber(r[2]).ok; });
    const values2 = hasSecond ? [] : null;
    for (let r = start; r < rows.length; r++) {
      labels.push(rows[r][0] || ('Row ' + (r + 1)));
      values.push(parseNumber(rows[r][1]).value);
      if (values2) values2.push(parseNumber(rows[r][2]).value);
    }
    return { labels: labels, values: values, values2: values2 };
  }

  /** Convert to csv. Returns the result of lines.join. */
  function toCsv(labels, values, values2) {
    const lines = [values2 ? 'Label,Series1,Series2' : 'Label,Value'];
    (labels || []).forEach(/** Apply String to this entry. */ function (l, i) {
      const lab = String(l || '').indexOf(',') >= 0 ? '"' + l + '"' : String(l || '');
      if (values2) lines.push(lab + ',' + (values[i] == null ? 0 : values[i]) + ',' + (values2[i] == null ? 0 : values2[i]));
      else lines.push(lab + ',' + (values[i] == null ? 0 : values[i]));
    });
    return lines.join('\n');
  }

  /** Compute series of. Returns an object containing labels, series. */
  function seriesOf(block, doc) {
    let labels = (block && block.labels) || [];
    let values = (block && block.values) || [];
    let values2 = block && Array.isArray(block.values2) ? block.values2 : null;
    let name1 = (block && block.seriesName) || 'Series 1';
    let name2 = (block && block.seriesName2) || 'Series 2';
    let color1 = (block && block.color) || COLORS[0];
    let color2 = (block && block.color2) || COLORS[1];

    if (block && block.tableId && doc) {
      const table = (doc.content || []).find(/** Match b.id to block.table id and check b.type against table. */ function (b) { return b.id === block.tableId && b.type === 'table'; });
      if (table) {
        const data = fromTable(table, block.fromTable || {});
        labels = data.labels;
        values = data.values;
        values2 = data.values2;
        const cols = listColumns(table);
        const ft = block.fromTable || {};
        if (ft.valueCol != null && cols[ft.valueCol]) name1 = cols[ft.valueCol].name || name1;
        if (data.values2 && ft.valueCol2 != null && cols[ft.valueCol2]) name2 = cols[ft.valueCol2].name || name2;
      }
    }

    const series = [{ name: name1, values: values, color: color1 }];
    if (values2 && values2.length) {
      series.push({ name: name2, values: values2, color: color2 });
    }
    return { labels: labels.length ? labels : ['A'], series: series };
  }

  /** Resolve pairs. Returns the result of pairsFromArrays. */
  function resolvePairs(block, doc) {
    const data = seriesOf(block, doc);
    return pairsFromArrays(data.labels, data.series[0].values);
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute nice max. */
  function niceMax(max) {
    const m = Math.max(Number(max) || 0, 0);
    if (m <= 0) return 1;
    const exp = Math.pow(10, Math.floor(Math.log10(m)));
    const n = m / exp;
    const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return nice * exp;
  }

  /** Wrap label. */
  function wrapLabel(label, max) {
    const s = String(label || '').trim();
    if (s.length <= max) return s;
    const cut = s.lastIndexOf(' ', max);
    return (cut > 6 ? s.slice(0, cut) : s.slice(0, max - 1)) + '…';
  }

  /** Split label. Returns an array. */
  function splitLabel(label, maxChars) {
    const words = String(label || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [''];
    const lines = [];
    let cur = '';
    words.forEach(/** Update cur from words. */ function (w) {
      const next = cur ? cur + ' ' + w : w;
      if (cur && next.length > maxChars) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    });
    if (cur) lines.push(cur);
    if (lines.length <= 2) return lines;
    return [lines[0], wrapLabel(lines.slice(1).join(' '), maxChars)];
  }

  /** Convert to svg. */
  function toSvg(block, doc) {
    block = block || {};
    const data = seriesOf(block, doc);
    const labels = data.labels;
    const series = data.series;
    const dual = series.length > 1;
    const w = block.width || 420;
    const linesPer = labels.map(/** Select split label.length. */ function (lab) { return splitLabel(lab, 14).length; });
    const twoLine = linesPer.some(/** Check n against 1. */ function (n) { return n > 1; });
    const legendH = dual ? 18 : 0;
    const h = block.height || (twoLine ? 216 : 196) + legendH;
    const pad = { t: (block.title ? 26 : 14) + legendH, r: 12, b: twoLine ? 36 : 24, l: 40 };
    const innerW = Math.max(40, w - pad.l - pad.r);
    const innerH = Math.max(36, h - pad.t - pad.b);
    let peak = 0;
    series.forEach(/** Apply forEach to this entry. */ function (s) {
      (s.values || []).forEach(/** Update peak from the current entry. */ function (v) { if (v > peak) peak = v; });
    });
    const max = niceMax(peak);
    const n = Math.max(1, labels.length);
    const slot = Math.min(72, innerW / n);
    const groupW = slot * n;
    const origin = pad.l + Math.max(0, (innerW - groupW) / 2);
    /** Compute x at. */
    function xAt(i) {
      if (block.chartType === 'line') {
        return pad.l + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
      }
      return origin + i * slot + slot / 2;
    }
    const ticks = 4;
    let grid = '';
    for (let t = 0; t <= ticks; t++) {
      const frac = t / ticks;
      const y = pad.t + innerH - frac * innerH;
      grid += '<line x1="' + pad.l + '" y1="' + y + '" x2="' + (w - pad.r) + '" y2="' + y + '" stroke="#F3F4F6"/>' +
        '<text x="' + (pad.l - 6) + '" y="' + (y + 3) + '" text-anchor="end" font-size="9" fill="#9CA3AF">' +
        esc(formatNumber(max * frac)) + '</text>';
    }
    let plot = '';
    if (block.chartType === 'line') {
      plot = series.map(/** Complete series.map; run esc. */ function (s) {
        const pts = labels.map(/** Complete labels.map; run Number and xAt. */ function (_, i) {
          const v = Number((s.values || [])[i]) || 0;
          return xAt(i) + ',' + (pad.t + innerH - (v / max) * innerH);
        }).join(' ');
        const dots = labels.map(/** Complete labels.map; run Number and xAt. */ function (_, i) {
          const v = Number((s.values || [])[i]) || 0;
          const x = xAt(i);
          const y = pad.t + innerH - (v / max) * innerH;
          return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="' + esc(s.color) + '"/>';
        }).join('');
        return '<polyline fill="none" stroke="' + esc(s.color) + '" stroke-width="2" points="' + pts + '"/>' + dots;
      }).join('');
    } else {
      const barCount = series.length;
      const barW = Math.max(8, Math.min(dual ? 22 : 36, (slot * 0.7) / barCount));
      plot = labels.map(/** Compute join. */ function (_, i) {
        return series.map(/** Complete series.map; run Number and xAt. */ function (s, si) {
          const v = Number((s.values || [])[i]) || 0;
          const bh = (v / max) * innerH;
          const cx = xAt(i) - ((barCount - 1) * barW) / 2 + si * barW;
          const x = cx - barW / 2;
          const y = pad.t + innerH - bh;
          const inside = bh >= 18 && !dual;
          return '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + Math.max(0, bh) + '" fill="' + esc(s.color) + '" rx="3"/>' +
            (dual ? '' : ('<text x="' + cx + '" y="' + (inside ? y + 12 : y - 5) + '" text-anchor="middle" font-size="9" font-weight="600" fill="' +
              (inside ? '#ffffff' : '#111827') + '">' + esc(formatNumber(v)) + '</text>'));
        }).join('');
      }).join('');
    }
    const axisLabels = labels.map(/** Complete labels.map; run xAt and splitLabel. */ function (lab, i) {
      const x = xAt(i);
      const y = pad.t + innerH + 12;
      const parts = splitLabel(lab, 14);
      const tspans = parts.map(/** Complete parts.map; run esc. */ function (line, li) {
        return '<tspan x="' + x + '" y="' + (y + li * 11) + '">' + esc(line) + '</tspan>';
      }).join('');
      return '<text text-anchor="middle" font-size="9" fill="#6B7280">' + tspans + '</text>';
    }).join('');
    const title = block.title
      ? '<text x="' + (w / 2) + '" y="14" text-anchor="middle" font-size="11" font-weight="600" fill="#111827">' + esc(block.title) + '</text>'
      : '';
    let legend = '';
    if (dual) {
      const ly = block.title ? 28 : 12;
      let lx = pad.l;
      legend = series.map(/** Reuse chunk. */ function (s) {
        const chunk = '<rect x="' + lx + '" y="' + (ly - 7) + '" width="10" height="10" rx="2" fill="' + esc(s.color) + '"/>' +
          '<text x="' + (lx + 14) + '" y="' + ly + '" font-size="10" fill="#374151">' + esc(s.name) + '</text>';
        lx += 14 + Math.min(90, String(s.name).length * 6) + 16;
        return chunk;
      }).join('');
    }
    return '<svg class="w-chart-svg" width="100%" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(plain(block, doc)) + '" preserveAspectRatio="xMidYMid meet">' +
      title + legend + grid +
      '<line x1="' + pad.l + '" y1="' + (pad.t + innerH) + '" x2="' + (w - pad.r) + '" y2="' + (pad.t + innerH) + '" stroke="#E5E7EB"/>' +
      plot + axisLabels + '</svg>';
  }

  /** Compute plain. */
  function plain(block, doc) {
    const data = seriesOf(block, doc);
    const head = block && block.title ? block.title + ': ' : '';
    if (data.series.length === 1) {
      return head + pairsFromArrays(data.labels, data.series[0].values)
        .map(/** Complete pairsFromArrays.map; run formatNumber. */ function (p) { return p.label + ' ' + formatNumber(p.value); }).join(', ');
    }
    return head + data.series.map(/** Complete data.series.map; run map. */ function (s) {
      return s.name + ' [' + (s.values || []).map(formatNumber).join(', ') + ']';
    }).join('; ');
  }

  /** Compute readout. Returns the result of data.labels.map.join. */
  function readout(block, doc) {
    const data = seriesOf(block, doc);
    if (data.series.length === 1) {
      return resolvePairs(block, doc).map(/** Complete resolvePairs.map; run formatNumber. */ function (p) {
        return p.label + ': ' + formatNumber(p.value);
      }).join('  ·  ');
    }
    return data.labels.map(/** Complete data.labels.map. */ function (lab, i) {
      const bits = data.series.map(/** Complete data.series.map; run formatNumber. */ function (s) {
        return s.name + ' ' + formatNumber((s.values || [])[i]);
      });
      return lab + ': ' + bits.join(' / ');
    }).join('  ·  ');
  }

  /** Bind a chart to a table so a table edit updates the chart on every surface. */
  function bindToTable(chart, table, opts) {
    if (!chart || !table) return chart;
    chart.tableId = table.id;
    chart.fromTable = Object.assign({ labelCol: 0, valueCol: 1, valueCol2: null, skipFooter: true }, opts || chart.fromTable || {});
    return chart;
  }

  /** Compute charts for table. Returns the result of filter. */
  function chartsForTable(doc, tableId) {
    if (!tableId) return [];
    return ((doc && doc.content) || []).filter(/** Reuse b and check b.type against chart and match b.table id to table id. */ function (b) {
      return b && b.type === 'chart' && b.tableId === tableId;
    });
  }

  return {
    COLORS, parseCsv, parseNumber, formatNumber, cellText, listColumns, tableLabel,
    suggestFromTable, fromTable, fromCsv, toCsv, seriesOf, resolvePairs, toSvg, plain, readout,
    bindToTable, chartsForTable,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterChart = WriterChart;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterChart;
