/**
 * icons.js — more design tool
 * Initializes Lucide icon library.
 * All icons are rendered from <i data-lucide="..."> elements.
 */

(function initIcons() {
  if (typeof lucide === 'undefined') {
    console.warn('[more] Lucide icon library not loaded.');
    return;
  }

  lucide.createIcons();

  // Re-render icons after dynamic DOM changes
  // Usage: Icons.refresh() after inserting new HTML with data-lucide attributes
  window.Icons = {
    refresh() {
      lucide.createIcons();
    }
  };
})();