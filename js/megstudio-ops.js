/* megstudio-ops.js — Phase 10: wire ingest, ad CRM, edition scheduling */
(function (global) {
  'use strict';

  const EDITION_SLOTS = [
    { id: 'morning', label: 'Morning edition' },
    { id: 'evening', label: 'Evening edition' },
    { id: 'weekend', label: 'Weekend edition' },
    { id: 'special', label: 'Special edition' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeOpsDoc(doc) {
    if (!doc) return doc;
    if (!doc.ops) doc.ops = {};
    if (!Array.isArray(doc.ops.adBookings)) doc.ops.adBookings = [];
    if (!doc.ops.edition) doc.ops.edition = { slot: '', scheduledAt: '', label: '' };
    if (!Array.isArray(doc.ops.wireLog)) doc.ops.wireLog = [];
    return doc;
  }

  function parseRssItems(xml) {
    const items = [];
    if (!xml || typeof xml !== 'string') return items;
    const re = /<item[^>]*>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = re.exec(xml))) {
      const block = m[1];
      const titleM = block.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
      const descM = block.match(/<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i);
      const title = titleM ? titleM[1].replace(/<[^>]+>/g, '').trim() : '';
      const desc = descM ? descM[1].replace(/<[^>]+>/g, '').trim() : '';
      if (title) items.push({ title: title, body: desc || title });
    }
    if (!items.length) {
      xml.split(/\n+/).forEach(function (line) {
        const t = line.trim();
        if (t.length > 12) items.push({ title: t.slice(0, 80), body: t });
      });
    }
    return items.slice(0, 12);
  }

  function ingestWireItems(page, items, opts) {
    opts = opts || {};
    if (!page || !items || !items.length || !global.MegstudioData) return 0;
    let y = opts.startY != null ? opts.startY : 48;
    const m = page.margin || 56;
    const w = (page.width || 816) - m * 2;
    let placed = 0;
    items.forEach(function (item) {
      const nb = MegstudioData.createBlock('kicker', {
        x: m,
        y: y,
        width: w,
        height: 22,
        text: item.title.indexOf('WIRE') === 0 ? item.title : 'WIRE — ' + item.title,
        fontSize: 10,
        letterSpacing: 0.5,
        color: '#000000',
        wireLine: true,
        zIndex: MegstudioData.nextZIndex(page),
      });
      page.blocks.push(nb);
      y += 30;
      placed++;
    });
    return placed;
  }

  function collectAdSlots(page) {
    return (page.blocks || []).filter(function (b) { return b.adSlot; });
  }

  function syncAdBookings(doc) {
    normalizeOpsDoc(doc);
    const slots = [];
    (doc.pages || []).forEach(function (page, pi) {
      collectAdSlots(page).forEach(function (b, si) {
        slots.push({ pageIndex: pi, blockId: b.id, label: b.adLabel || ('Slot ' + (si + 1)) });
      });
    });
    const bookings = doc.ops.adBookings.slice();
    slots.forEach(function (slot) {
      let booking = bookings.find(function (bk) { return bk.blockId === slot.blockId; });
      if (!booking) {
        booking = {
          blockId: slot.blockId,
          pageIndex: slot.pageIndex,
          advertiser: '',
          status: 'open',
          amount: 0,
        };
        bookings.push(booking);
      }
    });
    doc.ops.adBookings = bookings.filter(function (bk) {
      return slots.some(function (s) { return s.blockId === bk.blockId; });
    });
    return doc.ops.adBookings;
  }

  function applyAdBookings(doc) {
    normalizeOpsDoc(doc);
    syncAdBookings(doc);
    let applied = 0;
    doc.ops.adBookings.forEach(function (bk) {
      if (bk.status !== 'booked' || !bk.advertiser) return;
      const page = (doc.pages || [])[bk.pageIndex];
      if (!page) return;
      const block = (page.blocks || []).find(function (b) { return b.id === bk.blockId; });
      if (!block) return;
      block.text = bk.advertiser;
      block.fill = bk.fill || '#EEF2FF';
      block.adLabel = bk.advertiser;
      applied++;
    });
    return applied;
  }

  function setEditionSlot(doc, slotId) {
    normalizeOpsDoc(doc);
    const slot = EDITION_SLOTS.find(function (s) { return s.id === slotId; }) || EDITION_SLOTS[0];
    doc.ops.edition.slot = slot.id;
    doc.ops.edition.label = slot.label;
    doc.ops.edition.scheduledAt = new Date().toISOString();
    if (!doc.issue) doc.issue = {};
    doc.issue.edition = slot.label;
    return slot;
  }

  function opsTools() {
    return [
      {
        id: 'ops-wire-rss',
        label: 'Import wire RSS',
        category: 'Operations',
        desc: 'Paste RSS/XML wire feed — headlines placed as wire briefs.',
        run: async function (ctx) {
          const raw = await ctx.prompt('Paste RSS/XML feed or wire lines');
          if (!raw) return;
          const items = parseRssItems(raw);
          if (!items.length) { ctx.toast('No wire items found.'); return; }
          const page = ctx.page();
          if (!page) return;
          const n = ingestWireItems(page, items);
          normalizeOpsDoc(ctx.doc);
          ctx.doc.ops.wireLog.unshift({ at: new Date().toISOString(), count: n });
          ctx.doc.ops.wireLog = ctx.doc.ops.wireLog.slice(0, 20);
          ctx.commit();
          ctx.toast(n + ' wire item(s) placed');
        },
      },
      {
        id: 'ops-ad-sync',
        label: 'Sync ad bookings',
        category: 'Operations',
        desc: 'Register ad slots on the page into the booking CRM list.',
        run: async function (ctx) {
          const list = syncAdBookings(ctx.doc);
          ctx.commit();
          ctx.toast(list.length + ' ad slot(s) in CRM');
        },
      },
      {
        id: 'ops-ad-book',
        label: 'Book ad slot',
        category: 'Operations',
        desc: 'Mark an ad slot as booked with advertiser name.',
        run: async function (ctx) {
          syncAdBookings(ctx.doc);
          const sel = ctx.selectedBlock && ctx.selectedBlock();
          if (!sel || !sel.adSlot) { ctx.toast('Select an ad slot frame first.'); return; }
          const name = await ctx.prompt('Advertiser name', '');
          if (name == null) return;
          let booking = ctx.doc.ops.adBookings.find(function (bk) { return bk.blockId === sel.id; });
          if (!booking) {
            booking = { blockId: sel.id, pageIndex: 0, advertiser: '', status: 'open', amount: 0 };
            ctx.doc.ops.adBookings.push(booking);
          }
          booking.advertiser = name.trim();
          booking.status = booking.advertiser ? 'booked' : 'open';
          applyAdBookings(ctx.doc);
          ctx.commit();
          ctx.toast(booking.advertiser ? 'Booked: ' + booking.advertiser : 'Booking cleared');
        },
      },
      {
        id: 'ops-ad-apply',
        label: 'Apply booked ads',
        category: 'Operations',
        desc: 'Push booked advertiser names into ad slot frames.',
        run: async function (ctx) {
          const n = applyAdBookings(ctx.doc);
          ctx.commit();
          ctx.toast(n ? n + ' ad(s) applied' : 'No booked ads to apply');
        },
      },
      {
        id: 'ops-edition',
        label: 'Edition schedule',
        category: 'Operations',
        desc: 'Set morning / evening / weekend / special edition metadata.',
        run: async function (ctx) {
          normalizeOpsDoc(ctx.doc);
          const order = EDITION_SLOTS.map(function (s) { return s.id; });
          const i = order.indexOf(ctx.doc.ops.edition.slot);
          const slot = setEditionSlot(ctx.doc, order[(i + 1) % order.length]);
          ctx.commit();
          ctx.toast('Edition: ' + slot.label);
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizeOpsDoc(doc);
      return doc;
    };
  }

  global.MegstudioOps = {
    EDITION_SLOTS: EDITION_SLOTS,
    normalizeOpsDoc: normalizeOpsDoc,
    parseRssItems: parseRssItems,
    ingestWireItems: ingestWireItems,
    syncAdBookings: syncAdBookings,
    applyAdBookings: applyAdBookings,
    setEditionSlot: setEditionSlot,
    opsTools: opsTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
