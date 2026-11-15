/** Runtime source shipped with React exports. Geometry updates target CSS rules, never element style attributes. */
(function exposeReactExportLayout(root) {
  'use strict';
  function source() {
    return `import { useLayoutEffect, useRef } from 'react';

function findRule(selector) {
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (rule.selectorText?.split(',').map(value => value.trim()).includes(selector)) return rule;
    }
  }
  throw new Error('The exported layout stylesheet is missing.');
}

export default function useArtboardFit(pageClass) {
  const reference = useRef(null);
  useLayoutEffect(() => {
    const artboard = reference.current;
    const artboardRule = findRule('.' + pageClass + '--viewport');
    const hostRule = findRule('.' + pageClass + '-host');
    const originalArtboard = artboardRule.style.cssText;
    const originalHost = hostRule.style.cssText;
    const fit = () => {
      const view = window.visualViewport;
      const width = view?.width || document.documentElement.clientWidth;
      const height = view?.height || document.documentElement.clientHeight;
      artboardRule.style.removeProperty('transform');
      artboardRule.style.removeProperty('margin-right');
      artboardRule.style.removeProperty('margin-bottom');
      artboardRule.style.removeProperty('min-height');
      const artWidth = artboard.offsetWidth;
      let artHeight = artboard.offsetHeight;
      for (const child of artboard.children) {
        if (child.offsetWidth || child.offsetHeight) artHeight = Math.max(artHeight, child.offsetTop + child.offsetHeight);
      }
      artboardRule.style.setProperty('min-height', artHeight + 'px');
      const tall = artHeight > artWidth * 0.75;
      const inset = tall ? 0 : 24;
      let scale = tall ? Math.min(1, (width - inset) / artWidth) : Math.min(1, (width - inset) / artWidth, (height - inset) / artHeight);
      if (!Number.isFinite(scale) || scale <= 0) scale = 1;
      scale = Math.max(0.2, scale);
      artboardRule.style.setProperty('transform', scale === 1 ? 'none' : 'scale(' + scale + ')');
      artboardRule.style.setProperty('margin-right', artWidth * (scale - 1) + 'px');
      artboardRule.style.setProperty('margin-bottom', artHeight * (scale - 1) + 'px');
      const hostWidth = Math.floor(artWidth * scale), hostHeight = Math.floor(artHeight * scale);
      hostRule.style.setProperty('width', hostWidth + 'px');
      hostRule.style.setProperty('height', hostHeight + 'px');
      hostRule.style.setProperty('margin', (tall ? 0 : Math.max(0, Math.floor((height - hostHeight) / 2))) + 'px auto 0');
      document.documentElement.classList.add('more-export-document');
      document.documentElement.classList.toggle('more-export-scroll', tall);
    };
    fit();
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('scroll', fit);
    return () => {
      window.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('scroll', fit);
      artboardRule.style.cssText = originalArtboard;
      hostRule.style.cssText = originalHost;
      document.documentElement.classList.remove('more-export-document', 'more-export-scroll');
    };
  }, [pageClass]);
  return reference;
}
`;
  }
  root.ReactExportLayout = { source };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ReactExportLayout;
})(typeof globalThis !== 'undefined' ? globalThis : this);
