/**
 * htmlToCanvas.js — Convert template HTML (or JSON) to more canvas payload
 */

'use strict';

const { v4: uuidv4 } = require('uuid');

/** Generate id. */
function _genId() {
  return 'el-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

/** Compute strip tags. Returns the result of String.replace.replace.trim. */
function _stripTags(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Parse style. Returns out. */
function _parseStyle(styleStr) {
  const out = {};
  String(styleStr || '').split(';').forEach(/** Update out.k from String.split. */ part => {
    const i = part.indexOf(':');
    if (i < 0) return;
    const k = part.slice(0, i).trim().toLowerCase();
    const v = part.slice(i + 1).trim();
    if (k && v) out[k] = v;
  });
  return out;
}

/**
 * Lightweight HTML → elements map (server-safe, no DOM)
 */
function htmlToElements(html) {
  const elements = {};
  const layerOrder = [];
  let yOff = 32;
  const blockRe = /<(h[1-6]|p|button|a|img|section|div|header|main|footer|article|nav|li)[^>]*>([\s\S]*?)<\/\1>|<img[^>]*\/?>/gi;
  let m;
  while ((m = blockRe.exec(html)) !== null) {
    const full = m[0];
    const tag = (m[1] || 'img').toLowerCase();
    const inner = m[2] || '';
    const id = _genId();
    const attr = /** Compute attr. Returns the value selected by the condition. */ (name) => {
      const r = new RegExp(name + '=["\']([^"\']*)["\']', 'i').exec(full);
      return r ? r[1] : '';
    };
    const style = _parseStyle(attr('style'));
    const x = 48;
    const y = yOff;

    if (tag === 'img') {
      elements[id] = {
        id, type: 'image', label: attr('alt') || 'Image',
        x, y, width: 320, height: 200,
        src: attr('src') || '', fill: '#E5E7EB', alt: attr('alt') || '',
      };
      yOff += 220;
    } else {
      const text = _stripTags(inner);
      const isHeading = /^h[1-6]$/.test(tag);
      if (text) {
        const fs = isHeading
          ? { h1: 36, h2: 28, h3: 22, h4: 18, h5: 16, h6: 14 }[tag] || 16
          : parseFloat(style['font-size']) || 15;
        elements[id] = {
          id, type: 'text', label: text.slice(0, 28) || tag,
          x, y, width: Math.min(520, Math.max(120, text.length * (fs * 0.5))), height: 'auto',
          text, fontSize: fs, fontWeight: isHeading ? 700 : 400,
          textColor: style.color || '#111827', fill: 'transparent',
        };
        yOff += Math.max(44, fs * 2);
      } else {
        const h = 80 + Math.min(120, (_stripTags(full).length || 0));
        elements[id] = {
          id, type: ['section', 'main', 'header', 'footer', 'nav', 'article'].includes(tag) ? 'frame' : 'rect',
          label: attr('class')?.split(' ')[0] || tag,
          x, y, width: 400, height: h,
          fill: style['background-color'] || style.background || '#F3F4F6',
          borderRadius: parseFloat(style['border-radius']) || 8,
        };
        yOff += h + 20;
      }
    }
    layerOrder.push(id);
  }

  if (!layerOrder.length) {
    const id = _genId();
    elements[id] = {
      id, type: 'text', label: 'Template',
      x: 48, y: 48, width: 400, height: 'auto',
      text: 'Imported template', fontSize: 24, fontWeight: 600, textColor: '#111827', fill: 'transparent',
    };
    layerOrder.push(id);
  }

  return { elements, layerOrder };
}

/** Compute html to canvas data. Returns an object containing version, elements, layerOrder, pages, activePageId. */
function htmlToCanvasData(htmlOrJson) {
  const raw = String(htmlOrJson || '').trim();
  if (!raw) {
    return {
      version: 1,
      elements: {},
      layerOrder: [],
      pages: [{ id: uuidv4(), name: 'Page 1', elements: {}, layerOrder: [], frameWidth: 1440, frameHeight: 900 }],
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.pages)) return parsed;
    if (parsed && parsed.elements) {
      const pageId = uuidv4();
      return {
        version: parsed.version || 1,
        elements: parsed.elements,
        layerOrder: parsed.layerOrder || Object.keys(parsed.elements),
        pages: parsed.pages || [{
          id: pageId, name: 'Page 1',
          elements: parsed.elements,
          layerOrder: parsed.layerOrder || Object.keys(parsed.elements),
          frameWidth: 1440, frameHeight: 900,
        }],
        activePageId: parsed.activePageId || pageId,
      };
    }
  } catch (_) { /* HTML */ }

  const { elements, layerOrder } = htmlToElements(raw);
  const pageId = uuidv4();
  return {
    version: 1,
    elements,
    layerOrder,
    pages: [{
      id: pageId, name: 'Page 1', elements, layerOrder,
      frameWidth: 1440, frameHeight: 900,
    }],
    activePageId: pageId,
  };
}

/**
 * Build canvas payload when creating a file from a template.
 * Multi-page JSON bundles and HTML templates defer layout import to the client.
 */
function canvasFromTemplateCode(code) {
  const raw = String(code || '').trim();
  if (!raw) return htmlToCanvasData('');

  try {
    const parsed = JSON.parse(raw);
    if (parsed && !(parsed.moreTemplate >= 2) && parsed.saviorTemplate >= 2) {
      parsed.moreTemplate = parsed.saviorTemplate;
    }
    if (parsed && parsed.moreTemplate >= 2 && Array.isArray(parsed.pages)) {
      return parsed;
    }
  } catch (_) { /* HTML or other */ }

  const isHtml = /^<!DOCTYPE/i.test(raw) || /^<html/i.test(raw) || /<body[\s>]/i.test(raw);
  if (isHtml) {
    const pageId = uuidv4();
    return {
      version: 3,
      morePendingTemplateHtml: raw,
      elements: {},
      layerOrder: [],
      pages: [{
        id: pageId,
        name: 'Page 1',
        elements: {},
        layerOrder: [],
        frameWidth: 1440,
        frameHeight: 900,
        framePreset: '1440x900',
        rawPageHtml: null,
        rawPageHtmlDirty: false,
      }],
      activePageId: pageId,
    };
  }

  return htmlToCanvasData(raw);
}

module.exports = { htmlToCanvasData, htmlToElements, canvasFromTemplateCode };
