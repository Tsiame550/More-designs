/* megstudio-editorial.js — AI headline/deck, captions, read badges, social crops */
(function (global) {
  'use strict';

  const BODY_TYPES = ['body', 'sidebar', 'pullquote'];

  function apiBase() {
    const h = global.location && global.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    const m = global.document && global.document.querySelector('meta[name="more-api"]');
    return m ? m.content : 'http://localhost:3001';
  }

  function authHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const token = global.localStorage && global.localStorage.getItem('more_api_token');
    if (token) headers.Authorization = 'Bearer ' + token;
    return headers;
  }

  async function aiComplete(system, userContent, maxTokens) {
    const res = await fetch(apiBase() + '/ai/messages', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        max_tokens: maxTokens || 1024,
        system: system,
        messages: [{ role: 'user', content: userContent }],
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(function () { return {}; });
      throw new Error(err.error || 'AI request failed');
    }
    const data = await res.json();
    return (data.text || '').trim();
  }

  function pageBodyBlocks(page) {
    return (page && page.blocks || []).filter(function (b) {
      return BODY_TYPES.indexOf(b.type) >= 0 && b.text && String(b.text).trim();
    });
  }

  function pageStats(page, doc) {
    if (global.MegstudioData && MegstudioData.pageStats) {
      return MegstudioData.pageStats(page, doc);
    }
    let words = 0;
    pageBodyBlocks(page).forEach(function (b) {
      words += String(b.text).trim().split(/\s+/).filter(Boolean).length;
    });
    return {
      words: words,
      readMin: Math.max(1, Math.ceil(words / 200)),
    };
  }

  function statsBadgeText(page, doc) {
    const s = pageStats(page, doc);
    if (!s.words) return '0 words';
    return s.words + ' words · ~' + s.readMin + ' min read';
  }

  function longestBodyText(page) {
    let best = '';
    pageBodyBlocks(page).forEach(function (b) {
      const t = String(b.text || '').trim();
      if (t.length > best.length) best = t;
    });
    return best;
  }

  function parseHeadlineDeck(text) {
    const lines = String(text || '').split(/\r?\n/).map(function (l) {
      return l.replace(/^[\-\*\d\.\)]+\s*/, '').trim();
    }).filter(Boolean);
    return { headline: lines[0] || '', deck: lines[1] || '' };
  }

  async function generateHeadlineDeck(bodyText) {
    const raw = await aiComplete(
      'You are an expert magazine editor. Return exactly two lines: line 1 is a compelling headline (max 12 words), line 2 is a deck/standfirst (max 28 words). No labels, quotes, or markdown.',
      'Article body:\n\n' + String(bodyText || '').slice(0, 5000)
    );
    return parseHeadlineDeck(raw);
  }

  async function generateCaption(imageBlock, credit) {
    const hints = [];
    if (imageBlock.src) hints.push('Image URL or filename: ' + imageBlock.src.split('/').pop());
    if (imageBlock.text) hints.push('Alt/placeholder: ' + imageBlock.text);
    if (credit) hints.push('Photo credit: ' + credit);
    const raw = await aiComplete(
      'You write concise magazine photo captions (max 22 words). Return only the caption sentence — no "Caption:" prefix.',
      hints.join('\n') || 'Editorial photograph for a magazine feature.'
    );
    return raw.replace(/^caption:\s*/i, '').trim();
  }

  function findBlockByType(page, type) {
    return (page.blocks || []).find(function (b) { return b.type === type; });
  }

  function placeHeadlineDeck(page, doc, result) {
    if (!global.MegstudioData) return;
    const m = page.margin || 56;
    let headline = findBlockByType(page, 'headline');
    let deck = findBlockByType(page, 'deck');
    if (!headline) {
      headline = MegstudioData.createBlock('headline', {
        x: m, y: m, width: page.width - m * 2, height: 88,
        zIndex: MegstudioData.nextZIndex(page),
      });
      page.blocks.push(headline);
    }
    if (!deck) {
      deck = MegstudioData.createBlock('deck', {
        x: m, y: headline.y + headline.height + 8, width: page.width - m * 2, height: 52,
        zIndex: MegstudioData.nextZIndex(page),
      });
      page.blocks.push(deck);
    }
    if (result.headline) headline.text = result.headline;
    if (result.deck) deck.text = result.deck;
    return { headline: headline, deck: deck };
  }

  function placeCaption(page, imageBlock, captionText, credit) {
    if (!global.MegstudioData) return null;
    const existing = (page.blocks || []).find(function (b) {
      return b.type === 'caption' && Math.abs(b.y - (imageBlock.y + imageBlock.height + 8)) < 48;
    });
    const cap = existing || MegstudioData.createBlock('caption', {
      x: imageBlock.x,
      y: imageBlock.y + imageBlock.height + 8,
      width: imageBlock.width,
      height: 36,
      zIndex: MegstudioData.nextZIndex(page),
    });
    cap.text = captionText;
    if (!existing) page.blocks.push(cap);
    if (credit) {
      let creditBlock = (page.blocks || []).find(function (b) {
        return b.type === 'credit' && Math.abs(b.y - (cap.y + cap.height + 4)) < 32;
      });
      if (!creditBlock) {
        creditBlock = MegstudioData.createBlock('credit', {
          x: imageBlock.x, y: cap.y + cap.height + 4, width: imageBlock.width, height: 22,
          zIndex: MegstudioData.nextZIndex(page),
        });
        page.blocks.push(creditBlock);
      }
      creditBlock.text = credit.indexOf('Photo') >= 0 ? credit : 'Photo: ' + credit;
    }
    return cap;
  }

  function placeReadBadge(page, doc) {
    if (!global.MegstudioData) return null;
    let badge = (page.blocks || []).find(function (b) { return b.articleStats; });
    const text = statsBadgeText(page, doc);
    if (!badge) {
      badge = MegstudioData.createBlock('credit', {
        x: page.margin || 56,
        y: 96,
        width: 220,
        height: 22,
        fontSize: 11,
        color: '#6B7280',
        articleStats: true,
        zIndex: MegstudioData.nextZIndex(page),
      });
      page.blocks.push(badge);
    }
    badge.articleStats = true;
    badge.text = text;
    return badge;
  }

  function syncArticleStatsBadges(doc) {
    if (!doc || !doc.pages) return;
    doc.pages.forEach(function (page) {
      (page.blocks || []).forEach(function (b) {
        if (b.articleStats) b.text = statsBadgeText(page, doc);
      });
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Could not load image')); };
      img.src = src;
    });
  }

  function cropImageToCanvas(img, aspectW, aspectH, outW, outH) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const targetAr = aspectW / aspectH;
    const imgAr = iw / ih;
    let sw;
    let sh;
    let sx;
    let sy;
    if (imgAr > targetAr) {
      sh = ih;
      sw = ih * targetAr;
      sx = (iw - sw) / 2;
      sy = 0;
    } else {
      sw = iw;
      sh = iw / targetAr;
      sx = 0;
      sy = (ih - sh) / 2;
    }
    const canvas = global.document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    return canvas;
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = global.document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    global.document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function exportSocialCrop(imageBlock, ratio, baseName) {
    if (!imageBlock || !imageBlock.src) throw new Error('Select an image with a source URL');
    const img = await loadImage(imageBlock.src);
    const isStory = ratio === '9:16';
    const canvas = cropImageToCanvas(img, isStory ? 9 : 1, isStory ? 16 : 1, isStory ? 1080 : 1200, isStory ? 1920 : 1200);
    const name = (baseName || 'social').replace(/[^\w\-]+/g, '-').toLowerCase() + (isStory ? '-9x16' : '-1x1') + '.jpg';
    downloadDataUrl(canvas.toDataURL('image/jpeg', 0.92), name);
  }

  function resolveArticleStatsText(b, page, doc) {
    if (!b || !b.articleStats || !page) return b ? b.text : '';
    return statsBadgeText(page, doc);
  }

  function editorialTools() {
    return [
      {
        id: 'editorial-headline-deck',
        label: 'AI headline & deck',
        category: 'Editorial',
        desc: 'Generate headline and standfirst from body copy on this page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const b = ctx.selectedBlock();
          const bodyText = (b && BODY_TYPES.indexOf(b.type) >= 0 && b.text)
            ? b.text
            : longestBodyText(page);
          if (!bodyText || !bodyText.trim()) {
            ctx.toast('Add body copy first.');
            return;
          }
          ctx.toast('Generating headline & deck…');
          generateHeadlineDeck(bodyText)
            .then(function (result) {
              const placed = placeHeadlineDeck(page, ctx.doc, result);
              ctx.selectBlock(placed.headline.id);
              ctx.commit();
              ctx.toast('Headline and deck placed.');
            })
            .catch(function (err) {
              ctx.toast(err.message || 'AI failed');
            });
        },
      },
      {
        id: 'editorial-caption',
        label: 'AI photo caption',
        category: 'Editorial',
        desc: 'Write a caption (and optional credit) for the selected image.',
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || b.type !== 'image') {
            ctx.toast('Select an image block.');
            return;
          }
          const credit = await ctx.prompt('Photo credit (optional)', 'Jane Doe');
          ctx.toast('Writing caption…');
          generateCaption(b, credit)
            .then(function (caption) {
              const cap = placeCaption(ctx.page(), b, caption, credit);
              if (cap) ctx.selectBlock(cap.id);
              ctx.commit();
              ctx.toast('Caption placed.');
            })
            .catch(function (err) {
              ctx.toast(err.message || 'AI failed');
            });
        },
      },
      {
        id: 'editorial-read-badge',
        label: 'Read-time badge',
        category: 'Editorial',
        desc: 'Place a word-count and reading-time badge on this page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const badge = placeReadBadge(page, ctx.doc);
          if (badge) ctx.selectBlock(badge.id);
          ctx.commit();
          ctx.toast(statsBadgeText(page, ctx.doc));
        },
      },
      {
        id: 'editorial-sync-stats',
        label: 'Refresh read badges',
        category: 'Editorial',
        desc: 'Update all read-time badges across the issue.',
        run: async function (ctx) {
          syncArticleStatsBadges(ctx.doc);
          ctx.commit();
          ctx.toast('Read badges updated.');
        },
      },
      {
        id: 'editorial-social-crop',
        label: 'Social crop export',
        category: 'Editorial',
        desc: 'Export 1:1 or 9:16 crop from the selected hero image.',
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || b.type !== 'image' || !b.src) {
            ctx.toast('Select an image with a source.');
            return;
          }
          const ratio = await ctx.prompt('Aspect ratio: 1:1 or 9:16', '1:1');
          if (!ratio) return;
          const pick = ratio.trim();
          if (pick !== '1:1' && pick !== '9:16') {
            ctx.toast('Use 1:1 or 9:16');
            return;
          }
          ctx.toast('Exporting social crop…');
          exportSocialCrop(b, pick, ctx.fileName || 'cover')
            .then(function () { ctx.toast('Social crop downloaded.'); })
            .catch(function (err) { ctx.toast(err.message || 'Export failed'); });
        },
      },
    ];
  }

  global.MegstudioEditorial = {
    aiComplete: aiComplete,
    pageStats: pageStats,
    statsBadgeText: statsBadgeText,
    parseHeadlineDeck: parseHeadlineDeck,
    generateHeadlineDeck: generateHeadlineDeck,
    generateCaption: generateCaption,
    placeReadBadge: placeReadBadge,
    syncArticleStatsBadges: syncArticleStatsBadges,
    exportSocialCrop: exportSocialCrop,
    resolveArticleStatsText: resolveArticleStatsText,
    editorialTools: editorialTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
