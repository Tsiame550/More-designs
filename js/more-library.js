/**
 * more-library.js — Picker for More Library.
 *
 * Any tool can call MoreLibrary.open({ onPick }).
 * Item.src is a same-origin /media/file URL. toFile() and toDataUrl()
 * pull the bytes so a placed asset can live in the document or an upload.
 */
(/** Initialize the more library module in its private scope. */ function (global) {
  'use strict';

  var STYLE_ID = 'more-library-style';
  var root = null;

  /** Ensure style. */
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.ml-back{position:fixed;inset:0;z-index:200000;background:rgba(20,18,16,.48);display:flex;align-items:center;justify-content:center;padding:16px}',
      '.ml-panel{width:min(980px,100%);height:min(680px,100%);background:#f7f4ee;color:#1c1917;border-radius:14px;display:flex;flex-direction:column;box-shadow:0 24px 80px rgba(0,0,0,.28);overflow:hidden;font:14px/1.4 Georgia, "Iowan Old Style", serif}',
      '.ml-head{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid #e7e5e4}',
      '.ml-head h2{margin:0;font-size:18px;font-weight:600;letter-spacing:-.02em}',
      '.ml-head p{margin:2px 0 0;font:12px/1.3 ui-sans-serif,system-ui,sans-serif;color:#78716c}',
      '.ml-x{margin-left:auto;border:0;background:transparent;font-size:20px;cursor:pointer;color:#44403c}',
      '.ml-body{display:flex;min-height:0;flex:1}',
      '.ml-nav{width:190px;overflow:auto;border-right:1px solid #e7e5e4;padding:8px;background:#faf7f2}',
      '.ml-nav button{display:block;width:100%;text-align:left;border:0;background:transparent;padding:7px 8px;border-radius:8px;cursor:pointer;font:13px/1.2 ui-sans-serif,system-ui,sans-serif;color:#44403c}',
      '.ml-nav button.is-on{background:#1c1917;color:#fafaf9}',
      '.ml-main{flex:1;display:flex;flex-direction:column;min-width:0}',
      '.ml-tools{display:flex;gap:8px;padding:10px 12px}',
      '.ml-tools input{flex:1;height:34px;border:1px solid #d6d3d1;border-radius:8px;padding:0 10px;font:13px ui-sans-serif,system-ui,sans-serif;background:#fff}',
      '.ml-tools button,.ml-foot button{height:34px;border-radius:8px;border:1px solid #d6d3d1;background:#fff;padding:0 12px;cursor:pointer;font:13px ui-sans-serif,system-ui,sans-serif}',
      '.ml-grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;padding:0 12px 12px;align-content:start}',
      '.ml-card{border:1px solid #e7e5e4;background:#fff;border-radius:10px;padding:6px;cursor:pointer;text-align:left}',
      '.ml-card.is-on{outline:2px solid #1c1917}',
      '.ml-thumb{position:relative;display:block}',
      '.ml-card img{width:100%;height:84px;object-fit:contain;background:#f5f5f4;border-radius:6px;display:block}',
      '.ml-dur{position:absolute;right:4px;bottom:4px;background:rgba(28,25,23,.78);color:#fafaf9;font:10px/1.2 ui-sans-serif,system-ui,sans-serif;padding:2px 4px;border-radius:4px}',
      '.ml-player{display:none;height:64px;width:114px;background:#111;border-radius:6px;object-fit:contain}',
      '.ml-player.is-on{display:block}',
      '.ml-card span{display:block;margin-top:4px;font:11px/1.2 ui-sans-serif,system-ui,sans-serif;color:#44403c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ml-foot{display:flex;align-items:center;gap:10px;padding:10px 12px;border-top:1px solid #e7e5e4;font:12px ui-sans-serif,system-ui,sans-serif;color:#57534e}',
      '.ml-foot button{margin-left:auto;background:#1c1917;color:#fafaf9;border-color:#1c1917}',
      '@media(max-width:700px){.ml-back{padding:8px}.ml-body{flex-direction:column}.ml-nav{display:flex;width:100%;flex-shrink:0;border-right:0;border-bottom:1px solid #e7e5e4}.ml-nav button{width:auto;white-space:nowrap;min-height:40px}.ml-main{min-height:0}.ml-tools input{min-width:0;font-size:16px}.ml-foot{flex-wrap:wrap}.ml-foot span{overflow-wrap:anywhere;min-width:0}}',
      '.ml-status{padding:24px;color:#78716c;font:13px ui-sans-serif,system-ui,sans-serif}',
    ].join('');
    document.head.appendChild(style);
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Read json. Returns data. Performs a network request and writes the HTTP response. */
  async function getJson(path) {
    var res = await fetch(path);
    var data = await res.json().catch(/** Handle a rejected get json operation. */ function () { return {}; });
    if (!res.ok) throw new Error(data.error || 'Library request failed');
    return data;
  }

  /** Compute categories. */
  async function categories() {
    var data = await getJson('/media/categories');
    return data.categories || [];
  }

  /** Compute list. Returns the result of getJson. */
  async function list(opts) {
    opts = opts || {};
    var q = new URLSearchParams();
    q.set('category', opts.category || 'photos');
    if (opts.q) q.set('q', opts.q);
    if (opts.page) q.set('page', String(opts.page));
    if (opts.limit) q.set('limit', String(opts.limit));
    if (opts.shuffle) q.set('shuffle', '1');
    return getJson('/media/items?' + q.toString());
  }

  /** Fetch blob. Returns the result of res.blob. Performs a network request. */
  async function fetchBlob(item) {
    var res = await fetch(item.src);
    if (!res.ok) throw new Error('Library file failed to load');
    return res.blob();
  }

  /** Compute ext for. */
  function extFor(type) {
    if (type.indexOf('svg') >= 0) return 'svg';
    if (type.indexOf('png') >= 0) return 'png';
    if (type.indexOf('webp') >= 0) return 'webp';
    if (type.indexOf('gif') >= 0) return 'gif';
    if (type.indexOf('mp4') >= 0 || type.indexOf('video') >= 0) return 'mp4';
    return 'jpg';
  }

  /** Convert to file. Returns a new File value. */
  async function toFile(item) {
    var blob = await fetchBlob(item);
    var type = blob.type || 'image/jpeg';
    var safe = String(item.name || item.id || 'library').replace(/[^\w.-]+/g, '-').slice(0, 48);
    return new File([blob], safe + '.' + extFor(type), { type: type });
  }

  /** Convert to data url. Returns a new Promise value. */
  async function toDataUrl(item, maxBytes) {
    var blob = await fetchBlob(item);
    if (maxBytes && blob.size > maxBytes) return null;
    return await new Promise(/** Connect completion and rejection for the to data url promise. */ function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ function () { resolve(reader.result); };
      reader.onerror = /** Compute reader.onerror. */ function () { reject(new Error('Could not read library file')); };
      reader.readAsDataURL(blob);
    });
  }

  /** Close the supplied value. */
  function close() {
    if (root) {
      var player = root.querySelector('[data-ml="player"]');
      if (player) {
        player.pause();
        player.removeAttribute('src');
      }
      root.remove();
      root = null;
    }
    document.removeEventListener('keydown', onKey);
  }

  /** Handle key. */
  function onKey(e) {
    if (e.key === 'Escape') close();
  }

  /** Open opts. */
  function open(opts) {
    opts = opts || {};
    close();
    ensureStyle();
    root = document.createElement('div');
    root.className = 'ml-back';
    root.innerHTML =
      '<div class="ml-panel" role="dialog" aria-modal="true" aria-labelledby="ml-title">' +
        '<div class="ml-head"><div><h2 id="ml-title">More Library</h2><p>Photos, videos, company logos, and shared art for every tool.</p></div>' +
        '<button type="button" class="ml-x" data-ml="close" aria-label="Close">×</button></div>' +
        '<div class="ml-body"><nav class="ml-nav" data-ml="nav"></nav>' +
        '<div class="ml-main"><div class="ml-tools"><input data-ml="q" type="search" placeholder="Search photos, like girl, car, running" aria-label="Search library"/>' +
        '<button type="button" data-ml="shuffle">Shuffle</button></div>' +
        '<div class="ml-grid" data-ml="grid"><div class="ml-status">Loading…</div></div></div></div>' +
        '<div class="ml-foot"><video class="ml-player" data-ml="player" controls muted playsinline></video><span data-ml="credit"></span><button type="button" data-ml="use" disabled' + (opts.browseOnly ? ' hidden' : '') + '>Insert</button></div>' +
      '</div>';
    document.body.appendChild(root);
    document.addEventListener('keydown', onKey);

    var state = { category: opts.category || 'photos', q: '', page: 1, selected: null, shuffle: false };
    var nav = root.querySelector('[data-ml="nav"]');
    var grid = root.querySelector('[data-ml="grid"]');
    var credit = root.querySelector('[data-ml="credit"]');
    var player = root.querySelector('[data-ml="player"]');
    var useBtn = root.querySelector('[data-ml="use"]');
    var search = root.querySelector('[data-ml="q"]');

    /** Compute search hint. */
    function searchHint(cat) {
      if (cat === 'photos') return 'Search photos, like girl, car, running';
      if (cat === 'videos') return 'Search videos, like ocean, city, people';
      return 'Search this shelf';
    }

    /** Compute clock. */
    function clock(sec) {
      sec = Math.max(0, Math.round(Number(sec) || 0));
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    /** Compute card html. */
    function cardHtml(item) {
      var thumb = item.kind === 'video'
        ? '<span class="ml-thumb"><img src="' + esc(item.poster || item.src) + '" alt="' + esc(item.name) + '" loading="lazy"/><b class="ml-dur">' + esc(clock(item.duration)) + '</b></span>'
        : '<img src="' + esc(item.src) + '" alt="' + esc(item.name) + '" loading="lazy"/>';
      return '<button type="button" class="ml-card" data-id="' + esc(item.id) + '">' + thumb + '<span>' + esc(item.name) + '</span></button>';
    }

    /** Show clip. */
    function showClip(item) {
      if (!player) return;
      if (item && item.kind === 'video' && item.src) {
        player.classList.add('is-on');
        player.poster = item.poster || '';
        if (player.getAttribute('src') !== item.src) {
          player.src = item.src;
          player.play().catch(/** Ignore this rejected optional operation. */ function () {});
        }
      } else {
        player.classList.remove('is-on');
        player.pause();
        player.removeAttribute('src');
      }
    }

    root.addEventListener('click', /** Handle click for root; run e.target.closest and close. */ function (e) {
      if (e.target === root || e.target.closest('[data-ml="close"]')) close();
    });

    /** Paint nav. */
    function paintNav(cats) {
      nav.innerHTML = cats.map(/** Complete cats.map; run esc. */ function (c) {
        return '<button type="button" data-cat="' + esc(c.id) + '"' + (c.id === state.category ? ' class="is-on"' : '') + '>' + esc(c.label) + '</button>';
      }).join('');
      nav.querySelectorAll('button').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
        btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and searchHint. */ function () {
          state.category = btn.getAttribute('data-cat');
          state.page = 1;
          state.selected = null;
          state.shuffle = false;
          search.placeholder = searchHint(state.category);
          paintNav(cats);
          loadGrid();
        });
      });
    }

    /** Choose item. */
    async function choose(item) {
      if (!opts.onPick) { close(); return; }
      credit.textContent = 'Adding…';
      try {
        await opts.onPick(item);
        close();
      } catch (err) {
        credit.textContent = (err && err.message) || 'Could not add this item';
      }
    }

    /** Bind card. */
    function bindCard(card, item) {
      if (!item) return;
      card.addEventListener('click', /** Handle click for card; run grid.querySelectorAll and showClip. */ function () {
        state.selected = item;
        grid.querySelectorAll('.ml-card').forEach(/** Apply el.classList.toggle to this entry. */ function (el) { el.classList.toggle('is-on', el === card); });
        credit.textContent = item.credit || '';
        useBtn.disabled = false;
        showClip(item);
      });
      if (opts.browseOnly) return;
      card.addEventListener('dblclick', function () { choose(item); });
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', /** Handle dragstart for card; run e.dataTransfer.setData. */ function (e) {
        e.dataTransfer.setData('application/more-library', JSON.stringify({
          type: item.kind === 'video' ? 'video' : 'image',
          src: item.src,
          poster: item.poster || '',
          name: item.name,
          width: item.width || 0,
          height: item.height || 0,
          category: item.category || state.category,
        }));
        e.dataTransfer.effectAllowed = 'copy';
        if (root) root.style.pointerEvents = 'none';
      });
      card.addEventListener('dragend', /** Handle dragend for card; update root.style.pointerEvents. */ function () {
        if (root) root.style.pointerEvents = '';
      });
    }

    /** Paint grid. */
    function paintGrid(data) {
      var items = (data && data.items) || [];
      if (!items.length) {
        grid.innerHTML = '<div class="ml-status">Nothing on this shelf matches.</div>';
        return;
      }
      grid.innerHTML = items.map(cardHtml).join('') + (data.hasMore ? '<button type="button" class="ml-card" data-ml="more"><span>More</span></button>' : '');
      grid.querySelectorAll('.ml-card[data-id]').forEach(/** Apply items.find and bindCard to this entry. */ function (card) {
        var item = items.find(/** Match row.id to card.get attribute. */ function (row) { return row.id === card.getAttribute('data-id'); });
        bindCard(card, item);
      });
      var more = grid.querySelector('[data-ml="more"]');
      if (more) more.addEventListener('click', /** Handle click for more; run loadGrid. */ function () {
        state.page += 1;
        state.shuffle = false;
        loadGrid(true);
      });
    }

    /** Load grid. */
    async function loadGrid(append) {
      if (!append) {
        grid.innerHTML = '<div class="ml-status">Loading…</div>';
        useBtn.disabled = true;
        credit.textContent = '';
        showClip(null);
      }
      try {
        var data = await list({
          category: state.category,
          q: state.q,
          page: state.page,
          shuffle: state.shuffle,
        });
        if (data && data.page) state.page = data.page;
        if (append && state.page > 1) {
          var prev = grid.querySelector('[data-ml="more"]');
          if (prev) prev.remove();
          var hold = document.createElement('div');
          hold.innerHTML = (data.items || []).map(cardHtml).join('') + (data.hasMore ? '<button type="button" class="ml-card" data-ml="more"><span>More</span></button>' : '');
          while (hold.firstChild) grid.appendChild(hold.firstChild);
          grid.querySelectorAll('.ml-card[data-id]').forEach(/** Update card.dataset.bound from grid.querySelectorAll. */ function (card) {
            if (card.dataset.bound) return;
            card.dataset.bound = '1';
            var item = (data.items || []).find(/** Match row.id to card.get attribute. */ function (row) { return row.id === card.getAttribute('data-id'); });
            if (!item) return;
            bindCard(card, item);
          });
          var moreBtn = grid.querySelector('[data-ml="more"]');
          if (moreBtn) moreBtn.addEventListener('click', /** Handle click for moreBtn; run loadGrid. */ function () {
            state.page += 1;
            state.shuffle = false;
            loadGrid(true);
          });
        } else {
          paintGrid(data);
        }
      } catch (err) {
        grid.innerHTML = '<div class="ml-status">' + esc((err && err.message) || 'Could not load the library') + '</div>';
      }
    }

    useBtn.addEventListener('click', /** Handle click for useBtn; run choose. */ function () {
      if (state.selected) choose(state.selected);
    });
    root.querySelector('[data-ml="shuffle"]').addEventListener('click', /** Handle click for root.querySelector; run loadGrid. */ function () {
      state.shuffle = true;
      state.page = 1;
      state.q = '';
      search.value = '';
      loadGrid();
    });
    var timer = null;
    search.addEventListener('input', /** Handle input for search; run clearTimeout and setTimeout. */ function () {
      clearTimeout(timer);
      timer = setTimeout(/** Defer loadGrid until this scheduled callback. */ function () {
        state.q = search.value.trim();
        state.page = 1;
        state.shuffle = false;
        loadGrid();
      }, 200);
    });

    categories().then(/** Continue the open workflow after completion. */ function (cats) {
      if (!cats.length) throw new Error('No shelves');
      if (!cats.some(/** Match c.id to state.category. */ function (c) { return c.id === state.category; })) state.category = cats[0].id;
      search.placeholder = searchHint(state.category);
      paintNav(cats);
      loadGrid();
      if (!global.matchMedia('(pointer: coarse)').matches) search.focus();
    }).catch(function (err) {
      grid.innerHTML = '<div class="ml-status">' + esc((err && err.message) || 'Could not load the library') + '</div>';
    });
  }

  global.MoreLibrary = {
    categories: categories,
    list: list,
    toFile: toFile,
    toDataUrl: toDataUrl,
    open: open,
    close: close,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
