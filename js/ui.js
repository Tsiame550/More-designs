/**
 * ui.js — more Design Tool
 * Toast, export modal, file chip, share, live preview, sync indicator.
 * Topbar menus: File, Edit, View.
 *
 * FIX (Issue 2 — preview):
 *   Old preview called CodeGen.getRaw('html', targetId) for a single element,
 *   which produced semantic HTML with NO layout positioning. Output looked
 *   nothing like the canvas.
 *   New preview: snapshots ALL elements, renders each as an absolutely-
 *   positioned div inside a container that matches the canvas frame dimensions,
 *   using the exact pixel values (x, y, width, height, fill, borderRadius,
 *   shadow, etc.) from State. This is a pixel-accurate visual preview.
 *   The "Export Code" button still uses CodeGen for clean developer output.
 *
 * FIX (Issue 3 — topbar menus):
 *   File/Edit/View buttons had data-menu attrs but zero dropdown HTML and
 *   zero JS handler anywhere. Added full dropdown menus with real actions.
 */

const UI = (/** Initialize the ui module in its private scope. */ function () {
  // Lazy getters for sibling modules (to avoid redeclaration errors in concatenated bundle)
  let State, Canvas, Panel, Sync, AI, Pages, Topbar;
  
  const _initModules = /** Initialize modules. */ () => {
    if (!State) {
      State = globalThis.State;
      Canvas = globalThis.Canvas;
      Panel = globalThis.Panel;
      Sync = globalThis.Sync;
      AI = globalThis.AI;
      Pages = globalThis.Pages;
      Topbar = globalThis.Topbar;
    }
  };

  // ── Toast ────────────────────────────────────
  // Non-blocking: never sit on the interaction frame, never capture pointer events.
  // Second arg may be a duration (ms), true/"error" for error styling, or { duration, error }.
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  let toastHideTimer = null;
  let toastRaf = 0;

  /** Show toast. */
  function showToast(message, durationOrOpts) {
    _initModules();
    if (!toastEl) return;

    let duration = 1800;
    let isError = false;
    if (durationOrOpts === true || durationOrOpts === 'error') {
      isError = true;
      duration = 2800;
    } else if (typeof durationOrOpts === 'number' && isFinite(durationOrOpts) && durationOrOpts > 0) {
      duration = durationOrOpts;
    } else if (durationOrOpts && typeof durationOrOpts === 'object') {
      if (durationOrOpts.error) isError = true;
      if (typeof durationOrOpts.duration === 'number' && durationOrOpts.duration > 0) {
        duration = durationOrOpts.duration;
      }
    }
    duration = Math.min(Math.max(duration, 600), 8000);

    const text = message == null ? '' : String(message);
    if (toastTimer) clearTimeout(toastTimer);
    if (toastHideTimer) clearTimeout(toastHideTimer);
    if (toastRaf) cancelAnimationFrame(toastRaf);

    // Paint after the current click/edit work so the UI stays interactive.
    toastRaf = requestAnimationFrame(/** Defer toastEl.classList.toggle and toastEl.classList.remove until this scheduled callback. */ function () {
      toastRaf = 0;
      toastEl.textContent = text;
      toastEl.classList.toggle('toast-error', isError);
      toastEl.style.pointerEvents = 'none';
      toastEl.style.contentVisibility = 'visible';
      toastEl.classList.remove('hidden');
      // Force reflow so the enter transition runs even when replacing quickly.
      void toastEl.offsetWidth;
      toastEl.classList.add('is-on');

      toastTimer = setTimeout(/** Defer toastEl.classList.remove and setTimeout until this scheduled callback. */ function () {
        toastEl.classList.remove('is-on');
        toastHideTimer = setTimeout(/** Defer toastEl.classList.add until this scheduled callback. */ function () {
          toastEl.classList.add('hidden');
          toastEl.style.contentVisibility = 'hidden';
        }, 180);
      }, duration);
    });
  }

  // ── Export modal ─────────────────────────────
  const exportModal = document.getElementById('export-modal');

  /** Open export modal. */
  function openExportModal() {
    if (exportModal) {
      exportModal.classList.remove('hidden');
      if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
    }
  }

  /** Close export modal. */
  function closeExportModal() {
    if (exportModal) exportModal.classList.add('hidden');
  }

  // ── PNG Export ───────────────────────────────
  // Renders the canvas elements to a real PNG bitmap via an offscreen canvas.
  // No external libraries needed — pure Canvas 2D API.
  /** Export png. */
  function exportPNG(scale) {
    scale = scale || (typeof Settings !== 'undefined' ? Number(Settings.get('exportScale')) : 2) || 2;
    const elements   = State.peekElements();
    const layerOrder = State.getLayerOrder();
    const ids        = layerOrder.filter(/** Select elements.id and exclude elements.id.visible against false. */ id => elements[id] && elements[id].visible !== false);
    if (!ids.length) { showToast('No visible elements to export'); return; }

    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    const cvs = document.createElement('canvas');
    cvs.width  = fw * scale;
    cvs.height = fh * scale;
    const ctx  = cvs.getContext('2d');
    ctx.scale(scale, scale);

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, fw, fh);

    /** Compute hex to rgba. */
    function _hexToRgba(color, opacity) {
      if (!color || color === 'transparent') return `rgba(0,0,0,0)`;
      // Handle rgba() strings
      if (color.startsWith('rgba') || color.startsWith('rgb')) return color;
      // Hex
      let hex = color.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(/** Combine c and c. */ c=>c+c).join('');
      const r = parseInt(hex.slice(0,2),16);
      const g = parseInt(hex.slice(2,4),16);
      const b = parseInt(hex.slice(4,6),16);
      return `rgba(${r},${g},${b},${opacity ?? 1})`;
    }

    // Returns a Canvas fillStyle — either a solid colour string or a
    // CanvasGradient for linear/radial gradient elements.
    /** Create fill style. Returns the result of _hexToRgba. */
    function _makeFillStyle(ctx, el) {
      if (el.fillType === 'linear' && el.gradient && el.gradient.stops) {
        const angleRad = ((el.gradient.angle || 90) - 90) * Math.PI / 180;
        const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
        const hw = el.width / 2, hh = el.height / 2;
        const cos = Math.cos(angleRad), sin = Math.sin(angleRad);
        const len = Math.abs(hw * cos) + Math.abs(hh * sin);
        const grd = ctx.createLinearGradient(
          cx - cos * len, cy - sin * len,
          cx + cos * len, cy + sin * len
        );
        el.gradient.stops.forEach(/** Apply grd.addColorStop to this entry. */ s => grd.addColorStop(s.position / 100, s.color));
        return grd;
      }
      if (el.fillType === 'radial' && el.gradient && el.gradient.stops) {
        const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
        const r  = Math.max(el.width, el.height) / 2;
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        el.gradient.stops.forEach(/** Apply grd.addColorStop to this entry. */ s => grd.addColorStop(s.position / 100, s.color));
        return grd;
      }
      if (!el.fill || el.fill === 'transparent') return null;
      return _hexToRgba(el.fill);
    }

    /** Draw el. */
    function _drawEl(el) {
      ctx.save();
      ctx.globalAlpha = (el.opacity ?? 100) / 100;

      // Rotation around element center
      if (el.rotation) {
        const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
        ctx.translate(cx, cy);
        ctx.rotate((el.rotation * Math.PI) / 180);
        ctx.translate(-cx, -cy);
      }

      // Shadow
      if (el.shadow && el.shadow.blur) {
        ctx.shadowOffsetX = el.shadow.x;
        ctx.shadowOffsetY = el.shadow.y;
        ctx.shadowBlur    = el.shadow.blur;
        ctx.shadowColor   = el.shadow.color || 'rgba(0,0,0,0.1)';
      }

      const r = el.borderRadius || 0;

      /** Compute round rect. */
      function _roundRect(x, y, w, h, radius) {
        const rad = Math.min(radius, w/2, h/2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + h - rad);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        ctx.lineTo(x + rad, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
      }

      if (el.type === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(el.x + el.width/2, el.y + el.height/2, el.width/2, el.height/2, 0, 0, Math.PI*2);
        ctx.fillStyle = _makeFillStyle(ctx, el);
        ctx.fill();
        if (el.borderWidth) {
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = _hexToRgba(el.borderColor);
          ctx.lineWidth   = el.borderWidth;
          ctx.stroke();
        }
      } else if (el.type === 'text') {
        ctx.shadowColor = 'transparent';
        ctx.font        = `${el.fontWeight || 400} ${el.fontSize || 14}px ${el.fontFamily || 'Inter, sans-serif'}`;
        ctx.fillStyle   = _hexToRgba(el.textColor || '#111827');
        ctx.textBaseline = 'top';
        ctx.textAlign   = el.textAlign || 'left';
        const pad = el.padding || 0;
        const tx  = el.textAlign === 'center' ? el.x + el.width/2 :
                    el.textAlign === 'right'  ? el.x + el.width - pad : el.x + pad;
        // Wrap text naively
        const words     = (el.text || 'Text').split(' ');
        const lineH     = (el.fontSize || 14) * (el.lineHeight || 1.5);
        let   line      = '', ty = el.y + pad;
        words.forEach(/** Update line, ty from words. */ w => {
          const test = line ? line + ' ' + w : w;
          if (ctx.measureText(test).width > el.width - pad * 2 && line) {
            ctx.fillText(line, tx, ty);
            line = w; ty += lineH;
          } else { line = test; }
        });
        if (line) ctx.fillText(line, tx, ty);
      } else if (el.type === 'pen') {
        if (!el.points || el.points.length < 2) { ctx.restore(); return; }
        ctx.beginPath();
        el.points.forEach(/** Apply ctx.moveTo and ctx.lineTo to this entry. */ (p, i) => {
          if (i === 0) { ctx.moveTo(p.x, p.y); return; }
          const prev = el.points[i - 1];
          const cp1x = (prev.cpOut && prev.cpOut.x != null) ? prev.cpOut.x : prev.x;
          const cp1y = (prev.cpOut && prev.cpOut.y != null) ? prev.cpOut.y : prev.y;
          const cp2x = (p.cpIn  && p.cpIn.x  != null) ? p.cpIn.x  : p.x;
          const cp2y = (p.cpIn  && p.cpIn.y  != null) ? p.cpIn.y  : p.y;
          if (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y) {
            ctx.lineTo(p.x, p.y);
          } else {
            ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p.x, p.y);
          }
        });
        if (el.penClosed) ctx.closePath();
        ctx.strokeStyle = _hexToRgba(el.fill || '#111827');
        ctx.lineWidth   = el.borderWidth || 2;
        ctx.lineCap     = 'round';
        ctx.lineJoin    = 'round';
        ctx.stroke();
        if (el.penClosed && el.penFill && el.penFill !== 'none') {
          ctx.fillStyle = _hexToRgba(el.penFill);
          ctx.fill();
        }
      } else if (el.type === 'image' && el.src && el.src.startsWith('data:')) {
        // Images: must be loaded before drawing. Collect a Promise and resolve
        // it once the Image fires onload. We'll await all promises before toBlob.
        const img = new Image();
        const p = new Promise(/** Connect completion and rejection for the draw el promise. */ resolve => {
          img.onload  = resolve;
          img.onerror = resolve; // don't stall the export on a broken image
          img.src = el.src;
          // If already cached/decoded, onload fires synchronously — still resolves.
        });
        _imagePromises.push(p);
        _imageDrawCalls.push(/** Complete _imageDrawCalls.push; run _roundRect and ctx.clip. */ () => {
          _roundRect(el.x, el.y, el.width, el.height, r);
          ctx.clip();
          ctx.drawImage(img, el.x, el.y, el.width, el.height);
        });
        return; // defer — drawn after all images load
      } else {
        // rect / frame / component
        _roundRect(el.x, el.y, el.width, el.height, r);
        const fs = _makeFillStyle(ctx, el);
        if (fs) {
          ctx.fillStyle = fs;
          ctx.fill();
        }
        ctx.shadowColor = 'transparent';
        if (el.borderWidth) {
          ctx.strokeStyle = _hexToRgba(el.borderColor || '#E5E7EB');
          ctx.lineWidth   = el.borderWidth;
          ctx.stroke();
        }
        // Text inside
        if (el.text) {
          ctx.font        = `${el.fontWeight || 400} ${el.fontSize || 14}px ${el.fontFamily || 'Inter, sans-serif'}`;
          ctx.fillStyle   = _hexToRgba(el.textColor || '#111827');
          ctx.textBaseline = 'middle';
          ctx.textAlign   = el.textAlign || 'left';
          const pad = el.padding || 0;
          const tx  = el.textAlign === 'center' ? el.x + el.width/2 :
                      el.textAlign === 'right'  ? el.x + el.width - pad : el.x + pad;
          ctx.fillText(el.text, tx, el.y + el.height/2);
        }
      }

      ctx.restore();
    }

    // Collect async image draw calls so they're flushed after all <img> elements
    // have fired their onload event. Without this, drawImage() on an Image that
    // hasn't loaded yet produces a blank region in the exported PNG.
    const _imagePromises  = [];
    const _imageDrawCalls = [];

    // Recursively draw an element and all its children (groups, frames)
    /** Draw el tree. */
    function _drawElTree(el) {
      if (!el || el.visible === false) return;
      _drawEl(el);
      // Recurse into group/frame children
      if ((el.type === 'group' || el.type === 'frame') && Array.isArray(el.children)) {
        el.children.forEach(/** Apply _drawElTree to this entry. */ child => _drawElTree(child));
      }
    }

    ids.forEach(/** Apply _drawElTree to this entry. */ id => _drawElTree(elements[id]));

    // Wait for all images to load, then draw them in order, then export.
    Promise.all(_imagePromises).then(/** Continue the export png workflow after completion. */ () => {
      _imageDrawCalls.forEach(/** Apply ctx.save and fn to this entry. */ fn => { ctx.save(); fn(); ctx.restore(); });

        cvs.toBlob(/** Complete cvs.toBlob; run URL.createObjectURL and document.createElement. */ blob => {
        const url = URL.createObjectURL(blob);
        const a   = Object.assign(document.createElement('a'), {
          href: url,
          download: (State.get('fileName') || 'more-export').replace(/\.sv$/, '') + '.png',
        });
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('PNG exported at ' + (scale * 100) + '% scale');
      }, 'image/png');
    }); // end Promise.all
  }

  // ── SVG Export ───────────────────────────────
  // Serializes the canvas to a clean SVG file.
  /** Export svg. */
  function exportSVG() {
    const elements   = State.peekElements();
    const layerOrder = State.getLayerOrder();
    const ids        = layerOrder.filter(/** Select elements.id and exclude elements.id.visible against false. */ id => elements[id] && elements[id].visible !== false);
    if (!ids.length) { showToast('No visible elements to export'); return; }

    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;

    const defs = [];
    const nodes = ids.map(/** Build the formatted text. */ id => {
      const el = elements[id];
      const op = (el.opacity ?? 100) / 100;
      const r  = el.borderRadius || 0;
      const rot = el.rotation ? ` transform="rotate(${el.rotation} ${el.x + el.width/2} ${el.y + el.height/2})"` : '';
      const shadow = (el.shadow && el.shadow.blur)
        ? (/** Initialize the local exportSVG subtask immediately. */ () => {
            const fid = `shd-${id}`;
            defs.push(`<filter id="${fid}" x="-50%" y="-50%" width="200%" height="200%">
    <feDropShadow dx="${el.shadow.x}" dy="${el.shadow.y}" stdDeviation="${el.shadow.blur/2}" flood-color="${el.shadow.color || 'rgba(0,0,0,0.1)'}"/>
  </filter>`);
            return ` filter="url(#${fid})"`;
          })()
        : '';
      const stroke = el.borderWidth
        ? ` stroke="${el.borderColor || 'none'}" stroke-width="${el.borderWidth}"`
        : ' stroke="none"';

      // Resolve fill — either a colour or a gradient def reference
      let svgFill = el.fill || 'none';
      if ((el.fillType === 'linear' || el.fillType === 'radial') && el.gradient && el.gradient.stops) {
        const gid = `grad-${id}`;
        if (el.fillType === 'linear') {
          const angleRad = ((el.gradient.angle || 90) - 90) * Math.PI / 180;
          const cos = Math.cos(angleRad), sin = Math.sin(angleRad);
          const x1 = Math.round((0.5 - cos * 0.5) * 100);
          const y1 = Math.round((0.5 - sin * 0.5) * 100);
          const x2 = Math.round((0.5 + cos * 0.5) * 100);
          const y2 = Math.round((0.5 + sin * 0.5) * 100);
          const stops = el.gradient.stops.map(/** Build the formatted text. */ s =>
            `<stop offset="${s.position}%" stop-color="${s.color}"/>`).join('');
          defs.push(`<linearGradient id="${gid}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stops}</linearGradient>`);
        } else {
          const stops = el.gradient.stops.map(/** Build the formatted text. */ s =>
            `<stop offset="${s.position}%" stop-color="${s.color}"/>`).join('');
          defs.push(`<radialGradient id="${gid}" cx="50%" cy="50%" r="50%">${stops}</radialGradient>`);
        }
        svgFill = `url(#${gid})`;
      }

      switch (el.type) {
        case 'ellipse':
          return `<ellipse cx="${el.x + el.width/2}" cy="${el.y + el.height/2}" rx="${el.width/2}" ry="${el.height/2}" fill="${svgFill}"${stroke} opacity="${op}"${shadow}${rot}/>`;
        case 'text':
          return `<text x="${el.x + (el.padding||0)}" y="${el.y + el.height/2}" font-family="${_esc(el.fontFamily)}" font-size="${el.fontSize}" font-weight="${el.fontWeight}" fill="${el.textColor || '#111827'}" dominant-baseline="middle" text-anchor="${el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start'}" opacity="${op}"${rot}>${_esc(el.text || 'Text')}</text>`;
        case 'image':
          if (!el.src) return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" fill="#F3F4F6" rx="${r}"${rot} opacity="${op}"/>`;
          return `<image x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" href="${el.src}" preserveAspectRatio="xMidYMid slice"${rot} opacity="${op}"/>`;
        case 'pen':
          if (!el.points || el.points.length < 2) return '';
          { let d = '';
            el.points.forEach(/** Update d from el.points. */ (p, i) => {
              if (i === 0) { d += `M${p.x},${p.y}`; return; }
              const prev = el.points[i - 1];
              const cp1x = (prev.cpOut && prev.cpOut.x != null) ? prev.cpOut.x : prev.x;
              const cp1y = (prev.cpOut && prev.cpOut.y != null) ? prev.cpOut.y : prev.y;
              const cp2x = (p.cpIn  && p.cpIn.x  != null) ? p.cpIn.x  : p.x;
              const cp2y = (p.cpIn  && p.cpIn.y  != null) ? p.cpIn.y  : p.y;
              if (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y) {
                d += ` L${p.x},${p.y}`;
              } else {
                d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p.x},${p.y}`;
              }
            });
            if (el.penClosed) d += ' Z';
            return `<path d="${d}" stroke="${el.fill || '#111827'}" stroke-width="${el.borderWidth || 2}" fill="${el.penClosed ? (el.penFill || 'none') : 'none'}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`; }
        default: {
          const textNode = el.text
            ? `\n  <text x="${el.textAlign==='center' ? el.x+el.width/2 : el.x+(el.padding||0)}" y="${el.y+el.height/2}" font-family="${_esc(el.fontFamily)}" font-size="${el.fontSize}" font-weight="${el.fontWeight}" fill="${el.textColor||'#111827'}" dominant-baseline="middle" text-anchor="${el.textAlign==='center'?'middle':el.textAlign==='right'?'end':'start'}">${_esc(el.text)}</text>`
            : '';
          return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" fill="${svgFill}" rx="${r}"${stroke} opacity="${op}"${shadow}${rot}/>${textNode}`;
        }
      }
    }).filter(Boolean);

    const defsBlock = defs.length ? `\n  <defs>\n  ${defs.join('\n  ')}\n  </defs>` : '';
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${fw}" height="${fh}" viewBox="0 0 ${fw} ${fh}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${defsBlock}
  <!-- more SVG Export -->
  <rect width="${fw}" height="${fh}" fill="white"/>
  ${nodes.join('\n  ')}
</svg>`;

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), {
      href: url,
      download: (State.get('fileName') || 'more-export').replace(/\.sv$/, '') + '.svg',
    });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('SVG exported');
  }

  // ── Export configuration ──────────────────────
  const EXPORT_CONFIG = {
    langMap: {
      'html file': 'html',
      'css file': 'css',
      'javascript file': 'js',
      'react component': 'react',
    },
    extMap: {
      html: 'html',
      css: 'css',
      tailwind: 'html',
      js: 'js',
      react: 'jsx',
      modules: 'module.css',
    },
    imageMap: {
      'png (2×)': 2,
      'png (1×)': 1,
    },
  };

  /** Download file. */
  function _downloadFile(content, filename) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /** Read export filename. Returns an object containing name, ext. */
  function _getExportFilename(baseFile, lang) {
    const cssFormat = document.querySelector('input[name="css-format"]:checked')?.value || 'vanilla';
    const name = (baseFile || 'more-export').replace(/\.sv$/, '');
    
    if (lang === 'tailwind') return { name: `${name}-tailwind`, ext: EXPORT_CONFIG.extMap.tailwind };
    if (lang === 'modules') return { name: `${name}.module`, ext: EXPORT_CONFIG.extMap.modules };
    return { name, ext: EXPORT_CONFIG.extMap[lang] || 'txt' };
  }

  /** Read code language. Returns label from EXPORT_CONFIG.langMap. */
  function _getCodeLanguage(label, cssFormat) {
    if (label === 'css file') return cssFormat === 'tailwind' ? 'tailwind' : cssFormat === 'modules' ? 'modules' : 'css';
    return EXPORT_CONFIG.langMap[label];
  }

  /** Handle export confirm. */
  function handleExportConfirm() {
    const checked = [...document.querySelectorAll('.export-img-chk:checked')]
      .map(/** Convert to lower case. */ cb => (cb.dataset.exportImg || '').toLowerCase());

    if (!checked.length) {
      showToast('Select at least one image format');
      return;
    }

    let did = false;
    Object.entries(EXPORT_CONFIG.imageMap).forEach(/** Update did from Object.entries. */ ([label, scale]) => {
      if (checked.includes(label)) { exportPNG(scale); did = true; }
    });
    if (checked.includes('svg')) { exportSVG(); did = true; }
    if (did) closeExportModal();
  }

  // ── File chip ─────────────────────────────────
  /** Initialize file chip. */
  function initFileChip() {
    const nameEl = document.getElementById('file-name');
    const dotEl  = document.getElementById('file-dot');
    if (!nameEl) return;

    nameEl.addEventListener('blur', /** Handle blur for nameEl; update this.textContent. */ function () {
      const v = this.textContent.trim();
      this.textContent = v || 'Untitled Project';
      State.set('fileName', this.textContent.trim());
      // Manual rename — stop treating the title as auto-from-template
      if (State.set) State.set('fileNameFromTemplate', null);
    });
    nameEl.addEventListener('keydown', /** Handle keydown for nameEl; run e.preventDefault and this.blur. */ function (e) {
      if (e.key === 'Enter') { e.preventDefault(); this.blur(); }
    });

    State.on('isDirty', /** Handle isDirty for State; run dotEl.classList.toggle and document.getElementById. */ dirty => {
      if (dotEl) {
        dotEl.classList.toggle('unsaved', dirty);
        dotEl.classList.toggle('saved',   !dirty);
      }
      const savedLabel = document.getElementById('file-saved-label');
      if (savedLabel) savedLabel.textContent = dirty ? 'Unsaved' : 'Saved';
    });
  }

  // ── Feedback modal ────────────────────────────
  /** Open feedback modal. */
  function openFeedbackModal() {
    if (document.getElementById('feedback-modal')) return;

    const overlay = document.createElement('div');
    overlay.id = 'feedback-modal';
    overlay.style.cssText = [
      'position:fixed;inset:0;z-index:99999',
      'background:rgba(0,0,0,0.45)',
      'display:flex;align-items:center;justify-content:center',
    ].join(';');

    overlay.innerHTML = `
      <div style="background:var(--color-surface,#fff);border-radius:12px;padding:24px;width:400px;max-width:calc(100vw - 32px);box-shadow:0 8px 32px rgba(0,0,0,0.18);font-family:var(--font-sans,system-ui,sans-serif);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
          <h3 style="margin:0;font-size:15px;font-weight:600;color:var(--color-text-primary,#111827);">Send Feedback</h3>
          <button id="feedback-close" style="background:none;border:none;cursor:pointer;color:var(--color-text-secondary,#6B7280);padding:2px;border-radius:4px;display:flex;align-items:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:16px;">
          <button class="fb-type-btn active" data-type="bug"    style="flex:1;padding:8px 4px;border-radius:8px;border:1px solid var(--color-border,#E5E7EB);background:var(--color-bg-hover,#F9FAFB);cursor:pointer;font-size:12px;font-weight:500;display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--color-text-primary,#111827);">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 2l1.5 1.5M16 2l-1.5 1.5M9 9h6M9 12h6M9 15h4M5 8a4 4 0 014-4h6a4 4 0 014 4v8a4 4 0 01-4 4H9a4 4 0 01-4-4V8z"/><path d="M2 11h3M19 11h3M2 17h3M19 17h3"/></svg>
            Bug
          </button>
          <button class="fb-type-btn" data-type="idea"   style="flex:1;padding:8px 4px;border-radius:8px;border:1px solid var(--color-border,#E5E7EB);background:none;cursor:pointer;font-size:12px;font-weight:500;display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--color-text-primary,#111827);">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="11" r="4"/><path d="M9 17v1a3 3 0 006 0v-1"/><path d="M12 3v1M21 12h-1M4 12H3M18.36 5.64l-.7.7M6.34 17.66l-.7.7M18.36 18.36l-.7-.7M6.34 6.34l-.7-.7"/></svg>
            Idea
          </button>
          <button class="fb-type-btn" data-type="praise" style="flex:1;padding:8px 4px;border-radius:8px;border:1px solid var(--color-border,#E5E7EB);background:none;cursor:pointer;font-size:12px;font-weight:500;display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--color-text-primary,#111827);">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
            Praise
          </button>
          <button class="fb-type-btn" data-type="other"  style="flex:1;padding:8px 4px;border-radius:8px;border:1px solid var(--color-border,#E5E7EB);background:none;cursor:pointer;font-size:12px;font-weight:500;display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--color-text-primary,#111827);">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01"/></svg>
            Other
          </button>
        </div>
        <textarea id="feedback-text" placeholder="Describe what happened or what you'd like to see…" style="width:100%;height:100px;padding:10px 12px;border:1px solid var(--color-border,#E5E7EB);border-radius:8px;font-size:13px;font-family:inherit;resize:vertical;box-sizing:border-box;background:var(--color-bg-input,#F9FAFB);color:var(--color-text-primary,#111827);outline:none;line-height:1.5;"></textarea>
        <div style="display:flex;gap:8px;margin-top:12px;justify-content:flex-end;">
          <button id="feedback-cancel" style="padding:7px 16px;border-radius:7px;border:1px solid var(--color-border,#E5E7EB);background:none;cursor:pointer;font-size:13px;font-weight:500;color:var(--color-text-secondary,#6B7280);">Cancel</button>
          <button id="feedback-submit" style="padding:7px 16px;border-radius:7px;border:none;background:var(--color-accent,#1A56DB);color:#fff;cursor:pointer;font-size:13px;font-weight:600;">Send</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Type toggle highlight
    overlay.querySelectorAll('.fb-type-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run overlay.querySelectorAll. */ () => {
        overlay.querySelectorAll('.fb-type-btn').forEach(/** Update b.style.background, b.style.borderColor from overlay.querySelectorAll. */ b => {
          b.style.background = 'none';
          b.style.borderColor = 'var(--color-border,#E5E7EB)';
        });
        btn.style.background   = 'var(--color-accent-light,#EFF6FF)';
        btn.style.borderColor  = 'var(--color-accent,#1A56DB)';
      });
    });

    const close = /** Close the supplied value. Returns the result of overlay.remove. */ () => overlay.remove();
    document.getElementById('feedback-close') .addEventListener('click', close);
    document.getElementById('feedback-cancel').addEventListener('click', close);
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ e => { if (e.target === overlay) close(); });

    document.getElementById('feedback-submit').addEventListener('click', /** Handle click for document.getElementById; run overlay.querySelector and document.getElementById. */ () => {
      const type = (overlay.querySelector('.fb-type-btn[style*="accent-light"]') ||
                    overlay.querySelector('.fb-type-btn.active') ||
                    overlay.querySelector('.fb-type-btn'))?.dataset.type || 'other';
      const text = document.getElementById('feedback-text').value.trim();
      if (!text) {
        document.getElementById('feedback-text').style.borderColor = '#EF4444';
        setTimeout(/** Defer document.getElementById until this scheduled callback. */ () => { document.getElementById('feedback-text').style.borderColor = ''; }, 1200);
        return;
      }
      // Build mailto as a lightweight no-backend fallback
      const subject = encodeURIComponent(`[more Feedback — ${type}]`);
      const body    = encodeURIComponent(`Type: ${type}\n\n${text}\n\n---\nPage: ${location.href}`);
      window.open(`mailto:feedback@more.design?subject=${subject}&body=${body}`, '_blank');
      close();
      showToast('Thanks for the feedback! 🙏');
    });
  }

  // ── Share ─────────────────────────────────────
  /** Handle share. */
  function handleShare() {
    // Always delegate to Sync modal — it shows room ID, peer list,
    // name editor, and copy link. Works locally and on hosted deployments.
    if (window.Sync && typeof Sync.showShareModal === 'function') {
      Sync.showShareModal();
      return;
    }
    // Sync not ready yet — show room info inline
    const hash = window.location.hash;
    const room = hash.match(/room=([a-z0-9]+)/i);
    const url  = window.location.href;
    if (room) {
      navigator.clipboard.writeText(url).then(
        /** Show toast. */ () => showToast('Room link copied: ' + room[1]),
        /** Prompt for the supplied value. */ () => MoreDialog.prompt('Copy invite link:', url, { copy: true })
      );
    } else {
      showToast('Starting session... try again in a moment');
    }
  }

  // ── Live Preview ────────────────────────────────
  // Opens the LCR pane (right-side slide-in with "LIVE PREVIEW", viewport
  // controls and "Open in browser").  Falls back to a modal overlay when
  // CanvasPreview is not available (e.g. lightweight embed contexts).
  /** Handle preview. */
  function handlePreview() {
    // ── Primary path: delegate to the LCR pane ──────────────────────────
    // CanvasPreview is defined in canvas-preview.js and exposes setMode().
    // 'preview' mode hides the canvas/sidebars and gives the pane full width,
    // matching the original "LIVE PREVIEW" full-screen behaviour.
    if (typeof CanvasPreview !== 'undefined' && typeof CanvasPreview.setMode === 'function') {
      // If already in preview mode, toggle back to editor (acts as a toggle
      // so the shortcut/menu item isn't a one-way door).
      // Use 'preview' (not 'split') so the pane takes full width — canvas,
      // sidebar and properties panel are hidden — exactly matching the
      // original "LIVE PREVIEW" full-screen behaviour shown in Image 1.
      const currentlyOpen = document.body.classList.contains('lcr-mode-preview');
      CanvasPreview.setMode(currentlyOpen ? 'editor' : 'preview');
      return;
    }

    // ── Fallback path: modal overlay (used when CanvasPreview is absent) ─
    const elements   = State.peekElements();
    const layerOrder = State.getLayerOrder();
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;

    const ids = layerOrder.filter(/** Reuse el and exclude el.visible against false and exclude el. group child. */ id => {
      const el = elements[id];
      return el && el.visible !== false && !el._groupChild;
    });

    if (ids.length === 0) { showToast('Add elements to canvas first'); return; }

    const canvasFrame = document.getElementById('canvas-frame');
    if (!canvasFrame) { showToast('Canvas frame not available for preview'); return; }

    // Clone the actual canvas frame so the preview uses the same layout/styles.
    const clone = canvasFrame.cloneNode(true);
    clone.id = 'preview-canvas-frame-copy';
    clone.style.margin = '0';
    clone.style.boxSizing = 'border-box';

    clone.querySelectorAll('.sel-handle, .sel-label').forEach(/** Apply n.remove to this entry. */ n => n.remove());
    clone.querySelectorAll('.selected').forEach(/** Apply n.classList.remove to this entry. */ n => n.classList.remove('selected'));

    // Wire up proto links inside the cloned preview frame.
    const getPreviewHref = /** Read preview href. */ link => {
      if (!link || !link.action) return null;
      switch (link.action) {
        case 'url':           return link.url || null;
        case 'navigate':      return link.targetFrameId  ? `#screen-${link.targetFrameId}`  : null;
        case 'navigate_page': return link.targetPageId   ? `#page-${link.targetPageId}`     : null;
        case 'scroll':        return link.anchor ? (link.anchor.startsWith('#') ? link.anchor : `#${link.anchor}`) : null;
        case 'back':          return 'javascript:history.back()';
        default:              return null;
      }
    };

    layerOrder.forEach(/** Update a.href, a.style.cssText, a.target from layerOrder. */ id => {
      const link = State.getProtoLinksFrom?.(id)?.[0];
      if (!link?.action) return;
      const target = clone.querySelector(`[data-element-id="${id}"]`);
      if (!target) return;
      const href = getPreviewHref(link);
      if (!href) return;
      const a = document.createElement('a');
      a.href = href;
      a.style.cssText = 'position:absolute;inset:0;display:block;cursor:pointer!important;text-decoration:none;color:inherit;pointer-events:auto;outline:none;z-index:10;';
      if (link.action === 'url' && /^https?:\/\//.test(link.url)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      target.style.position = target.style.position || 'relative';
      target.style.cursor = 'pointer';
      target.appendChild(a);
    });

    document.getElementById('preview-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'preview-overlay';
    overlay.style.cssText = `
      position:fixed;inset:0;z-index:var(--z-modal);
      background:rgba(0,0,0,0.6);
      display:flex;flex-direction:column;align-items:center;justify-content:center;
      padding:24px;overflow:auto;
      animation:fade-in var(--transition-base) ease;
    `;

    const previewStyle = document.createElement('style');
    previewStyle.textContent = `
      #preview-overlay a { cursor:pointer; transition:transform .15s ease,filter .15s ease; }
      #preview-overlay a:hover  { filter:brightness(1.08); }
      #preview-overlay a:active { transform:scale(0.98); }
    `;
    overlay.appendChild(previewStyle);

    const bar = document.createElement('div');
    bar.style.cssText = `
      display:flex;align-items:center;gap:10px;
      padding:8px 14px;background:var(--surface);
      border-radius:var(--radius-lg) var(--radius-lg) 0 0;
      border:1px solid var(--border);border-bottom:none;
      font-size:12px;color:var(--text-secondary);
      width:min(${fw}px, 90vw);box-sizing:border-box;
    `;

    const zoomLevels = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
    let zi = 3;

    const lbl = document.createElement('span');
    lbl.style.cssText = 'min-width:42px;text-align:center;font-variant-numeric:tabular-nums;';
    lbl.textContent = '100%';

    const mkBtn = /** Compute mk btn. Returns b. */ (text, title) => {
      const b = document.createElement('button');
      b.textContent = text; b.title = title;
      b.style.cssText = `
        background:var(--surface-raised);border:1px solid var(--border);
        border-radius:var(--radius-sm);color:var(--text-secondary);
        cursor:pointer;font-size:11px;padding:3px 8px;font-family:inherit;
      `;
      b.onmouseenter = /** Compute b.onmouseenter. */ () => b.style.background = 'var(--surface-hover)';
      b.onmouseleave = /** Compute b.onmouseleave. */ () => b.style.background = 'var(--surface-raised)';
      return b;
    };

    const btnOut   = mkBtn('−', 'Zoom out');
    const btnIn    = mkBtn('+', 'Zoom in');
    const btnFit   = mkBtn('Fit', 'Fit to screen');
    const btnClose = mkBtn('✕ Close', 'Close preview (Esc)');
    btnClose.style.marginLeft = 'auto';
    btnClose.style.color = 'var(--text-primary)';

    bar.append(btnOut, lbl, btnIn, btnFit, btnClose);

    clone.dataset.preview = 'true';
    clone.style.width  = `${fw}px`;
    clone.style.height = `${fh}px`;
    const previewWrapper = document.createElement('div');
    previewWrapper.style.cssText = `display:inline-flex;position:relative;transform-origin:top center;width:${fw}px;height:${fh}px;`;
    previewWrapper.appendChild(clone);

    const scaler = document.createElement('div');
    scaler.style.cssText = 'display:flex;align-items:center;justify-content:center;transform-origin:center center;';
    scaler.appendChild(previewWrapper);

    overlay.append(bar, scaler);
    document.body.appendChild(overlay);

    const setZ = /** Set z. */ async t => { scaler.style.transform = `scale(${t})`; lbl.textContent = Math.round(t * 100) + '%'; };
    const fitZ = /** Compute fit z. */ () => {
      const avW = window.innerWidth  * 0.9;
      const avH = window.innerHeight * 0.85 - 44;
      const z = Math.min(avW / fw, avH / fh, 1);
      const closest = zoomLevels.reduce(/** Reuse b or reuse a. */ (a, b) => Math.abs(b - z) < Math.abs(a - z) ? b : a);
      zi = zoomLevels.indexOf(closest);
      setZ(closest);
    };

    btnOut.onclick = /** Compute btn out.onclick. */ () => { if (zi > 0) setZ(zoomLevels[--zi]); };
    btnIn.onclick  = /** Compute btn in.onclick. */ () => { if (zi < zoomLevels.length - 1) setZ(zoomLevels[++zi]); };
    btnFit.onclick = fitZ;

    const close = /** Close the supplied value. */ () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
    btnClose.onclick = close;
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ e => { if (e.target === overlay) close(); });

    const onKey = /** Handle key. */ async e => {
      if (e.key === 'Escape') { close(); return; }
      if (e.ctrlKey || e.metaKey) {
        if (e.key === '=' || e.key === '+') { e.preventDefault(); if (zi < zoomLevels.length - 1) setZ(zoomLevels[++zi]); }
        else if (e.key === '-') { e.preventDefault(); if (zi > 0) setZ(zoomLevels[--zi]); }
        else if (e.key === '0') { e.preventDefault(); zi = 3; setZ(1); }
      }
    };
    document.addEventListener('keydown', onKey);

    fitZ();
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ── Topbar menus (Issue 3 fix) ────────────────
  // Creates and wires up File, Edit, View dropdown menus.
  // No HTML needed in index.html — we inject them here.

  let activeMenu = null;

  const MENU_DEFS = {
    file: [
      { label: 'New file',           shortcut: 'Ctrl+N',       action: /** Compute action. Returns the result of _newFile. */ () => _newFile()        },
      { label: 'Open…',              shortcut: 'Ctrl+O',       action: /** Compute action. Returns the result of _openFile. */ () => _openFile()       },
      { label: 'Save',               shortcut: 'Ctrl+S',       action: /** Compute action. Returns the result of _saveFile. */ () => _saveFile()       },
      { label: 'Save as .sv…',       shortcut: 'Ctrl+Shift+S', action: /** Compute action. Returns the result of _saveAsFile. */ () => _saveAsFile()     },
      { sep: true },
      { label: 'Export project…',    shortcut: 'Ctrl+E',       action: /** Compute action. Returns the result of openExportModal. */ () => openExportModal() },
      { label: 'Preview',            shortcut: 'Ctrl+Shift+P', action: /** Compute action. Returns the result of handlePreview. */ () => handlePreview()   },
      { sep: true },
      { label: 'Command palette…',   shortcut: 'Ctrl+K',       action: /** Compute action. Returns the value selected by the condition. */ () => (typeof CanvasFeatures !== 'undefined') ? CanvasFeatures.openCommandPalette() : showToast('Command palette not available') },
      { label: 'Import HTML…',       shortcut: '',             action: /** Compute action. Returns the result of CanvasFeatures.importHtmlFile. */ () => CanvasFeatures?.importHtmlFile?.() },
      { label: 'Import Figma JSON…', shortcut: '',             action: /** Compute action. Returns the result of CanvasFeatures.importFigmaFile. */ () => CanvasFeatures?.importFigmaFile?.() },
      { label: 'Import tokens…',     shortcut: '',             action: /** Compute action. Returns the result of CanvasFeatures.importTokensFile. */ () => CanvasFeatures?.importTokensFile?.() },
      { sep: true },
      { label: 'Share link',         shortcut: '',             action: /** Compute action. Returns the result of handleShare. */ () => handleShare()     },
      { label: 'Add to Library…',    shortcut: '',             action: /** Compute action. */ () => {
        if (window.LibraryPublish) window.LibraryPublish.open();
        else showToast('Library publish is not available');
      }},
    ],
    edit: [
      { label: 'Undo',               shortcut: 'Ctrl+Z',       action: /** Compute action. */ () => { if (State.undo()) showToast('Undo'); }  },
      { label: 'Redo',               shortcut: 'Ctrl+Shift+Z', action: /** Compute action. */ () => { if (State.redo()) showToast('Redo'); } },
      { sep: true },
      { label: 'Copy',               shortcut: 'Ctrl+C',       action: /** Compute action. Returns the result of _editCopy. */ () => _editCopy()       },
      { label: 'Paste',              shortcut: 'Ctrl+V',       action: /** Compute action. Returns the result of _editPaste. */ () => _editPaste()      },
      { label: 'Duplicate',          shortcut: 'Ctrl+D',       action: /** Compute action. Returns the result of _editDuplicate. */ () => _editDuplicate()  },
      { sep: true },
      { label: 'Find…',              shortcut: 'Ctrl+F',       action: /** Compute action. Returns the value selected by the condition. */ () => (typeof FindReplace !== 'undefined') ? FindReplace.openFind()    : showToast('Find not available') },
      { label: 'Find & Replace…',    shortcut: 'Ctrl+H',       action: /** Compute action. Returns the value selected by the condition. */ () => (typeof FindReplace !== 'undefined') ? FindReplace.openReplace() : showToast('Find & Replace not available') },
      { sep: true },
      { label: 'Group',              shortcut: 'Ctrl+G',       action: /** Compute action. Returns the result of _editGroup. */ () => _editGroup()      },
      { label: 'Ungroup',            shortcut: 'Ctrl+Shift+G', action: /** Compute action. Returns the result of _editUngroup. */ () => _editUngroup()    },
      { sep: true },
      { label: 'Delete',             shortcut: 'Del',          action: /** Compute action. Returns the result of _editDelete. */ () => _editDelete()     },
      { label: 'Select all',         shortcut: 'Ctrl+A',       action: /** Compute action. Returns the result of _editSelectAll. */ () => _editSelectAll()  },
    ],
    view: [
      { label: 'Toggle grid',        shortcut: "' ",           action: /** Compute action. Returns the result of Canvas.toggleGrid. */ () => Canvas.toggleGrid()   },
      { label: 'Toggle rulers',      shortcut: '',             action: /** Compute action. Returns the result of Canvas.toggleRulers. */ () => Canvas.toggleRulers() },
      { sep: true },
      { label: 'Zoom in',            shortcut: 'Ctrl++',       action: /** Compute action. Returns the result of Canvas.zoomIn. */ () => Canvas.zoomIn()    },
      { label: 'Zoom out',           shortcut: 'Ctrl+-',       action: /** Compute action. Returns the result of Canvas.zoomOut. */ () => Canvas.zoomOut()   },
      { label: 'Zoom to 100%',       shortcut: 'Ctrl+0',       action: /** Compute action. Returns the result of Canvas.zoomReset. */ () => Canvas.zoomReset() },
      { sep: true },
      { label: 'Design view',        shortcut: '',             action: /** Compute action. Returns the result of Panel.setViewMode. */ () => Panel.setViewMode('design')    },
      { label: 'Prototype view',     shortcut: 'P',            action: /** Compute action. Returns the result of Panel.setViewMode. */ () => Panel.setViewMode('proto')     },
      { label: 'Prototype flows…',   shortcut: '',             action: /** Compute action. Returns the result of CanvasFeatures.openProtoFlowsPanel. */ () => CanvasFeatures?.openProtoFlowsPanel?.() },
      { label: 'Code view',          shortcut: '',             action: /** Compute action. Returns the result of Panel.setViewMode. */ () => Panel.setViewMode('code')      },
      { label: 'Split view',         shortcut: '',             action: /** Compute action. Returns the result of Panel.setViewMode. */ () => Panel.setViewMode('split')     },
      { sep: true },
      { label: 'Accessibility checker', shortcut: 'Ctrl+Shift+A', action: /** Compute action. Returns the value selected by the condition. */ () => (typeof A11yChecker !== 'undefined') ? A11yChecker.open() : showToast('Accessibility checker not available') },
      { label: 'Version history',    shortcut: 'Ctrl+Alt+S',   action: /** Compute action. */ () => {
        if (typeof LazyLoader !== 'undefined') LazyLoader.versionHistory().then(/** Open the supplied value. */ vh => vh?.open?.());
        else if (typeof VersionHistory !== 'undefined') VersionHistory.open();
        else showToast('Version history not available');
      }},
    ],
    insert: [
      { label: 'Frame',              shortcut: 'F',            action: /** Compute action. */ () => (window.Panel && Panel.setTool('frame'))     },
      { label: 'Rectangle',          shortcut: 'R',            action: /** Compute action. */ () => (window.Panel && Panel.setTool('rect'))      },
      { label: 'Ellipse',            shortcut: 'O',            action: /** Compute action. */ () => (window.Panel && Panel.setTool('ellipse'))   },
      { label: 'Text',               shortcut: 'T',            action: /** Compute action. */ () => (window.Panel && Panel.setTool('text'))      },
      { label: 'Pen',                shortcut: 'P',            action: /** Compute action. */ () => (window.Panel && Panel.setTool('pen'))       },
      { sep: true },
      { label: 'Image…',             shortcut: 'I',            action: /** Compute action. */ () => (window.Panel && Panel.setTool('image'))     },
      { label: 'Component',          shortcut: 'K',            action: /** Compute action. */ () => (window.Panel && Panel.setTool('component')) },
    ],
    arrange: [
      { label: 'Bring to front',     shortcut: 'Ctrl+]',       action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new KeyboardEvent('keydown', { key: ']', ctrlKey: true })) },
      { label: 'Bring forward',      shortcut: 'Ctrl+Alt+]',   action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new KeyboardEvent('keydown', { key: ']', ctrlKey: true, altKey: true })) },
      { label: 'Send backward',      shortcut: 'Ctrl+Alt+[',   action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new KeyboardEvent('keydown', { key: '[', ctrlKey: true, altKey: true })) },
      { label: 'Send to back',       shortcut: 'Ctrl+[',       action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new KeyboardEvent('keydown', { key: '[', ctrlKey: true })) },
      { sep: true },
      { label: 'Group',              shortcut: 'Ctrl+G',       action: /** Compute action. Returns the result of _editGroup. */ () => _editGroup()   },
      { label: 'Ungroup',            shortcut: 'Ctrl+Shift+G', action: /** Compute action. Returns the result of _editUngroup. */ () => _editUngroup() },
      { sep: true },
      { label: 'Flip horizontal',    shortcut: '',             action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new CustomEvent('more:flip', { detail: { axis: 'x' } })) },
      { label: 'Flip vertical',      shortcut: '',             action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new CustomEvent('more:flip', { detail: { axis: 'y' } })) },
    ],
    help: [
      { label: 'Keyboard shortcuts', shortcut: '?',            action: /** Compute action. Returns the result of KeyboardShortcuts.open. */ () => KeyboardShortcuts.open() },
      { label: 'AI assistant',       shortcut: '',             action: /** Compute action. */ () => {
        if (typeof LazyLoader !== 'undefined') LazyLoader.ai().then(/** Toggle assistant. */ a => a?.toggleAssistant?.());
        else if (typeof AI !== 'undefined') AI.toggleAssistant();
        else showToast('AI not available');
      }},
      { label: 'Documentation',      shortcut: '',             action: /** Compute action. Returns the result of window.open. */ () => window.open('/docs.html', '_blank') },
      { sep: true },
      { label: 'Release notes',      shortcut: '',             action: /** Compute action. Returns the result of window.open. */ () => window.open('/release-notes.html', '_blank') },
      { label: 'Report a bug',       shortcut: '',             action: /** Compute action. Returns the result of window.open. */ () => window.open('mailto:support@more.design', '_blank') },
    ],
  };

  // Edit action helpers
  let _clipboardItem = null;

  /** Compute new file. */
  async function _newFile() {
    if (!await MoreDialog.confirm('Start a new file? Unsaved changes will be lost.')) return;

    // Drop live HTML / template seeds FIRST — otherwise Preview and the
    // file title keep showing the last template after the canvas is blank.
    if (typeof SiteTruth !== 'undefined' && SiteTruth.clearDocumentSiteState) {
      SiteTruth.clearDocumentSiteState({ title: 'Untitled Project' });
    } else {
      State.set('rawPageHtml', null);
      State.set('rawPageHtmlDirty', false);
      State.set('templateBundlePages', []);
      State.set('templateNavigation', null);
      State.set('moreTemplate', null);
      State.set('fileNameFromTemplate', null);
    }

    // Reset all elements on current canvas
    Object.keys(State.peekElements()).forEach(/** Apply State.deleteElement to this entry. */ id => State.deleteElement(id));
    State.get('history').past.length   = 0;
    State.get('history').future.length = 0;
    State.setSelectedIds([]);

    // Reset pages to a single blank page
    const pagesArr = State.get('pages');
    if (pagesArr) {
      pagesArr.length = 0;
    }
    State.set('activePageId', null);
    // initPages will create Page 1 seeded from the (now empty) live canvas
    if (typeof State.initPages === 'function') State.initPages();

    // Ensure the new page does not inherit leftover HTML
    State.set('rawPageHtml', null);
    State.set('rawPageHtmlDirty', false);
    const fresh = State.getActivePage && State.getActivePage();
    if (fresh) {
      fresh.rawPageHtml = null;
      fresh.rawPageHtmlDirty = false;
    }

    State.set('fileName', 'Untitled Project');
    if (State.set) State.set('fileNameFromTemplate', null);
    const nameEl = document.getElementById('file-name');
    if (nameEl) nameEl.textContent = 'Untitled Project';

    State.markSaved();

    if (window.Pages) Pages.render();
    if (window.Canvas) {
      if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
      Canvas.renderAll();
    }
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) CanvasPreview.syncNow();

    showToast('New file');
  }

  // ── Auto-save ────────────────────────────────
  // Per-user autosave key — prevents one user's canvas from bleeding into another's session.
  /** Compute known user id. */
  function _knownUserId() {
    try {
      if (typeof ApiBridge !== 'undefined' && ApiBridge.user && ApiBridge.user.id) {
        return String(ApiBridge.user.id);
      }
      return localStorage.getItem('more_user_id') || '';
    } catch (_) {
      return '';
    }
  }

  /** Compute autosave key. */
  function _autosaveKey() {
    const uid = _knownUserId() || 'anonymous';
    return `more_autosave:${uid}`;
  }

  /** Compute boot file id. */
  function _bootFileId() {
    try {
      const m = String(location.hash || '').match(/[#&]file=([a-zA-Z0-9-]+)/);
      return m ? m[1] : null;
    } catch (_) {
      return null;
    }
  }

  /** Compute stored design file id. */
  function _storedDesignFileId() {
    try {
      const uid = _knownUserId();
      if (uid) {
        const perUser = localStorage.getItem('more_cloud_file_id:' + uid);
        if (perUser) return perUser;
      }
      return localStorage.getItem('more_cloud_file_id') || localStorage.getItem('more_current_file') || null;
    } catch (_) {
      return null;
    }
  }

  /** Compute current cloud file id. */
  function _currentCloudFileId() {
    try {
      if (typeof ApiBridge !== 'undefined' && ApiBridge.fileId) return ApiBridge.fileId;
    } catch (_) {}
    return _bootFileId() || _storedDesignFileId() || null;
  }
  // Keep a static alias for the legacy shared key so we can clean it up on user-switch.
  const AUTOSAVE_KEY_LEGACY = 'more_autosave';
  const AUTOSAVE_INTERVAL = 30000; // 30 seconds
  // localStorage is only a small sync backup now — IndexedDB is the primary store.
  const LS_MIRROR_MAX_BYTES = 4.5 * 1024 * 1024;
  const IDB_SOFT_WARN_BYTES = 25 * 1024 * 1024;
  let   _storageWarnShown = false;

  /** Build autosave doc. Returns doc. */
  function _buildAutosaveDoc() {
    const doc = (typeof State.captureDocument === 'function') ? State.captureDocument() : null;
    if (!doc) return null;
    doc.cloudFileId = _currentCloudFileId();
    doc.savedAt = new Date().toISOString();
    return doc;
  }

  /** @deprecated Prefer _buildAutosaveDoc — stringify only when mirroring to localStorage. */
  function _buildAutosavePayload() {
    const doc = _buildAutosaveDoc();
    if (!doc) return '{}';
    return JSON.stringify(doc);
  }

  /** Compute mirror autosave to local storage. Updates browser storage. */
  function _mirrorAutosaveToLocalStorage(key, data) {
    const str = typeof data === 'string' ? data : (/** Initialize the local _mirrorAutosaveToLocalStorage subtask immediately. */ function () {
      try { return JSON.stringify(data); } catch (_) { return null; }
    })();
    if (!str) return false;
    const byteSize = str.length * 2;
    // Keep any previous mirror when this payload is too big for localStorage.
    if (byteSize > LS_MIRROR_MAX_BYTES) return false;
    try {
      localStorage.setItem(key, str);
      return true;
    } catch (e) {
      if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
        try { localStorage.removeItem(key); } catch (_) {}
      }
      return false;
    }
  }

  // Check if any image elements are still large (pre-optimize leftovers) and warn once
  /** Check image sizes. */
  function _checkImageSizes() {
    if (_storageWarnShown) return;
    const elements = State.peekElements();
    const largeSrcs = Object.values(elements)
      .filter(/** Check el.type against image and select el.src and compute starts with. */ el => el.type === 'image' && el.src && el.src.startsWith('data:'))
      .map(/** Build a result with label, kb. */ el => ({ label: el.label, kb: Math.round(el.src.length * 0.75 / 1024) }))
      .filter(/** Check img.kb against 1500. */ img => img.kb > 1500);

    if (largeSrcs.length > 0) {
      _storageWarnShown = true;
      const names = largeSrcs.map(/** Build the formatted text. */ i => `${i.label} (${i.kb} KB)`).join(', ');
      showToast(`Large embedded images: ${names}`, 5000);
    }
  }

  let _restoreSettled = false;
  let _autosaveRecord = null;
  const _restoreWaiters = [];

  /** Mark restore settled. */
  function _markRestoreSettled() {
    if (_restoreSettled) return;
    _restoreSettled = true;
    const waiters = _restoreWaiters.splice(0);
    waiters.forEach(/** Apply fn to this entry. */ (fn) => {
      try { fn(_autosaveRecord); } catch (_) {}
    });
  }

  /** Compute when restored. Returns a new Promise value. */
  function whenRestored() {
    if (_restoreSettled) return Promise.resolve(_autosaveRecord);
    return new Promise(/** Connect completion and rejection for the when restored promise. */ (resolve) => _restoreWaiters.push(resolve));
  }

  /** Synchronous mirror. Hard refresh kills an in-flight IndexedDB await. */
  function _flushAutosaveSync() {
    if (!_restoreSettled || !State.get('isDirty')) return;
    let doc;
    try { doc = _buildAutosaveDoc(); } catch (_) { return; }
    if (!doc) return;
    const key = _autosaveKey();
    // IDB can take the object (structured clone). Avoid JSON.stringify on unload when possible.
    if (typeof LocalStore !== 'undefined' && LocalStore.set) {
      LocalStore.set(key, doc).catch(/** Ignore this rejected optional operation. */ () => {});
    }
    _mirrorAutosaveToLocalStorage(key, doc);
  }

  let _localSavePromise = null;
  let _localSaveRequested = false;

  /** Serialize recovery writes so a slower old write cannot replace a newer document. */
  function _autoSave() {
    if (!_restoreSettled) return Promise.resolve();
    _localSaveRequested = true;
    if (_localSavePromise) return _localSavePromise;
    _localSavePromise = (async function drainRecoveryWrites() {
      while (_localSaveRequested) {
        _localSaveRequested = false;
        await _persistRecovery();
      }
    })().finally(function releaseRecoveryQueue() { _localSavePromise = null; });
    return _localSavePromise;
  }

  /** Persist one captured revision and only acknowledge that revision after durable storage. */
  async function _persistRecovery() {
    await new Promise(function yieldBeforeCapture(resolve) { setTimeout(resolve, 0); });
    try {
      const key = _autosaveKey();
      const generation = State.getEditGeneration?.();
      const doc = _buildAutosaveDoc();
      if (!doc) return;
      let indexed = false;
      if (typeof LocalStore !== 'undefined' && LocalStore.set) {
        try {
          await LocalStore.set(key, doc);
          indexed = true;
        } catch (error) {
          console.warn('[more] IndexedDB recovery failed; trying browser mirror:', error);
        }
      }
      const mirrored = _mirrorAutosaveToLocalStorage(key, doc);
      if (!indexed && !mirrored) throw new Error('No recovery storage accepted this document');

      // Navigation or account changes invalidate acknowledgement, not the captured backup.
      if (key !== _autosaveKey() || doc.cloudFileId !== _currentCloudFileId()) return;
      _autosaveRecord = doc;
      if (generation != null && generation !== State.getEditGeneration()) {
        _localSaveRequested = true;
        return;
      }
      State.markSaved();
      // The cloud client owns cloud/conflict/offline status; a local backup cannot override it.
      if (typeof API === 'undefined' || !API.cloudSave?._enabled) setSyncState('local');
    } catch (error) {
      console.warn('[more] Recovery save failed:', error);
      showToast('Autosave failed. Export your work to avoid losing it.', 6000);
      if (typeof API === 'undefined' || !API.cloudSave?._enabled) setSyncState('error');
    }
  }

  /** Apply autosave data. */
  function _applyAutosaveData(data) {
    const hasWork = (typeof CanvasPersist !== 'undefined' && CanvasPersist.snapshotHasWork)
      ? CanvasPersist.snapshotHasWork(data)
      : !!(data && data.elements && Object.keys(data.elements).length);
    if (!hasWork) return false;

    State.loadSnapshot(data);

    if (data.fileName) {
      State.set('fileName', data.fileName);
      const nameEl = document.getElementById('file-name');
      if (nameEl) nameEl.textContent = data.fileName;
    }
    if (typeof window.resetDocumentTitleIfEmpty === 'function') {
      window.resetDocumentTitleIfEmpty();
    }

    if (data.frameWidth && data.frameHeight) {
      State.set('frameWidth',  data.frameWidth);
      State.set('frameHeight', data.frameHeight);
      if (data.framePreset) State.set('framePreset', data.framePreset);
      const frameEl = document.getElementById('canvas-frame');
      if (frameEl) {
        frameEl.style.width    = data.frameWidth  + 'px';
        frameEl.style.height   = data.frameHeight + 'px';
        frameEl.dataset.width  = data.frameWidth;
        frameEl.dataset.height = data.frameHeight;
      }
      const presetSel = document.getElementById('frame-preset');
      if (presetSel && data.framePreset) presetSel.value = data.framePreset;
    }

    if (data.tokens) State.set('tokens', data.tokens);
    if (data.brandKitId !== undefined) State.set('brandKitId', data.brandKitId || null);
    if (data.brandKitLabel !== undefined) State.set('brandKitLabel', data.brandKitLabel || '');
    if (typeof BrandKitsUI !== 'undefined') {
      if (BrandKitsUI.syncActiveFromState) BrandKitsUI.syncActiveFromState();
      if (BrandKitsUI.hydrateOnOpen && (data.brandKitId || State.get('brandKitId'))) {
        BrandKitsUI.hydrateOnOpen(data.brandKitId || State.get('brandKitId')).catch(/** Ignore this rejected optional operation. */ function () {});
      }
    }

    if (data.variables)            State.set('variables', data.variables);
    if (data.variableCollections)  State.set('variableCollections', data.variableCollections);
    if (data.textStyles)           State.set('textStyles', data.textStyles);

    const d    = data.savedAt ? new Date(data.savedAt) : null;
    const when = d && !isNaN(d) ? ` · saved ${d.toLocaleTimeString()}` : '';
    showToast('Session restored' + when);

    if (window.Pages) Pages.render();
    return true;
  }

  /** Parse autosave. */
  function _parseAutosave(raw) {
    if (!raw) return null;
    // IDB may already hold a structured-clone object — never re-stringify/parse it.
    if (typeof raw === 'object') return raw;
    try { return JSON.parse(raw); } catch (_) { return null; }
  }

  /** Read key snapshot. */
  async function _readKeySnapshot(key) {
    let fromIdb = null;
    let fromLs = null;
    if (typeof LocalStore !== 'undefined' && LocalStore.get) {
      try { fromIdb = _parseAutosave(await LocalStore.get(key)); } catch (_) {}
    }
    // Prefer IDB — skip localStorage parse when IDB already has a document (avoids double JSON.parse of MB payloads).
    if (fromIdb && (typeof CanvasPersist === 'undefined' || CanvasPersist.snapshotHasWork(fromIdb))) {
      return fromIdb;
    }
    try { fromLs = _parseAutosave(localStorage.getItem(key)); } catch (_) {}
    if (typeof CanvasPersist !== 'undefined' && CanvasPersist.pickNewer) {
      return CanvasPersist.pickNewer(fromIdb, fromLs);
    }
    return fromIdb || fromLs;
  }

  /** Compute autosave candidate keys. Returns keys. */
  function _autosaveCandidateKeys() {
    const keys = [];
    const uid = _knownUserId();
    if (uid) keys.push('more_autosave:' + uid);
    keys.push('more_autosave:anonymous');
    keys.push(AUTOSAVE_KEY_LEGACY);
    return keys;
  }

  /** Restore autosave. */
  async function _restoreAutosave() {
    try {
      const bootId = _bootFileId();
      const storedId = _storedDesignFileId();
      let best = null;
      let bestAt = -1;
      let bestKey = null;
      const keys = _autosaveCandidateKeys();
      const primary = _autosaveKey();

      // Primary key first — most refreshes only need one parse.
      const primaryData = await _readKeySnapshot(primary);
      if (primaryData) {
        const matches = (typeof CanvasPersist !== 'undefined' && CanvasPersist.autosaveMatchesOpen)
          ? CanvasPersist.autosaveMatchesOpen(primaryData, bootId, storedId)
          : true;
        if (matches) {
          best = primaryData;
          bestAt = Date.parse(primaryData.savedAt) || 0;
          bestKey = primary;
        }
      }

      for (let i = 0; i < keys.length; i++) {
        if (keys[i] === primary && bestKey === primary) continue;
        const data = await _readKeySnapshot(keys[i]);
        if (!data) continue;
        const matches = (typeof CanvasPersist !== 'undefined' && CanvasPersist.autosaveMatchesOpen)
          ? CanvasPersist.autosaveMatchesOpen(data, bootId, storedId)
          : true;
        if (!matches) continue;
        const at = Date.parse(data.savedAt) || 0;
        if (!best || at >= bestAt) {
          best = data;
          bestAt = at;
          bestKey = keys[i];
        }
      }

      if (best && !best.cloudFileId) {
        const stamp = storedId || bootId;
        if (stamp) best.cloudFileId = stamp;
      }
      _autosaveRecord = best;
      if (!best) return false;

      // Only re-stringify when migrating from a legacy/other key — not on every refresh.
      if (bestKey && bestKey !== primary) {
        try { _mirrorAutosaveToLocalStorage(primary, JSON.stringify(best)); } catch (_) {}
        if (typeof LocalStore !== 'undefined' && LocalStore.set) {
          LocalStore.set(primary, JSON.stringify(best)).catch(/** Ignore this rejected optional operation. */ function () {});
        }
      }

      // Yield so chrome can paint before the loadSnapshot clone/render.
      await new Promise(/** Connect completion and rejection for the restore autosave promise. */ function (r) { setTimeout(r, 0); });
      return _applyAutosaveData(best);
    } catch (e) {
      console.warn('[more] Restore failed:', e);
      return false;
    } finally {
      _markRestoreSettled();
    }
  }

  /** Save file. */
  function _saveFile() {
    _autoSave();
    // Also snapshot into version history (non-blocking, silent)
    if (typeof LazyLoader !== 'undefined') {
      LazyLoader.versionHistory().then(/** Capture the supplied value. */ vh => vh?.snapshot?.('Manual save', false));
    } else if (typeof VersionHistory !== 'undefined') {
      VersionHistory.snapshot('Manual save', false);
    }
    showToast('Saved to browser storage');
  }

  // ── Save as .sv (downloadable project file) ──
  /** Save as file. */
  function _saveAsFile() {
    const doc = (typeof State.captureDocument === 'function') ? State.captureDocument() : {};
    doc.savedAt = new Date().toISOString();
    const data = JSON.stringify(doc, null, 2);

    const name = (State.get('fileName') || 'untitled').replace(/\.sv$/, '');
    const blob = new Blob([data], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), {
      href: url, download: `${name}.sv`,
    });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    State.markSaved();
    showToast(`Saved ${name}.sv`);
  }

  // ── Open .sv file ─────────────────────────────
  /** Open file. */
  function _openFile() {
    const input    = document.createElement('input');
    input.type     = 'file';
    input.accept   = '.sv,application/json';
    input.style.cssText = 'position:absolute;left:-9999px;opacity:0;';
    document.body.appendChild(input);

    input.addEventListener('change', /** Handle change for input; run document.body.removeChild and FileReader. */ function () {
      const file = this.files[0];
      document.body.removeChild(input);
      if (!file) return;

      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ async function (e) {
        try {
          const data = JSON.parse(e.target.result);
          _loadFromSvData(data, file.name);
        } catch (err) {
          showToast('Could not read file — is it a valid .sv file?');
          console.error('[more] Open file error:', err);
        }
      };
      reader.readAsText(file);
    });

    input.addEventListener('cancel', /** Handle cancel for input; run document.body.contains and document.body.removeChild. */ () => {
      if (document.body.contains(input)) document.body.removeChild(input);
    });
    input.click();
  }

  /** Load from sv data. */
  async function _loadFromSvData(data, fileName) {
    if (!data || !data.elements) {
      showToast('Invalid .sv file — missing elements data');
      return;
    }

    // Confirm if there's unsaved work
    if (State.get('isDirty')) {
      if (!await MoreDialog.confirm('Open this file? Any unsaved changes will be lost.')) return;
    }

    // loadSnapshot handles both v2 (no pages) and v3 (with pages),
    // wrapping legacy saves in a single-page structure automatically.
    State.loadSnapshot(data);

    // Restore frame size for the active page
    const activePg = State.getActivePage ? State.getActivePage() : null;
    const fw = (activePg && activePg.frameWidth)  || data.frameWidth  || 1440;
    const fh = (activePg && activePg.frameHeight) || data.frameHeight || 900;
    State.set('frameWidth',  fw);
    State.set('frameHeight', fh);
    const frame = document.getElementById('canvas-frame');
    if (frame) {
      frame.style.width    = fw + 'px';
      frame.style.height   = fh + 'px';
      frame.dataset.width  = fw;
      frame.dataset.height = fh;
    }
    const presetSel = document.getElementById('frame-preset');
    if (presetSel && data.framePreset) presetSel.value = data.framePreset;

    // Restore tokens / brand (loadSnapshot already applied; keep in sync for older paths)
    if (data.tokens) State.set('tokens', data.tokens);
    if (data.brandKitId !== undefined) State.set('brandKitId', data.brandKitId || null);
    if (data.brandKitLabel !== undefined) State.set('brandKitLabel', data.brandKitLabel || '');
    if (typeof BrandKitsUI !== 'undefined') {
      if (BrandKitsUI.syncActiveFromState) BrandKitsUI.syncActiveFromState();
      if (BrandKitsUI.hydrateOnOpen && (data.brandKitId || State.get('brandKitId'))) {
        BrandKitsUI.hydrateOnOpen(data.brandKitId || State.get('brandKitId')).catch(/** Ignore this rejected optional operation. */ function () {});
      }
    }

    // Restore file name
    const name = data.fileName || fileName || 'untitled.sv';
    State.set('fileName', name);
    const nameEl = document.getElementById('file-name');
    if (nameEl) nameEl.textContent = name;
    if (typeof window.resetDocumentTitleIfEmpty === 'function') {
      window.resetDocumentTitleIfEmpty();
    }

    State.markSaved();

    // Refresh pages strip
    if (window.Pages) Pages.render();

    const pageCount = State.getPages ? State.getPages().length : 1;
    const elCount   = State.getLayerOrder().length;
    showToast(`Opened "${name}" — ${pageCount} page${pageCount !== 1 ? 's' : ''}, ${elCount} element${elCount !== 1 ? 's' : ''}`);

    // Push full state to any connected collaborators
    if (window.Sync && Sync.isActive()) Sync.pushFullState();
  }

  /** Compute edit copy. */
  function _editCopy() {
    const el = State.getSelectedElement();
    if (!el) { showToast('Nothing selected'); return; }
    _clipboardItem = JSON.parse(JSON.stringify(el));
    showToast('Copied');
  }

  /** Compute edit paste. */
  function _editPaste() {
    if (!_clipboardItem) { showToast('Nothing to paste'); return; }
    const pasted = State.addElement({
      ..._clipboardItem, id: undefined,
      x: _clipboardItem.x + 20, y: _clipboardItem.y + 20,
      label: _clipboardItem.label + ' Copy',
    });
    Canvas.selectElement(pasted.id);
    showToast('Pasted');
  }

  /** Compute edit duplicate. */
  function _editDuplicate() {
    const id = State.get('selectedElementId');
    if (!id) { showToast('Nothing selected'); return; }
    const copy = State.duplicateElement(id);
    if (copy) { Canvas.selectElement(copy.id); showToast('Duplicated'); }
  }

  /** Compute edit delete. */
  function _editDelete() {
    const id = State.get('selectedElementId');
    if (!id) { showToast('Nothing selected'); return; }
    State.deleteElement(id);
    showToast('Deleted');
  }

  /** Compute edit select all. */
  function _editSelectAll() {
    if (window.Canvas && Canvas.selectAllElements) {
      Canvas.selectAllElements();
      return;
    }
    const ids = State.getLayerOrder();
    if (ids.length === 0) { showToast('No elements on canvas'); return; }
    State.setSelectedIds(ids);
    if (window.Canvas && Canvas._syncHighlight) Canvas._syncHighlight();
    showToast(`${ids.length} element${ids.length > 1 ? 's' : ''} selected`);
  }

  /** Compute edit group. */
  function _editGroup() {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml && SiteTruth.hasLiveHtml()) {
      SiteTruth.blockFreeformTools('Group needs a freeform page — Duplicate as freeform first');
      return;
    }
    const ids = State.getSelectedIds();
    if (ids.length < 2) { showToast('Select 2+ elements to group'); return; }
    const grp = State.groupElements(ids);
    if (grp) { Canvas.renderAll(); showToast(`Grouped ${ids.length} elements`); }
  }

  /** Compute edit ungroup. */
  function _editUngroup() {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml && SiteTruth.hasLiveHtml()) {
      SiteTruth.blockFreeformTools('Ungroup needs a freeform page — Duplicate as freeform first');
      return;
    }
    const id = State.get('selectedElementId');
    const el = id && State.getElement(id);
    if (!el || el.type !== 'group') { showToast('Select a group to ungroup'); return; }
    const restored = State.ungroupElements(id);
    if (restored.length) { Canvas.renderAll(); Canvas._syncHighlight && Canvas._syncHighlight(); showToast(`Ungrouped into ${restored.length} elements`); }
  }

  /** Build menu dropdown. Returns panel. */
  function _buildMenuDropdown(menuKey, btnEl) {
    const items = MENU_DEFS[menuKey];
    if (!items) return null;

    const panel = document.createElement('ul');
    panel.className    = 'topbar-dropdown';
    panel.dataset.menu = menuKey;

    items.forEach(/** Update sep.className, li.className, li.innerHTML from items. */ item => {
      if (item.sep) {
        const sep = document.createElement('li');
        sep.className = 'dropdown-sep';
        panel.appendChild(sep);
        return;
      }
      const li = document.createElement('li');
      li.className = 'dropdown-item';
      li.innerHTML = `<span class="dropdown-label">${item.label}</span>${item.shortcut ? `<span class="dropdown-shortcut">${item.shortcut}</span>` : ''}`;
      li.addEventListener('click', /** Handle click for li; run closeAllMenus and item.action. */ () => {
        closeAllMenus();
        item.action();
      });
      panel.appendChild(li);
    });

    return panel;
  }

  /** Open menu. */
  function openMenu(menuKey, btnEl) {
    closeAllMenus();

    const panel = _buildMenuDropdown(menuKey, btnEl);
    if (!panel) return;

    const rect = btnEl.getBoundingClientRect();
    panel.style.cssText = `
      position: fixed;
      top:  ${rect.bottom + 2}px;
      left: ${rect.left}px;
      z-index: 10000;
    `;

    document.body.appendChild(panel);
    activeMenu = { key: menuKey, panel, btn: btnEl };
    btnEl.classList.add('active');
  }

  /** Close all menus. */
  function closeAllMenus() {
    if (activeMenu) {
      activeMenu.panel.remove();
      activeMenu.btn.classList.remove('active');
      activeMenu = null;
    }
  }

  /** Initialize topbar menus. */
  function initTopbarMenus() {
    document.querySelectorAll('[data-menu]').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and closeAllMenus. */ function (e) {
        e.stopPropagation();
        const key = this.dataset.menu;
        if (activeMenu && activeMenu.key === key) {
          closeAllMenus();
        } else {
          openMenu(key, this);
        }
      });
    });

    // Close menus on outside click
    document.addEventListener('click', /** Handle click for document; run closeAllMenus. */ () => closeAllMenus());

    // Close menus on Escape
    document.addEventListener('keydown', /** Handle keydown for document; run closeAllMenus. */ e => {
      if (e.key === 'Escape') closeAllMenus();
    });
  }

  // ── Topbar menu CSS (injected once) ──────────
  /** Compute inject menu styles. */
  function injectMenuStyles() {
    if (document.getElementById('topbar-menu-styles')) return;
    const style = document.createElement('style');
    style.id = 'topbar-menu-styles';
    style.textContent = `
      .topbar-dropdown {
        list-style: none;
        margin: 0;
        padding: 4px 0;
        background: #ffffff;
        border: 1px solid #E5E7EB;
        border-radius: 8px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.06);
        min-width: 220px;
        font-family: inherit;
      }
      .dropdown-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 7px 14px;
        font-size: 13px;
        color: #111827;
        cursor: pointer;
        gap: 24px;
        user-select: none;
      }
      .dropdown-item:hover {
        background: #F3F4F6;
        color: #111827;
      }
      .dropdown-label { flex: 1; }
      .dropdown-shortcut {
        font-size: 11px;
        color: #9CA3AF;
        white-space: nowrap;
      }
      .dropdown-sep {
        height: 1px;
        background: #F3F4F6;
        margin: 3px 0;
      }
    `;
    document.head.appendChild(style);
  }

  // ── Sync indicator ───────────────────────────
  /** Set sync state. */
  function setSyncState(state) {
    const dot   = document.getElementById('status-dot');
    const label = document.getElementById('status-sync-label');
    const live  = document.getElementById('live-sync');

    const cfg = {
      synced:   { text: 'Synced',    dotCls: '',        liveCls: 'synced' },
      pending:  { text: 'Unsynced', dotCls: 'syncing', liveCls: ''       },
      syncing:  { text: 'Syncing',   dotCls: 'syncing', liveCls: ''       },
      local:    { text: 'Local',     dotCls: 'syncing', liveCls: ''       },
      offline:  { text: 'Offline',   dotCls: 'syncing', liveCls: ''       },
      conflict: { text: 'Conflict',  dotCls: 'error',   liveCls: ''       },
      error:    { text: 'Error',     dotCls: 'error',   liveCls: ''       },
    }[state] || { text: 'Synced', dotCls: '', liveCls: 'synced' };

    if (dot)   { dot.className = 'status-sync-dot'; if (cfg.dotCls) dot.classList.add(cfg.dotCls); }
    if (label) { label.textContent = cfg.text; label.setAttribute('aria-live', 'polite'); }
    if (live)  { live.className = 'live-sync-indicator'; if (cfg.liveCls) live.classList.add(cfg.liveCls); }
  }

  // ── Element status bar ────────────────────────
  /** Update element status. */
  function updateElementStatus(id) {
    const info = document.getElementById('status-element-info');
    if (!info) return;
    const ids = State.getSelectedIds();
    if (ids.length > 1) {
      info.textContent = `${ids.length} elements selected`;
    } else {
      const el = State.getElement(id);
      info.textContent = el ? `${el.label} · ${el.type}` : 'Nothing selected';
    }
  }

  // ── Init ─────────────────────────────────────
  /** Initialize the supplied value. */
  function init() {
    _initModules();
    if (typeof LocalStore !== 'undefined' && LocalStore.warm) LocalStore.warm();
    // Export modal setup
    const modalButtons = {
      'btn-export':           openExportModal,
      'btn-close-export':     closeExportModal,
      'btn-cancel-export':    closeExportModal,
      'btn-confirm-export':   handleExportConfirm,
      'btn-export-zip-html':  /** Compute btn export zip html. */ () => {
        closeExportModal();
        const opts = (typeof ExportZip !== 'undefined' && ExportZip.getOptionsFromModal)
          ? ExportZip.getOptionsFromModal() : { scope: 'current', includeJS: false, includeReact: false };
        ExportZip.downloadZip('html', opts);
      },
      'btn-export-zip-react': /** Compute btn export zip react. */ () => {
        closeExportModal();
        const opts = (typeof ExportZip !== 'undefined' && ExportZip.getOptionsFromModal)
          ? ExportZip.getOptionsFromModal() : { scope: 'current', includeJS: false, includeReact: false };
        ExportZip.downloadZip('react', opts);
      },
    };

    Object.entries(modalButtons).forEach(/** Apply document.getElementById and btn.addEventListener to this entry. */ ([id, handler]) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', handler);
    });

    // Close modal on backdrop click
    if (exportModal) {
      exportModal.addEventListener('click', /** Handle click for exportModal; run closeExportModal. */ e => {
        if (e.target === exportModal) closeExportModal();
      });
    }

    // Share + preview buttons in topbar
    const shareBtn   = document.getElementById('btn-share');
    const previewBtn = document.getElementById('btn-preview');
    if (shareBtn)   shareBtn  .addEventListener('click', handleShare);
    if (previewBtn) previewBtn.addEventListener('click', /** Handle click for previewBtn; run e.preventDefault and e.stopPropagation. */ e => { e.preventDefault(); e.stopPropagation(); handlePreview(); });

    // Feedback
    const feedbackBtn = document.getElementById('btn-feedback');
    if (feedbackBtn) feedbackBtn.addEventListener('click', openFeedbackModal);

    // File chip
    initFileChip();

    // Topbar menus (File / Edit / View)
    injectMenuStyles();
    initTopbarMenus();

    // State reactivity
    State.on('selectedElementId', /** Handle selectedElementId for State; run updateElementStatus. */ id => updateElementStatus(id));

    setSyncState('synced');

    // Single shared debounce timer — prevents the isDirty listener and the
    // fallback interval from both triggering _autoSave on the same tick.
    let _dirtySaveTimer = null;
    let _lastInputAt = Date.now();
    /** Compute bump input. */
    function _bumpInput() { _lastInputAt = Date.now(); }
    document.addEventListener('pointerdown', _bumpInput, true);
    document.addEventListener('keydown', _bumpInput, true);
    document.addEventListener('wheel', _bumpInput, { capture: true, passive: true });
    document.addEventListener('input', _bumpInput, true);

    /** Schedule save. */
    function _scheduleSave() {
      if (!_restoreSettled) return;
      if (typeof Settings !== 'undefined' && Settings.get('autosave') === false) return;
      clearTimeout(_dirtySaveTimer);
      const attempt = /** Compute attempt. */ function () {
        _dirtySaveTimer = null;
        if (typeof Settings !== 'undefined' && Settings.get('autosave') === false) return;
        // Never serialize the document while the user is mid-interaction.
        if (Date.now() - _lastInputAt < 1800) {
          _dirtySaveTimer = setTimeout(attempt, 900);
          return;
        }
        const run = /** Compute run. */ function () {
          _checkImageSizes();
          _autoSave();
        };
        if (typeof requestIdleCallback === 'function') {
          requestIdleCallback(run, { timeout: 5000 });
        } else {
          setTimeout(run, 50);
        }
      };
      const delay = typeof Settings !== 'undefined' ? Number(Settings.get('autosaveInterval')) : 2500;
      _dirtySaveTimer = setTimeout(attempt, Number.isFinite(delay) ? Math.max(2500, Math.min(600000, delay)) : 2500);
    }

    State.on('isDirty', /** Handle isDirty for State; run setSyncState and setTimeout. */ dirty => {
      if (dirty) {
        if (typeof API === 'undefined' || !API.cloudSave?._enabled) setSyncState('pending');
        _scheduleSave();
      }
    });

    // Fallback interval — only fires if no debounce is already pending
    // Periodic version-history auto-snapshot (every 10 autosave cycles = ~5 min)
    let _vhAutoSnapshotTick = 0;
    setInterval(/** Defer LazyLoader.versionHistory.then and LazyLoader.versionHistory until this scheduled callback. */ () => {
      _vhAutoSnapshotTick++;
      if (_vhAutoSnapshotTick % 10 === 0) {
        if (typeof LazyLoader !== 'undefined') {
          LazyLoader.versionHistory().then(/** Capture the supplied value. */ vh => vh?.snapshot?.('Auto-save', true));
        } else if (typeof VersionHistory !== 'undefined') {
          VersionHistory.snapshot('Auto-save', true);
        }
      }
      if (State.get('isDirty') && !_dirtySaveTimer) _scheduleSave();
    }, AUTOSAVE_INTERVAL);

    // Flush in the same turn as unload. Awaiting IndexedDB here does not finish
    // on a hard refresh, so the localStorage mirror is written first.
    window.addEventListener('beforeunload', _flushAutosaveSync);
    window.addEventListener('pagehide', _flushAutosaveSync);
    document.addEventListener('visibilitychange', function saveWhenLeavingTab() {
      if (document.visibilityState === 'hidden' &&
          (typeof Settings === 'undefined' || Settings.get('saveOnSwitch') !== false)) _flushAutosaveSync();
    });

    // Ctrl+S keyboard shortcut
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and _saveFile. */ e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && !e.shiftKey) {
        e.preventDefault();
        _saveFile();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        _saveAsFile();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
        e.preventDefault();
        _openFile();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        _newFile();
      }
    });
  }

  return {
    init, showToast, setSyncState,
    openExportModal, closeExportModal,
    handlePreview,
    restoreAutosave: _restoreAutosave,
    whenRestored: whenRestored,
    autosaveRecord: /** Compute autosave record. Returns autosave record. */ () => _autosaveRecord,
  };

})()

// Expose to globalThis for cross-module access in Vite bundle
globalThis.UI = UI;
