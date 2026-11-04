/** i18n.js — Minimal locale hook (full translations later) */
const I18n = (/** Initialize the i18n module in its private scope. */ function () {
  const STRINGS = {
    en: {
      settings: 'Settings',
      billing: 'Billing',
      trash: 'Trash',
      templates: 'Templates',
      save: 'Save',
      cancel: 'Cancel',
    },
    es: {
      settings: 'Ajustes',
      billing: 'Facturación',
      trash: 'Papelera',
      templates: 'Plantillas',
      save: 'Guardar',
      cancel: 'Cancelar',
    },
  };

  /** Compute locale. */
  function locale() {
    return localStorage.getItem('more_locale') || document.documentElement.lang || 'en';
  }

  /** Compute t. */
  function t(key) {
    const loc = locale();
    return (STRINGS[loc] && STRINGS[loc][key]) || STRINGS.en[key] || key;
  }

  /** Set locale. Updates browser storage. */
  function setLocale(loc) {
    if (!STRINGS[loc]) return;
    localStorage.setItem('more_locale', loc);
    document.documentElement.lang = loc;
  }

  /** Apply settings select. */
  function applySettingsSelect() {
    const sel = document.getElementById('s-language') || document.getElementById('s-locale');
    if (!sel) return;
    const loc = locale();
    const match = [...sel.options].find(/** Match o.value to loc or compute starts with. */ o => o.value === loc || o.value.startsWith(loc + '-'));
    if (match) sel.value = match.value;
    else if (loc === 'en') sel.value = 'en-US';
  }

  /** Convert from settings language. Returns the value selected by the condition. */
  function fromSettingsLanguage(val) {
    if (!val) return 'en';
    const base = String(val).split('-')[0].toLowerCase();
    return STRINGS[base] ? base : 'en';
  }

  return { t, setLocale, locale, applySettingsSelect, fromSettingsLanguage, STRINGS };
})();

globalThis.I18n = I18n;
