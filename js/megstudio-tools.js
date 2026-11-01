/* megstudio-tools.js — 20 editorial tools for magazines & newspapers */
(function (global) {
  'use strict';

  const NEWS_FILLER = 'City officials announced new measures yesterday amid growing public debate. ' +
    'Residents gathered downtown to voice concerns while experts emphasized the need for balanced reporting and long-term planning.\n\n' +
    'The proposal includes phased implementation over twelve months, with community forums scheduled for next week. ' +
    'Stakeholders say transparency and access will remain central to the process.';

  const TOOL_CATEGORIES = ['Layout', 'Typography', 'Images', 'Magazine', 'Newspaper', 'Editorial', 'Workflow', 'Operations', 'Print', 'Data', 'Publish', 'Brand', 'Ecosystem'];

  function columnsTool(cols) {
    return {
      id: 'columns-' + cols,
      label: cols + '-column layout',
      category: 'Layout',
      desc: 'Add ' + cols + ' equal text columns on the current page.',
      run: function (ctx) {
        const page = ctx.page();
        if (!page) return;
        const f = global.MegstudioData.FORMATS[ctx.doc.format || 'letter'] || { width: 816, height: 1056 };
        const m = page.margin || 56;
        const gap = 24;
        const totalW = (page.width || f.width) - m * 2;
        const colW = Math.floor((totalW - gap * (cols - 1)) / cols);
        const top = 180;
        const h = (page.height || f.height) - top - m - 40;
        for (let i = 0; i < cols; i++) {
          const nb = global.MegstudioData.createBlock('body', {
            x: m + i * (colW + gap),
            y: top,
            width: colW,
            height: h,
            text: i === 0 ? 'Column one.\n\nPaste or type your copy here.' : 'Column ' + (i + 1) + '.',
            zIndex: global.MegstudioData.nextZIndex(page) + i,
          });
          page.blocks.push(nb);
        }
        ctx.commit();
      },
    };
  }

  function insertBlockTool(id, label, category, desc, blockType, props) {
    return {
      id: id,
      label: label,
      category: category,
      desc: desc,
      run: async function (ctx) {
        const page = ctx.page();
        if (!page) return;
        const nb = global.MegstudioData.createBlock(blockType, Object.assign({
          zIndex: global.MegstudioData.nextZIndex(page),
        }, props || {}));
        page.blocks.push(nb);
        ctx.selectBlock(nb.id);
        ctx.commit();
      },
    };
  }

  const TOOLS = [
    columnsTool(2),
    columnsTool(3),
    columnsTool(4),
    insertBlockTool('insert-masthead', 'Masthead', 'Editorial', 'Publication name banner for front pages.', 'masthead', {
      x: 48, y: 40, width: 720, height: 72, text: 'THE DAILY HERALD', fontSize: 42, fontWeight: 700,
      letterSpacing: 6, align: 'center', fontFamily: 'Fraunces, Georgia, serif',
    }),
    insertBlockTool('insert-kicker', 'Kicker / label', 'Editorial', 'Small section label above a headline.', 'kicker', {
      x: 56, y: 120, width: 400, height: 24, text: 'EXCLUSIVE', fontSize: 11, fontWeight: 600,
      letterSpacing: 2, color: '#000000',
    }),
    insertBlockTool('insert-deck', 'Deck / standfirst', 'Editorial', 'Summary line under the headline.', 'deck', {
      x: 56, y: 200, width: 704, height: 56, text: 'A concise summary that draws readers into the story below.',
      fontSize: 18, fontStyle: 'italic', lineHeight: 1.45, color: '#4B5563',
    }),
    insertBlockTool('insert-byline', 'Byline', 'Editorial', 'Author credit line.', 'byline', {
      x: 56, y: 168, width: 400, height: 28, text: 'By Jane Reporter', fontSize: 13, color: '#6B7280',
    }),
    insertBlockTool('insert-dateline', 'Dateline', 'Editorial', 'City and date line.', 'dateline', {
      x: 56, y: 148, width: 320, height: 22, text: 'NEW YORK — June 26', fontSize: 12, fontWeight: 600,
      letterSpacing: 1, color: '#374151',
    }),
    insertBlockTool('insert-sidebar', 'Sidebar callout', 'Layout', 'Highlighted sidebar box for quotes or facts.', 'sidebar', {
      x: 520, y: 220, width: 240, height: 200,
      text: 'Key fact\n\nUse sidebars for pull-out stats, quotes, or timelines.',
      fontSize: 13, fill: '#F9FAFB', lineHeight: 1.5,
    }),
    insertBlockTool('insert-credit', 'Photo credit', 'Editorial', 'Photographer / source credit.', 'credit', {
      x: 56, y: 980, width: 400, height: 20, text: 'Photo: Name / Agency', fontSize: 10, color: '#9CA3AF',
    }),
    insertBlockTool('insert-folio', 'Folio line', 'Production', 'Running footer with title and page.', 'folio', {
      x: 56, y: 1010, width: 704, height: 24, text: 'The Daily Herald  ·  Page 01', fontSize: 10,
      align: 'center', color: '#9CA3AF',
    }),
    {
      id: 'style-dropcap',
      label: 'Drop cap style',
      category: 'Typography',
      desc: 'Apply large first-letter styling to selected text block.',
      run: async function (ctx) {
        const b = ctx.selectedBlock();
        if (!b || b.type === 'image') { ctx.toast('Select a text block first.'); return; }
        b.dropcap = !b.dropcap;
        ctx.commit();
      },
    },
    {
      id: 'style-uppercase',
      label: 'All caps headline',
      category: 'Typography',
      desc: 'Toggle uppercase + letter-spacing on selected block.',
      run: function (ctx) {
        const b = ctx.selectedBlock();
        if (!b || b.type === 'image') { ctx.toast('Select a text block first.'); return; }
        b.uppercase = !b.uppercase;
        if (b.uppercase) { b.letterSpacing = b.letterSpacing || 2; }
        ctx.commit();
      },
    },
    {
      id: 'filler-story',
      label: 'Insert filler copy',
      category: 'Text',
      desc: 'Place sample news body text on the page or in selection.',
      run: function (ctx) {
        const page = ctx.page();
        if (!page) return;
        const b = ctx.selectedBlock();
        if (b && b.type !== 'image') {
          b.text = NEWS_FILLER;
        } else {
          const nb = global.MegstudioData.createBlock('body', {
            x: 56, y: 260, width: page.width - 112, height: 400, text: NEWS_FILLER,
            zIndex: global.MegstudioData.nextZIndex(page),
          });
          page.blocks.push(nb);
          ctx.selectBlock(nb.id);
        }
        ctx.commit();
      },
    },
    {
      id: 'find-replace',
      label: 'Find & replace',
      category: 'Text',
      desc: 'Replace text across all pages in the document.',
      run: async function (ctx) {
        const find = await ctx.prompt('Find text');
        if (find == null || !find) return;
        const repl = await ctx.prompt('Replace with', '');
        if (repl == null) return;
        let n = 0;
        ctx.doc.pages.forEach(function (p) {
          (p.blocks || []).forEach(function (b) {
            if (b.text && b.text.indexOf(find) >= 0) {
              b.text = b.text.split(find).join(repl);
              n++;
            }
          });
        });
        ctx.commit();
        ctx.toast('Updated ' + n + ' block(s).');
      },
    },
    {
      id: 'word-count',
      label: 'Word & read time',
      category: 'Text',
      desc: 'Count words and estimate reading time for the whole issue.',
      run: function (ctx) {
        const stats = global.MegstudioData.documentStats(ctx.doc);
        ctx.toast(stats.words + ' words · ~' + stats.readMin + ' min read · ' + stats.pages + ' pages');
      },
    },
    {
      id: 'sync-folios',
      label: 'Sync folios all pages',
      category: 'Production',
      desc: 'Add or update folio lines on every page with publication title.',
      run: async function (ctx) {
        const title = await ctx.prompt('Publication name for folios', ctx.fileName || 'Magazine') || ctx.fileName || 'Magazine';
        global.MegstudioData.applyFoliosAll(ctx.doc, title);
        ctx.commit();
        ctx.toast('Folios updated on all pages.');
      },
    },
    {
      id: 'toggle-bleed',
      label: 'Bleed guides',
      category: 'Production',
      desc: 'Show 3mm bleed area guides for professional print.',
      run: function (ctx) {
        ctx.doc.showBleed = !ctx.doc.showBleed;
        ctx.render();
        ctx.toast(ctx.doc.showBleed ? 'Bleed guides on' : 'Bleed guides off');
      },
    },
    {
      id: 'toggle-baseline',
      label: 'Baseline grid',
      category: 'Production',
      desc: 'Show the column grid and the baseline rhythm.',
      run: function (ctx) {
        ctx.doc.showBaseline = !ctx.doc.showBaseline;
        ctx.render();
        ctx.toast(ctx.doc.showBaseline ? 'Column and baseline grid on' : 'Baseline grid off');
      },
    },
    {
      id: 'toggle-gutter',
      label: 'Center gutter',
      category: 'Production',
      desc: 'Show spread gutter guide at page center.',
      run: function (ctx) {
        ctx.doc.showGutter = !ctx.doc.showGutter;
        ctx.render();
        ctx.toast(ctx.doc.showGutter ? 'Gutter guide on' : 'Gutter guide off');
      },
    },
    {
      id: 'span-spread',
      label: 'Span the spread',
      category: 'Layout',
      desc: 'Let the selected object cross the gutter onto the facing page.',
      run: function (ctx) {
        const b = ctx.selectedBlock();
        if (!b || !ctx.doc) { ctx.toast('Select an object.'); return; }
        let owner = null;
        (ctx.doc.pages || []).some(function (p) {
          if ((p.blocks || []).some(function (x) { return x.id === b.id; })) { owner = p; return true; }
          return false;
        });
        if (!owner) { ctx.toast('Select an object.'); return; }
        const pair = MegstudioData.getSpreadPair(ctx.doc, owner.id);
        const left = pair[0];
        const right = pair[1];
        if (!b.spreadSpan) {
          if (right && right.id === owner.id && left) {
            const idx = owner.blocks.indexOf(b);
            if (idx >= 0) owner.blocks.splice(idx, 1);
            b.x = (b.x || 0) + left.width;
            left.blocks.push(b);
            owner = left;
          }
          b.spreadSpan = true;
          if (left && owner.id === left.id && (b.x || 0) + (b.width || 0) <= left.width) {
            b.width = Math.max(b.width || 0, left.width - (b.x || 0) + 120);
          }
          ctx.commit();
          ctx.toast('Object crosses the gutter. Open the facing spread to place it.');
          return;
        }
        b.spreadSpan = false;
        if (left && right && left.blocks.indexOf(b) >= 0 && (b.x || 0) >= left.width) {
          const idx = left.blocks.indexOf(b);
          left.blocks.splice(idx, 1);
          b.x = b.x - left.width;
          right.blocks.push(b);
        }
        ctx.commit();
        ctx.toast('Object stays on this page');
      },
    },
    {
      id: 'edit-editorial-grid',
      label: 'Column grid…',
      category: 'Layout',
      desc: 'Set columns, gutter, and baseline, then show the grid.',
      run: async function (ctx) {
        const g = MegstudioData.editorialGrid(ctx.doc);
        const raw = await ctx.prompt('Columns, gutter, baseline (px)', g.columns + ', ' + g.gutter + ', ' + g.baseline);
        if (raw == null) return;
        const parts = String(raw).split(/[^0-9.]+/).map(function (n) { return parseFloat(n); }).filter(function (n) { return !isNaN(n); });
        ctx.doc.editorialGrid = Object.assign({}, g, {
          columns: parts[0] || g.columns,
          gutter: parts.length > 1 ? parts[1] : g.gutter,
          baseline: parts[2] || g.baseline,
        });
        ctx.doc.showBaseline = true;
        ctx.commit();
        ctx.toast(ctx.doc.editorialGrid.columns + '-column grid, ' + ctx.doc.editorialGrid.baseline + 'px baseline');
      },
    },
    {
      id: 'page-newspaper-front',
      label: 'Add newspaper front',
      category: 'Layout',
      desc: 'Insert a tabloid-style front page with masthead and lead story.',
      run: function (ctx) {
        ctx.addPage('newspaper-front');
      },
    },
    {
      id: 'page-classifieds',
      label: 'Add classifieds page',
      category: 'Layout',
      desc: 'Insert a classified ads grid page.',
      run: function (ctx) {
        ctx.addPage('classifieds');
      },
    },
    {
      id: 'page-sports',
      label: 'Add sports page',
      category: 'Layout',
      desc: 'Insert sports scores and recap layout.',
      run: function (ctx) {
        ctx.addPage('sports');
      },
    },
    {
      id: 'page-opinion',
      label: 'Add opinion page',
      category: 'Layout',
      desc: 'Insert editorial / op-ed layout.',
      run: function (ctx) {
        ctx.addPage('opinion');
      },
    },
    {
      id: 'page-breaking',
      label: 'Add breaking news page',
      category: 'Layout',
      desc: 'Insert a dark live-update breaking story layout.',
      run: function (ctx) {
        ctx.addPage('breaking');
      },
    },
    {
      id: 'export-epub',
      label: 'Export EPUB',
      category: 'Export',
      desc: 'Download a true .epub digital edition (server) or HTML fallback.',
      run: function (ctx) {
        if (global.MegstudioEpub) {
          MegstudioEpub.downloadEpub(ctx.doc, ctx.fileName);
        } else if (global.MegstudioExport && MegstudioExport.downloadEpub) {
          MegstudioExport.downloadEpub(ctx.doc, ctx.fileName);
        } else {
          ctx.toast('Export module not loaded.');
        }
      },
    },
    {
      id: 'import-story',
      label: 'Import story paste',
      category: 'Text',
      desc: 'Paste raw copy — auto-split into headline, deck, byline, body.',
      run: async function (ctx) {
        const raw = await ctx.prompt('Paste your story (first line = headline)');
        if (!raw) return;
        const parts = global.MegstudioData.parseStoryPaste(raw);
        const page = ctx.page();
        if (!page) return;
        let y = 120;
        parts.forEach(function (p) {
          const nb = global.MegstudioData.createBlock(p.type, Object.assign({
            x: 56, y: y, width: page.width - 112,
            height: p.type === 'headline' ? 90 : p.type === 'body' ? 300 : 48,
            zIndex: global.MegstudioData.nextZIndex(page),
          }, p));
          page.blocks.push(nb);
          y += nb.height + 12;
        });
        ctx.commit();
        ctx.toast('Story imported as ' + parts.length + ' blocks.');
      },
    },
    {
      id: 'proof-mode',
      label: 'Proofing mode',
      category: 'Production',
      desc: 'Read-only layout with proof notes (double-click page to add).',
      run: function (ctx) {
        if (typeof ctx.toggleProof === 'function') ctx.toggleProof();
        else ctx.toast('Open proofing from toolbar.');
      },
    },
    {
      id: 'flow-thread',
      label: 'Flow text thread',
      category: 'Typography',
      desc: 'Reflow overflow from selected body block into linked frames.',
      run: function (ctx) {
        const b = ctx.selectedBlock();
        if (!b || b.type !== 'body') { ctx.toast('Select a body text block.'); return; }
        if (global.MegstudioThread && MegstudioThread.flowFromBlock(ctx.doc, b.id)) {
          ctx.commit();
          ctx.toast('Text threaded across frames.');
        } else {
          ctx.toast('No overflow to flow.');
        }
      },
    },
  ];

  const ALL_TOOLS = TOOLS.concat(
    global.MegstudioTypography ? MegstudioTypography.typographyTools() : [],
    global.MegstudioImages ? MegstudioImages.imageTools() : [],
    global.MegstudioLayers ? MegstudioLayers.layerTools() : [],
    global.MegstudioLayout ? MegstudioLayout.layoutTools() : [],
    global.MegstudioMagazine ? MegstudioMagazine.magazineTools() : [],
    global.MegstudioPrint ? MegstudioPrint.printTools() : [],
    global.MegstudioPrintshop ? MegstudioPrintshop.printshopTools() : [],
    global.MegstudioProof ? MegstudioProof.proofTools() : [],
    global.MegstudioColor ? MegstudioColor.colorTools() : [],
    global.MegstudioPreflight ? MegstudioPreflight.preflightTools() : [],
    global.MegstudioPackage ? MegstudioPackage.packageTools() : [],
    global.MegstudioRip ? MegstudioRip.ripTools() : [],
    global.MegstudioPdfx ? MegstudioPdfx.pdfxTools() : [],
    global.MegstudioDataviz ? MegstudioDataviz.datavizTools() : [],
    global.MegstudioEditorial ? MegstudioEditorial.editorialTools() : [],
    global.MegstudioNewsroom ? MegstudioNewsroom.newsroomTools() : [],
    global.MegstudioWorkflow ? MegstudioWorkflow.workflowTools() : [],
    global.MegstudioPublish ? MegstudioPublish.publishTools() : [],
    global.MegstudioDistribute ? MegstudioDistribute.distributeTools() : [],
    global.MegstudioBrand ? MegstudioBrand.brandTools() : [],
    global.MegstudioNewspaper ? MegstudioNewspaper.newspaperTools() : [],
    global.MegstudioOps ? MegstudioOps.opsTools() : [],
    global.MegstudioProduction ? MegstudioProduction.productionTools() : [],
    global.MegstudioEcosystem ? MegstudioEcosystem.ecosystemTools() : [],
    global.MegstudioPlatform ? MegstudioPlatform.platformTools() : []
  );

  global.MegstudioTools = {
    TOOLS: ALL_TOOLS,
    CATEGORIES: TOOL_CATEGORIES,
    NEWS_FILLER: NEWS_FILLER,
  };
})(typeof window !== 'undefined' ? window : globalThis);
