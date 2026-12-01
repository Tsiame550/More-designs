/**
 * template-images.js — Swap photos in templates (passthrough HTML + layers after convert).
 */
'use strict';

const TemplateImages = (/** Initialize the template images module in its private scope. */ function () {

  /** Check whether passthrough. */
  function isPassthrough() {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml) {
      return SiteTruth.hasLiveHtml();
    }
    return typeof State !== 'undefined' && !!State.get('rawPageHtml');
  }

  /** Check whether template html. Returns the result of isPassthrough. */
  function hasTemplateHtml() {
    return isPassthrough();
  }

  /** Compute list slots. Returns slots. */
  function listSlots(html) {
    if (!html) return [];
    const slots = [];
    const re = /<img([^>]*data-more-image=["']([^"']+)["'][^>]*)>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const attrs = m[1];
      const slot = m[2];
      const srcM = attrs.match(/\bsrc=["']([^"']+)["']/i);
      const altM = attrs.match(/\balt=["']([^"']*)["']/i);
      slots.push({
        slot,
        src: srcM ? srcM[1] : '',
        alt: altM ? altM[1] : slot,
        source: 'html',
      });
    }
    return slots;
  }

  /** Walk elements. */
  function _walkElements(nodes, visit) {
    (nodes || []).forEach(/** Apply visit and _walkElements to this entry. */ function (el) {
      if (!el) return;
      visit(el);
      if (el.children && el.children.length) _walkElements(el.children, visit);
    });
  }

  /** Compute list slots from layers. Returns a derived array. */
  function listSlotsFromLayers() {
    if (typeof State === 'undefined' || !State.peekElements) return [];
    const els = State.peekElements();
    const order = State.getLayerOrder ? State.getLayerOrder() : Object.keys(els);
    const bySlot = {};
    const roots = order.map(/** Select els.id. */ function (id) { return els[id]; }).filter(Boolean);
    _walkElements(roots, /** Complete _walkElements. */ function (el) {
      const slot = el.templateImageSlot || el.imageSlot;
      if (!slot || el.type !== 'image') return;
      if (!bySlot[slot]) {
        bySlot[slot] = {
          slot: slot,
          src: el.src || '',
          alt: el.label || slot,
          source: 'layer',
        };
      }
    });
    return Object.keys(bySlot).map(/** Select by slot.k. */ function (k) { return bySlot[k]; });
  }

  /** Prefer live HTML slots; fall back / merge layer slots after convert. */
  function listAllSlots() {
    const fromHtml = hasTemplateHtml() ? listSlots(State.get('rawPageHtml')) : [];
    const fromLayers = listSlotsFromLayers();
    if (!fromHtml.length) return fromLayers;
    if (!fromLayers.length) return fromHtml;
    const map = {};
    fromHtml.forEach(/** Update map from fromHtml. */ function (s) { map[s.slot] = s; });
    fromLayers.forEach(/** Update map, map.src from fromLayers. */ function (s) {
      if (!map[s.slot]) map[s.slot] = s;
      else if (!map[s.slot].src && s.src) map[s.slot].src = s.src;
    });
    return Object.keys(map).map(/** Select map.k. */ function (k) { return map[k]; });
  }

  /** Compute patch html slot. Returns next. */
  function _patchHtmlSlot(html, slot, newSrc) {
    if (!html || !slot || !newSrc) return html;
    const escSlot = String(slot).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const safeSrc = newSrc.replace(/"/g, '&quot;');
    const re = new RegExp(
      '(<img[^>]*data-more-image=["\']' + escSlot + '["\'][^>]*\\bsrc=["\'])([^"\']*)(["\'])',
      'i'
    );
    let next = html.replace(re, '$1' + safeSrc + '$3');
    if (next === html) {
      const re2 = new RegExp(
        '(<img[^>]*\\bsrc=["\'])([^"\']*)(["\'][^>]*data-more-image=["\']' + escSlot + '["\'])',
        'i'
      );
      next = html.replace(re2, '$1' + safeSrc + '$3');
    }
    return next;
  }

  /** Update layer slots. Returns n. */
  function _updateLayerSlots(slot, newSrc) {
    if (typeof State === 'undefined' || !State.peekElements) return 0;
    const els = State.peekElements();
    const order = State.getLayerOrder ? State.getLayerOrder() : Object.keys(els);
    let n = 0;

    /** Walk list. */
    function walk(list) {
      (list || []).forEach(/** Update el.src from the current entry. */ function (el) {
        if (!el) return;
        const s = el.templateImageSlot || el.imageSlot;
        if (el.type === 'image' && s === slot) {
          el.src = newSrc;
          n += 1;
        }
        if (el.children && el.children.length) walk(el.children);
      });
    }

    walk(order.map(/** Select els.id. */ function (id) { return els[id]; }));

    if (n && typeof State.notifyElements === 'function') State.notifyElements();
    else if (n && typeof State.set === 'function') {
      // force elements notify
      State.set('elements', els);
    }
    return n;
  }

  /** Replace slot. */
  function replaceSlot(slot, newSrc) {
    if (!slot || !newSrc || typeof State === 'undefined') return false;

    let changed = false;
    const html = State.get('rawPageHtml');
    if (html) {
      const next = _patchHtmlSlot(html, slot, newSrc);
      if (next !== html) {
        State.set('rawPageHtml', next);
        const pg = State.getActivePage && State.getActivePage();
        if (pg) {
          pg.rawPageHtml = next;
          // Keep dirty flag as-is (passthrough stays clean; convert keeps dirty)
          if (pg.slug && typeof TemplateNav !== 'undefined' && TemplateNav.syncBundlePageHtml) {
            TemplateNav.syncBundlePageHtml(pg.slug, next);
          }
        }
        changed = true;
      }
    }

    const layerN = _updateLayerSlots(slot, newSrc);
    if (layerN) changed = true;

    if (!changed) return false;

    if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) CanvasPreview.syncNow();
    renderPanel();
    return true;
  }

  /** Append photo. */
  function appendPhoto(src, alt) {
    if (!src || typeof State === 'undefined') return false;
    const html = State.get('rawPageHtml');
    if (!html) {
      if (typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Add photos in HTML mode, or replace an existing photo slot', true);
      }
      return false;
    }
    const slot = 'photo-' + Date.now().toString(36);
    const block = [
      '<section class="wrap a-rise" style="padding:48px 0">',
      '<img data-more-image="' + slot + '" src="' + src.replace(/"/g, '&quot;') + '"',
      ' alt="' + String(alt || 'Photo').replace(/"/g, '&quot;') + '"',
      ' class="photo-wide" style="width:100%;max-height:480px;object-fit:cover;border-radius:16px"/>',
      '</section>',
    ].join(' ');
    const next = /<\/body>/i.test(html)
      ? html.replace(/<\/body>/i, block + '\n</body>')
      : html + block;
    State.set('rawPageHtml', next);
    State.set('rawPageHtmlDirty', false);
    const pg = State.getActivePage && State.getActivePage();
    if (pg) {
      pg.rawPageHtml = next;
      pg.rawPageHtmlDirty = false;
      if (pg.slug && typeof TemplateNav !== 'undefined' && TemplateNav.syncBundlePageHtml) {
        TemplateNav.syncBundlePageHtml(pg.slug, next);
      }
    }
    if (typeof Canvas !== 'undefined') {
      if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
      else if (Canvas.renderAll) Canvas.renderAll();
    }
    renderPanel();
    if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Photo added to page');
    return true;
  }

  /** Compute pick file. */
  function _pickFile(onLoad) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.cssText = 'position:absolute;left:-9999px;opacity:0';
    document.body.appendChild(input);
    input.addEventListener('change', /** Handle change for input; run document.body.removeChild and ImageOptimize.optimizeImageFile.then.catch. */ function () {
      const file = input.files && input.files[0];
      document.body.removeChild(input);
      if (!file) return;
      if (typeof ImageOptimize !== 'undefined' && ImageOptimize.optimizeImageFile) {
        ImageOptimize.optimizeImageFile(file).then(/** Continue the pick file workflow after completion. */ function (opt) {
          onLoad(opt.dataUrl, file.name);
        }).catch(/** Handle a rejected pick file operation; run FileReader and reader.readAsDataURL. */ function () {
          const reader = new FileReader();
          reader.onload = /** Compute reader.onload. */ function (e) { onLoad(e.target.result, file.name); };
          reader.readAsDataURL(file);
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ function (e) { onLoad(e.target.result, file.name); };
      reader.readAsDataURL(file);
    });
    input.click();
  }

  /** Replace slot from file. */
  function replaceSlotFromFile(slot) {
    _pickFile(/** Complete _pickFile; run replaceSlot and UI.showToast. */ function (src) {
      if (replaceSlot(slot, src) && typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Photo updated');
      }
    });
  }

  /** Replace slot from asset. */
  function replaceSlotFromAsset(slot) {
    if (typeof Assets === 'undefined' || !Assets.getAssets) {
      replaceSlotFromFile(slot);
      return;
    }
    const images = Assets.getAssets();
    if (!images.length) {
      replaceSlotFromFile(slot);
      return;
    }
    if (replaceSlot(slot, images[0].src) && typeof UI !== 'undefined' && UI.showToast) {
      UI.showToast('Photo updated — upload more in Assets to choose different images');
    }
  }

  /** Add photo from file. */
  function addPhotoFromFile() {
    _pickFile(/** Complete _pickFile; run appendPhoto. */ function (src, name) {
      appendPhoto(src, name);
    });
  }

  /** Render panel. */
  function renderPanel() {
    const section = document.getElementById('template-photos-section');
    const list = document.getElementById('template-photos-list');
    if (!section || !list) return;

    const slots = listAllSlots();
    const show = hasTemplateHtml() || slots.length > 0;
    if (!show) {
      section.style.display = 'none';
      list.innerHTML = '';
      return;
    }

    section.style.display = '';
    const addBtn = document.getElementById('template-photo-add');
    if (addBtn) {
      // Adding new slots needs live HTML; after convert, replace only
      addBtn.style.display = isPassthrough() ? '' : 'none';
    }

    if (!slots.length) {
      list.innerHTML = '<p class="assets-hint" style="padding:8px 12px">No swappable photos on this page yet. Add one below.</p>';
      return;
    }

    const modeHint = '';
    // Live HTML pages always stay HTML; freeform pages have no rawPageHtml.

    list.innerHTML = modeHint + slots.map(/** Complete slots.map. */ function (s) {
      return '<div class="template-photo-row" data-slot="' + s.slot + '">' +
        '<img class="template-photo-thumb" src="' + s.src + '" alt=""/>' +
        '<div class="template-photo-meta"><strong>' + s.alt + '</strong><span>' + s.slot + '</span></div>' +
        '<button type="button" class="btn-secondary template-photo-replace" data-slot="' + s.slot + '">Replace</button>' +
        '</div>';
    }).join('');

    list.querySelectorAll('.template-photo-replace').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run replaceSlotFromFile. */ function () {
        replaceSlotFromFile(btn.dataset.slot);
      });
    });
  }

  /** Initialize the supplied value. */
  function init() {
    const addBtn = document.getElementById('template-photo-add');
    if (addBtn) {
      addBtn.addEventListener('click', addPhotoFromFile);
    }

    if (typeof State !== 'undefined' && State.on) {
      State.on('rawPageHtml', renderPanel);
      State.on('rawPageHtmlDirty', renderPanel);
      State.on('activePageId', renderPanel);
      State.on('elements', renderPanel);
    }

    renderPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 0);
  }

  return {
    isPassthrough,
    listSlots,
    listSlotsFromLayers,
    listAllSlots,
    replaceSlot,
    appendPhoto,
    replaceSlotFromFile,
    replaceSlotFromAsset,
    renderPanel,
  };
})();

window.TemplateImages = TemplateImages;
