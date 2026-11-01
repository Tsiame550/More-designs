/**
 * assets.js — more Design Tool
 * Full asset management: images (upload/drop/library), color tokens,
 * document color extraction, palette libraries, and icon picker.
 */

const Assets = (function () {
  'use strict';

  // ── Storage key ──────────────────────────────────────────────────────────
  const STORAGE_KEY = 'more_assets_v1';

  // ── State ────────────────────────────────────────────────────────────────
  let _images   = [];   // [{ id, name, src, width, height, addedAt }]
  let _palettes = [];   // [{ id, name, colors: ['#hex', ...] }]
  let _currentTab = 'images';

  // ── Built-in Lucide-style icon set (svg path data) ────────────────────
  // We'll use Lucide icons already loaded by the page. Pull from the DOM.
  const BUILTIN_ICONS = [
    'home','user','settings','search','bell','mail','phone','calendar',
    'clock','heart','star','bookmark','tag','flag','map-pin','globe',
    'link','lock','unlock','eye','eye-off','edit','trash','plus','minus',
    'x','check','chevron-right','chevron-left','chevron-up','chevron-down',
    'arrow-right','arrow-left','arrow-up','arrow-down','refresh-cw',
    'download','upload','share','copy','clipboard','save','file','folder',
    'image','video','music','mic','camera','monitor','smartphone','tablet',
    'wifi','bluetooth','battery','sun','moon','cloud','zap','shield',
    'alert-circle','alert-triangle','info','help-circle','check-circle',
    'layers','layout','grid','list','columns','sidebar','menu','more-horizontal',
    'more-vertical','filter','sort-asc','sort-desc','bar-chart','pie-chart',
    'trending-up','activity','database','server','code','terminal',
    'git-branch','package','box','truck','shopping-cart','credit-card',
    'dollar-sign','percent','type','bold','italic','underline','align-left',
    'align-center','align-right','scissors','paperclip','send','message-circle',
    'thumbs-up','thumbs-down','award','gift','coffee','smile','frown',
  ];

  // ── Persist / load ───────────────────────────────────────────────────────
  function _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ images: _images, palettes: _palettes }));
    } catch (e) { /* quota */ }
  }

  function _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.images))   _images   = data.images;
      if (Array.isArray(data.palettes)) _palettes = data.palettes;
    } catch (_) {}
  }

  function _uid() {
    return Math.random().toString(36).slice(2, 9);
  }

  // ── Tab switching ────────────────────────────────────────────────────────
  function _switchTab(tab) {
    _currentTab = tab;
    document.querySelectorAll('.assets-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.assetsTab === tab);
    });
    document.querySelectorAll('.assets-tab-content').forEach(el => {
      el.classList.toggle('active', el.id === 'assets-tab-' + tab);
    });
    if (tab === 'colors')  { _renderColors(); }
    if (tab === 'icons')   { _renderIcons(); }
    if (tab === 'images')  { _renderImages(); }
  }

  // ── IMAGE MANAGEMENT ─────────────────────────────────────────────────────

  function _readFile(file) {
    if (typeof ImageOptimize !== 'undefined' && ImageOptimize.optimizeImageFile) {
      return ImageOptimize.optimizeImageFile(file).then(opt => ({
        src: opt.dataUrl,
        width: opt.width || 0,
        height: opt.height || 0,
      }));
    }
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) { reject(new Error('Not an image')); return; }
      const reader = new FileReader();
      reader.onload = e => {
        const src = e.target.result;
        const img = new Image();
        img.onload = () => resolve({ src, width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = reject;
        img.src = src;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function _addFiles(files) {
    let added = 0;
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const { src, width, height } = await _readFile(file);
        // Dedupe by name
        if (_images.some(i => i.name === file.name)) continue;
        const asset = { id: _uid(), name: file.name, src, width, height, addedAt: Date.now(), cloudId: null };
        _images.unshift(asset);
        added++;
        // Dual-write to cloud library + spine when signed in
        if (typeof API !== 'undefined' && API.assets && API.assets.upload) {
          try {
            const res = await API.assets.upload(file);
            if (res && res.asset && res.asset.id) {
              asset.cloudId = res.asset.id;
              if (res.asset.url) asset.src = res.asset.url;
              if (typeof moreSpine !== 'undefined' && moreSpine.recordAsset) {
                moreSpine.recordAsset(res.asset.id);
              }
            }
          } catch (_) { /* local library still works offline */ }
        }
      } catch (_) {}
    }
    if (added) { _save(); _renderImages(); _mountRecentAssets(); }
  }

  function getAssets() {
    return _images.map(({ id, name, src, width, height, addedAt }) =>
      ({ id, name, src, width, height, addedAt }));
  }

  function uploadAsset({ name, src, dataUrl } = {}) {
    const imgSrc = src || dataUrl;
    if (!imgSrc || typeof imgSrc !== 'string') {
      return Promise.reject(new Error('uploadAsset requires src or dataUrl'));
    }
    const fileName = (name && String(name).trim()) || 'image.png';
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const asset = {
          id: _uid(),
          name: fileName,
          src: imgSrc,
          width: img.naturalWidth,
          height: img.naturalHeight,
          addedAt: Date.now(),
        };
        _images.unshift(asset);
        _save();
        _renderImages();
        resolve({ id: asset.id, name: asset.name, src: asset.src, width: asset.width, height: asset.height, addedAt: asset.addedAt });
      };
      img.onerror = () => reject(new Error('Invalid image data'));
      img.src = imgSrc;
    });
  }

  function _renderImages() {
    const grid  = document.getElementById('assets-image-list');
    const empty = document.getElementById('assets-images-empty');
    if (!grid) return;

    const q = (document.getElementById('assets-search')?.value || '').toLowerCase();
    const filtered = _images.filter(i => !q || i.name.toLowerCase().includes(q));

    if (filtered.length === 0) {
      grid.innerHTML  = '';
      if (empty) empty.style.display = '';
      return;
    }
    if (empty) empty.style.display = 'none';

    grid.innerHTML = filtered.map(img => `
      <div class="asset-img-thumb" data-id="${img.id}" title="${_esc(img.name)} (${img.width}×${img.height})">
        <img src="${img.src}" alt="${_esc(img.name)}" loading="lazy">
        <div class="asset-img-overlay">
          <button class="asset-img-btn" data-action="insert" data-id="${img.id}" title="Add to canvas">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <button class="asset-img-btn" data-action="delete" data-id="${img.id}" title="Remove">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <span class="asset-img-name">${_esc(_truncate(img.name, 14))}</span>
      </div>
    `).join('');

    // Events
    grid.querySelectorAll('[data-action="insert"]').forEach(btn => {
      btn.addEventListener('click', e => { e.stopPropagation(); _insertImage(btn.dataset.id); });
    });
    grid.querySelectorAll('[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', e => { e.stopPropagation(); _deleteImage(btn.dataset.id); });
    });

    // Double-click to insert
    grid.querySelectorAll('.asset-img-thumb').forEach(thumb => {
      thumb.addEventListener('dblclick', () => _insertImage(thumb.dataset.id));
    });

    // Drag to canvas
    grid.querySelectorAll('.asset-img-thumb').forEach(thumb => {
      thumb.setAttribute('draggable', 'true');
      thumb.addEventListener('dragstart', e => {
        const img = _images.find(i => i.id === thumb.dataset.id);
        if (!img) return;
        e.dataTransfer.setData('application/more-asset', JSON.stringify({ type: 'image', id: img.id, name: img.name, src: img.src, width: img.width, height: img.height }));
        e.dataTransfer.effectAllowed = 'copy';
      });
    });
  }

  function _insertImage(id) {
    const img = _images.find(i => i.id === id);
    if (!img || typeof State === 'undefined') return;
    if (img.cloudId && typeof moreSpine !== 'undefined' && moreSpine.recordAsset) {
      moreSpine.recordAsset(img.cloudId);
      if (typeof State !== 'undefined' && State.set) {
        const ids = Array.isArray(State.get('assetIds')) ? State.get('assetIds').slice() : [];
        if (ids.indexOf(img.cloudId) < 0) {
          ids.push(img.cloudId);
          State.set('assetIds', ids);
        }
      }
    }
    if (typeof Canvas !== 'undefined' && Canvas.placeImage) {
      Canvas.placeImage({ src: img.src, name: img.name, width: img.width, height: img.height });
      return;
    }
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    const iw = img.width > 8 ? img.width : 256;
    const ih = img.height > 8 ? img.height : 256;
    const maxW = Math.min(iw, fw * 0.5, 480);
    const scale = maxW / iw;
    const w = Math.max(24, Math.round(iw * scale));
    const h = Math.max(24, Math.round(ih * scale));
    State.addElement({
      type: 'image', label: _truncate(img.name, 20),
      x: Math.round((fw - w) / 2), y: Math.round((fh - h) / 2),
      width: w, height: h,
      src: img.src, imageFit: iw <= 320 ? 'contain' : 'cover', fill: 'transparent',
    });
    if (typeof UI !== 'undefined') UI.showToast(`"${_truncate(img.name, 20)}" added to canvas`);
  }

  function _insertFromCloudAsset(item) {
    if (!item || !item.url || typeof State === 'undefined') return;
    if (item.id && typeof moreSpine !== 'undefined' && moreSpine.recordAsset) {
      moreSpine.recordAsset(item.id);
    }
    const existing = _images.find(i => i.cloudId === item.id || i.src === item.url);
    if (existing) {
      _insertImage(existing.id);
      return;
    }
    const img = new Image();
    img.onload = function () {
      const asset = {
        id: _uid(),
        name: item.name || 'Cloud asset',
        src: item.url,
        width: img.naturalWidth || 400,
        height: img.naturalHeight || 300,
        addedAt: Date.now(),
        cloudId: item.id || null,
      };
      _images.unshift(asset);
      _save();
      _renderImages();
      _insertImage(asset.id);
    };
    img.onerror = function () {
      const fw = State.get('frameWidth') || 1440;
      const fh = State.get('frameHeight') || 900;
      State.addElement({
        type: 'image', label: _truncate(item.name || 'Asset', 20),
        x: Math.round(fw * 0.25), y: Math.round(fh * 0.2),
        width: 400, height: 300,
        src: item.url, imageFit: 'cover',
      });
    };
    img.src = item.url;
  }

  function _mountRecentAssets() {
    const tab = document.getElementById('assets-tab-images');
    if (!tab || typeof moreSpine === 'undefined' || !moreSpine.mountFrequentAssets) return;
    let host = document.getElementById('spine-recent-assets-design');
    if (!host) {
      host = document.createElement('div');
      host.id = 'spine-recent-assets-design';
      host.style.cssText = 'padding:8px 12px 4px;';
      const list = document.getElementById('assets-image-list');
      if (list && list.parentNode) list.parentNode.insertBefore(host, list);
      else tab.appendChild(host);
    }
    moreSpine.mountFrequentAssets(host, function (item) {
      _insertFromCloudAsset(item);
    }, { label: 'Recent across tools', limit: 8, thumbSize: 44, margin: '0 0 8px' });
  }

  function _deleteImage(id) {
    _images = _images.filter(i => i.id !== id);
    _save();
    _renderImages();
  }

  // ── COLOR MANAGEMENT ─────────────────────────────────────────────────────

  function _renderColors() {
    _renderTokenColors();
    _renderDocColors();
    _renderPalettes();
  }

  function _renderTokenColors() {
    const grid = document.getElementById('assets-token-colors');
    if (!grid) return;
    const tokens = (State?.get('tokens')?.colors) || {};
    const q = (document.getElementById('assets-search')?.value || '').toLowerCase();

    const entries = Object.entries(tokens).filter(([k, v]) => !q || k.includes(q) || v.toLowerCase().includes(q));

    if (entries.length === 0) {
      grid.innerHTML = '<p class="assets-empty-inline-text">No color tokens defined.</p>';
      return;
    }

    grid.innerHTML = entries.map(([varName, hex]) => `
      <div class="asset-color-chip" title="${varName}: ${hex}" data-var="${_esc(varName)}" data-hex="${_esc(hex)}">
        <span class="asset-color-swatch" style="background:${hex}"></span>
        <span class="asset-color-label">${_esc(varName.replace('--color-', ''))}</span>
        <span class="asset-color-hex">${hex}</span>
      </div>
    `).join('');

    grid.querySelectorAll('.asset-color-chip').forEach(chip => {
      chip.addEventListener('click', () => _applyColor(chip.dataset.hex));
      chip.setAttribute('draggable', 'true');
      chip.addEventListener('dragstart', e => {
        e.dataTransfer.setData('application/more-color', chip.dataset.hex);
        e.dataTransfer.effectAllowed = 'copy';
      });
    });
  }

  function _renderDocColors() {
    const grid  = document.getElementById('assets-doc-colors');
    const empty = document.getElementById('assets-doc-colors-empty');
    if (!grid) return;

    const q = (document.getElementById('assets-search')?.value || '').toLowerCase();
    const colors = _extractDocColors().filter(c => !q || c.toLowerCase().includes(q));

    if (colors.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.style.display = '';
      return;
    }
    if (empty) empty.style.display = 'none';

    grid.innerHTML = colors.map(hex => `
      <div class="asset-color-dot" title="${hex}" data-hex="${_esc(hex)}" draggable="true">
        <span class="asset-color-swatch asset-color-swatch-round" style="background:${hex}"></span>
      </div>
    `).join('');

    grid.querySelectorAll('.asset-color-dot').forEach(dot => {
      dot.addEventListener('click', () => _applyColor(dot.dataset.hex));
      dot.addEventListener('dragstart', e => {
        e.dataTransfer.setData('application/more-color', dot.dataset.hex);
        e.dataTransfer.effectAllowed = 'copy';
      });
    });
  }

  function _extractDocColors() {
    if (typeof State === 'undefined') return [];
    const seen = new Set();
    const colors = [];
    Object.values(State.peekElements()).forEach(el => {
      [el.fill, el.borderColor, el.textColor, el.shadow?.color].forEach(c => {
        if (c && typeof c === 'string' && !c.startsWith('--') && c !== 'transparent' && c !== 'none') {
          const norm = c.trim().toLowerCase();
          if (!seen.has(norm)) { seen.add(norm); colors.push(c.trim()); }
        }
      });
    });
    return colors.slice(0, 48); // cap at 48
  }

  function _renderPalettes() {
    const container = document.getElementById('assets-palettes');
    if (!container) return;
    const q = (document.getElementById('assets-search')?.value || '').toLowerCase();

    if (_palettes.length === 0) {
      container.innerHTML = '<p class="assets-empty-inline-text">No palettes yet. Click + to add.</p>';
      return;
    }

    container.innerHTML = _palettes.map(pal => `
      <div class="assets-palette" data-pal-id="${pal.id}">
        <div class="assets-palette-header">
          <span class="assets-palette-name">${_esc(pal.name)}</span>
          <div class="assets-palette-actions">
            <button class="icon-action-btn" data-pal-action="delete" data-id="${pal.id}" title="Delete palette">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </div>
        <div class="assets-palette-swatches">
          ${pal.colors.filter(c => !q || c.toLowerCase().includes(q)).map(hex => `
            <div class="asset-color-swatch-pill" title="${hex}" data-hex="${_esc(hex)}" draggable="true" style="background:${hex}"></div>
          `).join('')}
          <button class="asset-add-swatch" data-pal-id="${pal.id}" title="Add color">+</button>
        </div>
      </div>
    `).join('');

    // Palette delete
    container.querySelectorAll('[data-pal-action="delete"]').forEach(btn => {
      btn.addEventListener('click', () => {
        _palettes = _palettes.filter(p => p.id !== btn.dataset.id);
        _save(); _renderPalettes();
      });
    });

    // Swatch click applies color
    container.querySelectorAll('.asset-color-swatch-pill').forEach(s => {
      s.addEventListener('click', () => _applyColor(s.dataset.hex));
      s.addEventListener('dragstart', e => {
        e.dataTransfer.setData('application/more-color', s.dataset.hex);
        e.dataTransfer.effectAllowed = 'copy';
      });
    });

    // Add swatch to palette
    container.querySelectorAll('.asset-add-swatch').forEach(async btn => {
      btn.addEventListener('click', () => _promptAddSwatch(btn.dataset.palId));
    });

    if (window.Icons) Icons.refresh();
  }

  function _applyColor(hex) {
    if (typeof State === 'undefined' || typeof Panel === 'undefined') return;
    const el = State.getSelectedElement();
    if (!el) { if (typeof UI !== 'undefined') UI.showToast('Select an element first'); return; }
    State.updateElement(el.id, { fill: hex });
    Panel.populateProperties(State.getSelectedElement());
  }

  async function _promptAddSwatch(palId) {
    const color = await MoreDialog.prompt('Enter a hex color (e.g. #FF5733):');
    if (!color) return;
    const pal = _palettes.find(p => p.id === palId);
    if (!pal) return;
    pal.colors.push(color.trim());
    _save(); _renderPalettes();
  }

  async function _addPalette() {
    const name = await MoreDialog.prompt('Palette name:');
    if (!name) return;
    _palettes.push({ id: _uid(), name: name.trim(), colors: [] });
    _save(); _renderPalettes();
  }

  async function _addTokenColor() {
    const name  = await MoreDialog.prompt('Token name (e.g. --color-brand):');
    if (!name) return;
    const value = await MoreDialog.prompt('Hex value (e.g. #FF5733):');
    if (!value) return;
    const tokens = State.get('tokens') || {};
    tokens.colors = tokens.colors || {};
    tokens.colors[name.trim()] = value.trim();
    State.set('tokens', tokens);
    _renderTokenColors();
  }

  // ── ICON PICKER ──────────────────────────────────────────────────────────

  function _renderIcons(filter = '') {
    const grid  = document.getElementById('assets-icon-grid');
    const empty = document.getElementById('assets-icons-empty');
    if (!grid) return;

    const q = filter.toLowerCase().trim();
    const visible = q ? BUILTIN_ICONS.filter(name => name.includes(q)) : BUILTIN_ICONS;

    if (visible.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.style.display = '';
      return;
    }
    if (empty) empty.style.display = 'none';

    grid.innerHTML = visible.map(name => `
      <div class="asset-icon-tile" title="${name}" data-icon="${name}">
        <i data-lucide="${name}"></i>
      </div>
    `).join('');

    grid.querySelectorAll('.asset-icon-tile').forEach(tile => {
      tile.addEventListener('click', () => _insertIcon(tile.dataset.icon));
    });

    if (window.Icons) Icons.refresh();
  }

  function _insertIcon(iconName) {
    if (typeof State === 'undefined') return;
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    // Insert as SVG text element that renders the icon name as SVG
    State.addElement({
      type:        'svg',
      label:       iconName,
      x:           Math.round(fw / 2 - 24),
      y:           Math.round(fh / 2 - 24),
      width:       48, height: 48,
      fill:        'none',
      strokeColor: '#111827',
      svgContent:  _lucideSvgContent(iconName),
    });
    if (typeof UI !== 'undefined') UI.showToast(`Icon "${iconName}" added`);
  }

  function _lucideSvgContent(iconName) {
    // Try to clone the already-rendered SVG from the icon grid
    const tile = document.querySelector(`.asset-icon-tile[data-icon="${iconName}"] svg`);
    if (tile) {
      const clone = tile.cloneNode(true);
      clone.setAttribute('viewBox', '0 0 24 24');
      clone.setAttribute('fill', 'none');
      clone.setAttribute('stroke', 'currentColor');
      clone.setAttribute('stroke-width', '2');
      clone.setAttribute('stroke-linecap', 'round');
      clone.setAttribute('stroke-linejoin', 'round');
      return clone.outerHTML;
    }
    // Fallback: generic square
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>`;
  }

  // ── Search / filter ──────────────────────────────────────────────────────

  function _onSearch(q) {
    if (_currentTab === 'images')  _renderImages();
    if (_currentTab === 'colors')  _renderColors();
    if (_currentTab === 'icons')   _renderIcons(q);
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  function _esc(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function _truncate(str, len) {
    return str.length > len ? str.slice(0, len - 1) + '…' : str;
  }

  // ── Init ─────────────────────────────────────────────────────────────────

  function init() {
    _load();

    // Tab buttons
    document.querySelectorAll('.assets-tab').forEach(btn => {
      btn.addEventListener('click', () => _switchTab(btn.dataset.assetsTab));
    });

    // Search
    const searchInput = document.getElementById('assets-search');
    if (searchInput) searchInput.addEventListener('input', () => _onSearch(searchInput.value));

    // File input
    const fileInput = document.getElementById('assets-file-input');
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        _addFiles(Array.from(fileInput.files));
        fileInput.value = '';
      });
    }

    // Drop zone
    const dropZone = document.getElementById('assets-drop-zone');
    if (dropZone) {
      dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
      dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
      dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        _addFiles(Array.from(e.dataTransfer.files));
      });
    }

    // Add color token
    const btnToken = document.getElementById('btn-add-token-color');
    if (btnToken) btnToken.addEventListener('click', _addTokenColor);

    // Refresh doc colors
    const btnRefresh = document.getElementById('btn-refresh-doc-colors');
    if (btnRefresh) btnRefresh.addEventListener('click', () => _renderDocColors());

    // Add palette
    const btnPalette = document.getElementById('btn-add-palette');
    if (btnPalette) btnPalette.addEventListener('click', _addPalette);

    // Icon filter
    const iconFilter = document.getElementById('assets-icon-filter');
    if (iconFilter) iconFilter.addEventListener('input', () => _renderIcons(iconFilter.value));

    const libraryBtn = document.getElementById('btn-more-library');
    if (libraryBtn) {
      libraryBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!window.MoreLibrary) return;
        MoreLibrary.open({
          onPick: async function (item) {
            if (item.kind === 'video') {
              if (typeof Canvas !== 'undefined' && Canvas.placeImage && item.poster) {
                Canvas.placeImage({
                  src: item.poster,
                  poster: item.poster,
                  videoSrc: item.src,
                  kind: 'video',
                  name: item.name,
                  width: item.width,
                  height: item.height,
                  category: item.category,
                });
              }
              return;
            }
            if (typeof Canvas !== 'undefined' && Canvas.placeImage) {
              Canvas.placeImage({
                src: item.src,
                name: item.name,
                width: item.width,
                height: item.height,
                category: item.category,
              });
            }
            const file = await MoreLibrary.toFile(item);
            await _addFiles([file]);
            if (typeof Canvas === 'undefined' || !Canvas.placeImage) {
              const match = _images.find(function (img) { return img.name === file.name; });
              if (match) _insertImage(match.id);
            }
          },
        });
      });
    }

    // Initial render for images tab (active by default)
    _renderImages();
    _mountRecentAssets();

    // Re-render colors when canvas changes (so doc colors stay fresh)
    if (typeof State !== 'undefined') {
      State.on('elements', () => {
        if (_currentTab === 'colors') _renderDocColors();
      });
    }

    // Re-render colors when assets tab becomes active (via Panel.setSidebarTab)
    document.querySelectorAll('.sidebar-tab[data-sidebar-tab="assets"]').forEach(btn => {
      btn.addEventListener('click', () => {
        // Small delay so panel switches first
        setTimeout(() => {
          if (_currentTab === 'colors')  _renderColors();
          if (_currentTab === 'images')  { _renderImages(); _mountRecentAssets(); }
          if (_currentTab === 'icons')   _renderIcons();
        }, 50);
      });
    });
  }

  return { init, renderImages: _renderImages, renderColors: _renderColors, getAssets, uploadAsset };
})();

globalThis.Assets = Assets;