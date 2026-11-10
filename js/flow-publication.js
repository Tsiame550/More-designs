/* Compare editor drafts with their published automation without depending on JSONB key order. */
(function (root) {
  'use strict';
  function ordered(value) {
    if (Array.isArray(value)) return value.map(ordered);
    if (value && typeof value === 'object') return Object.fromEntries(
      Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => [key, ordered(value[key])])
    );
    return value;
  }
  /** Local durability and publication are separate: compare the actual definition and trigger settings. */
  function matches(automation, definition, settings) {
    return !!automation && automation.trigger_kind === settings.trigger_kind &&
      (settings.trigger_kind !== 'schedule' ||
        (automation.schedule_rule||settings.schedule_rule
          ? JSON.stringify(ordered(automation.schedule_rule||null)) ===
            JSON.stringify(ordered(settings.schedule_rule||null))
          : Number(automation.schedule_minutes) === Number(settings.schedule_minutes))) &&
      JSON.stringify(ordered(automation.definition)) === JSON.stringify(ordered(definition));
  }
  const api = { matches };
  root.MoreFlowPublication = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
