/** Stylesheet-backed state for exported HTML and embedded previews. */
(function exposeExportStyleRuntime(root) {
  "use strict";

  function install(target) {
    if (target.MoreExportStyles) return target.MoreExportStyles;
    const document = target.document;
    const marker = document.querySelector("[data-more-style-runtime]");
    let sheet;
    if (marker) {
      sheet = marker.sheet;
      if (!sheet)
        throw new Error("The exported runtime stylesheet could not load.");
    } else {
      // Editor previews can have no linked assets. Constructed CSS is still a
      // stylesheet; it does not add style attributes or style tags to the DOM.
      sheet = new target.CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
    const entries = new WeakMap();
    let sequence = 0;

    function rules() {
      const result = [];
      function visit(list) {
        for (const rule of list) {
          if (rule.selectorText && rule.style) result.push(rule);
          else if (rule.cssRules) visit(rule.cssRules);
        }
      }
      for (const stylesheet of [
        ...document.styleSheets,
        ...document.adoptedStyleSheets,
      ]) {
        if (stylesheet === sheet) continue;
        try {
          visit(stylesheet.cssRules);
        } catch {
          /* Cross-origin font sheets are not owned here. */
        }
      }
      return result;
    }

    function forElement(element) {
      if (!element || element.ownerDocument !== document)
        throw new Error("Use the element’s own document for exported styles.");
      const existing = entries.get(element);
      if (existing) return existing.rule.style;
      const available = rules();
      const initial = available.filter(
        (rule) =>
          rule.selectorText.includes(":not(.more-export-style-owned)") &&
          element.matches(rule.selectorText),
      );
      let priority = 1;
      for (const rule of available)
        priority = Math.max(
          priority,
          (rule.selectorText.match(/#/g) || []).length + 1,
        );
      let className;
      do {
        className = "more-runtime-" + ++sequence;
      } while (document.querySelector("." + className));
      const guard =
        ":not(" +
        Array.from(
          { length: Math.max(2, priority) },
          (_, index) => "#more-runtime-priority-" + index,
        ).join("") +
        ")";
      const index = sheet.insertRule(
        "." + className + guard + " {}",
        sheet.cssRules.length,
      );
      const rule = sheet.cssRules[index];
      for (const original of initial) {
        for (const property of original.style)
          rule.style.setProperty(
            property,
            original.style.getPropertyValue(property),
            original.style.getPropertyPriority(property),
          );
      }
      const inline = element.getAttribute("style");
      if (inline) rule.style.cssText = inline;
      element.removeAttribute("style");
      element.classList.add(className, "more-export-style-owned");
      entries.set(element, { rule, className });
      return rule.style;
    }

    function release(element) {
      const entry = entries.get(element);
      if (!entry) return;
      const index = Array.from(sheet.cssRules).indexOf(entry.rule);
      if (index >= 0) sheet.deleteRule(index);
      element.classList.remove(entry.className, "more-export-style-owned");
      entries.delete(element);
    }

    const api = { forElement, release };
    target.MoreExportStyles = api;
    return api;
  }

  const api = {
    install,
    source: () => "(" + install.toString() + ")(window);",
  };
  root.ExportStyleRuntime = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
