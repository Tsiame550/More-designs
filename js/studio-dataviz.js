/* studio-dataviz.js — Tables, charts, CSV import */
(/** Initialize the studio dataviz module in its private scope. */ function (global) {
  'use strict';

  const CHART_COLORS = ['#000000', '#9CA3AF', '#999999', '#6366F1', '#059669', '#D97706'];

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  /** Compute table to tsv. Returns the result of map.join. */
  function tableToTsv(data) {
    return (data || []).map(/** Compute join. */ function (row) {
      return (row || []).map(/** Compute string. */ function (c) { return String(c == null ? '' : c); }).join('\t');
    }).join('\n');
  }

  /** Compute tsv to table. Returns a derived array. */
  function tsvToTable(tsv) {
    return String(tsv || '').trim().split(/\r?\n/).filter(Boolean).map(/** Split the supplied value. */ function (line) {
      return line.split('\t');
    });
  }

  /** Normalize chart block. Returns b. */
  function normalizeChartBlock(b) {
    if (!b || b.type !== 'chart') return b;
    if (!b.chartType) b.chartType = 'bar';
    if (!Array.isArray(b.chartLabels)) b.chartLabels = ['A', 'B', 'C'];
    if (!Array.isArray(b.chartValues)) b.chartValues = [40, 64, 88];
    if (!b.chartColor) b.chartColor = CHART_COLORS[0];
    if (b.chartTitle == null) b.chartTitle = '';
    return b;
  }

  /** Compute chart pairs. Returns pairs. */
  function chartPairs(b) {
    normalizeChartBlock(b);
    const pairs = [];
    for (let i = 0; i < b.chartLabels.length; i++) {
      pairs.push({ label: b.chartLabels[i], value: Number(b.chartValues[i]) || 0 });
    }
    return pairs;
  }

  /** Render chart html. */
  function renderChartHtml(b) {
    normalizeChartBlock(b);
    const pairs = chartPairs(b);
    const w = b.width || 280;
    const h = b.height || 160;
    const pad = { t: 16, r: 12, b: 28, l: 36 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const max = Math.max.apply(null, pairs.map(/** Select p.value. */ function (p) { return p.value; }).concat([1]));
    let svg = '';
    if (b.chartType === 'line') {
      const pts = pairs.map(/** Complete pairs.map. */ function (p, i) {
        const x = pad.l + (pairs.length <= 1 ? innerW / 2 : (i / (pairs.length - 1)) * innerW);
        const y = pad.t + innerH - (p.value / max) * innerH;
        return x + ',' + y;
      }).join(' ');
      svg = '<polyline fill="none" stroke="' + esc(b.chartColor) + '" stroke-width="2.5" points="' + pts + '"/>' +
        pairs.map(/** Complete pairs.map; run esc. */ function (p, i) {
          const x = pad.l + (pairs.length <= 1 ? innerW / 2 : (i / (pairs.length - 1)) * innerW);
          const y = pad.t + innerH - (p.value / max) * innerH;
          return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + esc(b.chartColor) + '"/>';
        }).join('');
    } else {
      const barW = Math.max(12, innerW / pairs.length * 0.55);
      const gap = innerW / pairs.length;
      svg = pairs.map(/** Complete pairs.map. */ function (p, i) {
        const bh = (p.value / max) * innerH;
        const x = pad.l + i * gap + (gap - barW) / 2;
        const y = pad.t + innerH - bh;
        const col = CHART_COLORS[i % CHART_COLORS.length];
        return '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" fill="' + col + '" rx="3"/>';
      }).join('');
    }
    const labels = pairs.map(/** Complete pairs.map; run esc. */ function (p, i) {
      const x = pad.l + (pairs.length <= 1 ? innerW / 2 : i * (innerW / (pairs.length - 1 || 1)));
      const lx = b.chartType === 'bar' ? pad.l + i * (innerW / pairs.length) + (innerW / pairs.length) / 2 : x;
      return '<text x="' + lx + '" y="' + (h - 8) + '" text-anchor="middle" font-size="9" fill="#6B7280">' + esc(p.label) + '</text>';
    }).join('');
    const title = b.chartTitle
      ? '<text x="' + (w / 2) + '" y="12" text-anchor="middle" font-size="11" font-weight="600" fill="#111827">' + esc(b.chartTitle) + '</text>'
      : '';
    return '<div class="studio-chart" style="width:100%;height:100%">' +
      '<svg width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet">' +
      title +
      '<line x1="' + pad.l + '" y1="' + (pad.t + innerH) + '" x2="' + (w - pad.r) + '" y2="' + (pad.t + innerH) + '" stroke="#E5E7EB"/>' +
      svg + labels +
      '</svg></div>';
  }

  /** Create chart block. Returns the result of StudioData.createBlock. */
  function createChartBlock(opts) {
    if (!global.StudioData) return null;
    opts = opts || {};
    return StudioData.createBlock('chart', Object.assign({
      width: 280,
      height: 160,
      chartType: opts.chartType || 'bar',
      chartLabels: opts.chartLabels || ['Q1', 'Q2', 'Q3'],
      chartValues: opts.chartValues || [40, 64, 88],
      chartTitle: opts.chartTitle || 'Chart',
      chartColor: CHART_COLORS[0],
    }, opts));
  }

  /** Create table block. Returns the result of StudioData.createBlock. */
  function createTableBlock(opts) {
    if (global.StudioPrint && StudioPrint.createTableBlock) {
      return StudioPrint.createTableBlock(opts);
    }
    if (!global.StudioData) return null;
    const rows = (opts && opts.rows) || 3;
    const cols = (opts && opts.cols) || 3;
    const data = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        row.push(r === 0 ? 'Header ' + (c + 1) : 'Cell ' + r + '-' + (c + 1));
      }
      data.push(row);
    }
    return StudioData.createBlock('table', Object.assign({
      width: cols * 100, height: rows * 32 + 8, tableData: data, tableHeader: true, fontSize: 12,
    }, opts || {}));
  }

  /** Apply csv to table. */
  function applyCsvToTable(block, csvText, opts) {
    opts = opts || {};
    const data = parseCsv(csvText);
    if (!data.length) return false;
    block.tableData = data;
    block.tableHeader = opts.header !== false;
    const cols = Math.max.apply(null, data.map(/** Select r.length. */ function (r) { return r.length; }));
    block.width = Math.max(block.width || 200, cols * 96);
    block.height = Math.max(block.height || 80, data.length * 28 + 12);
    return true;
  }

  /** Render table html. */
  function renderTableHtml(b) {
    if (b.menuTable && global.StudioFeatures) return StudioFeatures.menuHtml(b);
    if (global.StudioPrint && StudioPrint.renderTableHtml) {
      return StudioPrint.renderTableHtml(b);
    }
    return '<table style="width:100%;height:100%;border-collapse:collapse;font-size:' + (b.fontSize || 16) + 'px">' + (b.tableData || []).map(/** Complete map. */ row => '<tr>' + row.map(/** Complete row.map; run esc. */ cell => '<td style="padding:6px;border:1px solid #ddd">' + esc(cell) + '</td>').join('') + '</tr>').join('') + '</table>';
  }

  /** Compute epub html for block. */
  function epubHtmlForBlock(b) {
    if (b.type === 'table') {
      const data = b.tableData || [];
      const rows = data.map(/** Complete data.map; run map. */ function (row, ri) {
        const tag = b.tableHeader !== false && ri === 0 ? 'th' : 'td';
        return '<tr>' + (row || []).map(/** Complete map; run esc. */ function (cell) {
          return '<' + tag + '>' + esc(cell) + '</' + tag + '>';
        }).join('') + '</tr>';
      }).join('');
      return '<table class="epub-table" style="width:100%;border-collapse:collapse;margin:1em 0">' + rows + '</table>';
    }
    if (b.type === 'chart') {
      const pairs = chartPairs(b);
      const rows = pairs.map(/** Complete pairs.map; run esc and String. */ function (p) {
        return '<tr><td>' + esc(p.label) + '</td><td>' + esc(String(p.value)) + '</td></tr>';
      }).join('');
      const title = b.chartTitle ? '<caption>' + esc(b.chartTitle) + '</caption>' : '';
      return '<figure class="chart-figure"><table class="epub-table">' + title +
        '<thead><tr><th>Label</th><th>Value</th></tr></thead><tbody>' + rows + '</tbody></table></figure>';
    }
    return '';
  }

  /** Compute dataviz tools. Returns an array. */
  function datavizTools() {
    return [
      {
        id: 'data-bar-chart',
        label: 'Bar chart',
        category: 'Data',
        desc: 'Place an editable bar chart on the page.',
        run: /** Compute run. */ async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const nb = createChartBlock({ chartType: 'bar', zIndex: StudioData.nextZIndex(page) });
          page.blocks.push(nb);
          ctx.selectBlock(nb.id);
          ctx.commit();
          ctx.toast('Bar chart placed.');
        },
      },
      {
        id: 'data-line-chart',
        label: 'Line chart',
        category: 'Data',
        desc: 'Place an editable line chart on the page.',
        run: /** Compute run. */ async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const nb = createChartBlock({ chartType: 'line', zIndex: StudioData.nextZIndex(page) });
          page.blocks.push(nb);
          ctx.selectBlock(nb.id);
          ctx.commit();
          ctx.toast('Line chart placed.');
        },
      },
      {
        id: 'data-csv-table',
        label: 'CSV → table',
        category: 'Data',
        desc: 'Paste CSV or TSV to create or update a table.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          const page = ctx.page();
          if (!page) return;
          const sample = 'Region,Sales,Growth\nNorth,42,8%\nSouth,31,5%';
          const csv = await ctx.prompt('Paste CSV or tab-separated data:', sample);
          if (csv == null || !csv.trim()) return;
          let target = b && b.type === 'table' ? b : null;
          if (!target) {
            target = createTableBlock({ x: 56, y: 180, zIndex: StudioData.nextZIndex(page) });
            page.blocks.push(target);
            ctx.selectBlock(target.id);
          }
          if (applyCsvToTable(target, csv)) {
            ctx.commit();
            ctx.toast('Table updated from CSV.');
          } else {
            ctx.toast('Could not parse CSV.');
          }
        },
      },
      {
        id: 'data-table',
        label: 'Insert table',
        category: 'Data',
        desc: 'Place a 3×3 editable table.',
        run: /** Compute run. */ async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const nb = createTableBlock({ x: 56, y: 200, zIndex: StudioData.nextZIndex(page) });
          page.blocks.push(nb);
          ctx.selectBlock(nb.id);
          ctx.commit();
          ctx.toast('Table placed.');
        },
      },
    ];
  }

  global.StudioDataviz = {
    CHART_COLORS: CHART_COLORS,
    parseCsv: parseCsv,
    tableToTsv: tableToTsv,
    tsvToTable: tsvToTable,
    normalizeChartBlock: normalizeChartBlock,
    renderChartHtml: renderChartHtml,
    renderTableHtml: renderTableHtml,
    createChartBlock: createChartBlock,
    createTableBlock: createTableBlock,
    applyCsvToTable: applyCsvToTable,
    epubHtmlForBlock: epubHtmlForBlock,
    datavizTools: datavizTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
