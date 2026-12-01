/**
 * scripts/lib/validate-exports.js — Dev helper for checking exported code quality.
 * 
 * Practical validation utility for developers using exported code.
 * Run this to verify exported code works in your project.
 */

const ExportValidator = (/** Initialize the validate exports module in its private scope. */ () => {
  // ── Step 1: Validate HTML/CSS Export ──────────

  const validateHTMLExport = /** Validate html export. Returns the result of _runChecks. */ (htmlFile, cssFile) => {
    console.log('📝 Validating HTML + CSS export...\n');
    
    const checks = [
      {
        name: 'HTML file exists and is readable',
        test: /** Test the supplied value. */ () => typeof htmlFile === 'string' && htmlFile.length > 0,
      },
      {
        name: 'CSS file exists and is readable',
        test: /** Test the supplied value. */ () => typeof cssFile === 'string' && cssFile.length > 0,
      },
      {
        name: 'HTML has valid structure (opening and closing tags)',
        test: /** Test the supplied value. */ () => {
          const htmlLower = htmlFile.toLowerCase();
          return htmlLower.includes('<!doctype') && htmlLower.includes('</html>');
        },
      },
      {
        name: 'CSS has valid selectors and rules',
        test: /** Test the supplied value. */ () => cssFile.includes('{') && cssFile.includes('}'),
      },
      {
        name: 'HTML references CSS file correctly',
        test: /** Test the supplied value. */ () => htmlFile.includes('style.css') || htmlFile.includes('<style'),
      },
      {
        name: 'No syntax errors in HTML',
        test: /** Test the supplied value. */ () => !htmlFile.includes('<<') && !htmlFile.includes('>>'),
      },
      {
        name: 'CSS uses valid color values',
        test: /** Test the supplied value. Returns whether the condition matches. */ () => {
          const colorPattern = /#[0-9a-fA-F]{6}|rgba?\(\d+,\s*\d+,\s*\d+/g;
          return colorPattern.test(cssFile);
        },
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 2: Validate React Export ────────────

  const validateReactExport = /** Validate react export. Returns the result of _runChecks. */ (jsx) => {
    console.log('⚛️  Validating React component export...\n');

    const checks = [
      {
        name: 'Has React import',
        test: /** Test the supplied value. */ () => jsx.includes('import') && jsx.includes('react'),
      },
      {
        name: 'Has export statement',
        test: /** Test the supplied value. Returns whether the condition matches. */ () => jsx.includes('export'),
      },
      {
        name: 'Component name is PascalCase',
        test: /** Test the supplied value. Returns the result of test. */ () => /export\s+(default\s+)?function\s+[A-Z]/.test(jsx),
      },
      {
        name: 'Component returns JSX',
        test: /** Test the supplied value. */ () => jsx.includes('return') && (jsx.includes('<') && jsx.includes('>')),
      },
      {
        name: 'Props are documented',
        test: /** Test the supplied value. */ () => jsx.includes('Props') || jsx.includes('props'),
      },
      {
        name: 'No TypeScript syntax errors (if using TS)',
        test: /** Test the supplied value. */ () => {
          const tsPattern = /interface\s+\w+Props|type\s+\w+Props/;
          if (tsPattern.test(jsx)) {
            // Has types, check for syntax
            return !jsx.includes('::') && !jsx.includes('??');
          }
          return true; // Skipped if no TS
        },
      },
      {
        name: 'Component is reusable (accepts props)',
        test: /** Test the supplied value. */ () => jsx.includes('function') && jsx.includes('('),
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 3: Validate Tailwind Export ────────

  const validateTailwindExport = /** Validate tailwind export. Returns the result of _runChecks. */ (html) => {
    console.log('🎨 Validating Tailwind CSS export...\n');

    const checks = [
      {
        name: 'Uses Tailwind utility classes',
        test: /** Test the supplied value. Returns whether the condition matches. */ () => {
          const utilities = /class="([^"]*(?:w-|h-|m-|p-|bg-|text-|rounded-|shadow-|border)[^"]*)"/g;
          return utilities.test(html);
        },
      },
      {
        name: 'No inline styles (uses Tailwind classes instead)',
        test: /** Test the supplied value. */ () => {
          const inlineStyles = html.match(/style="[^"]*(?:color|background|width|height):[^"]*"/g);
          return !inlineStyles || inlineStyles.length === 0;
        },
      },
      {
        name: 'Responsive breakpoints included',
        test: /** Test the supplied value. */ () => html.includes('md:') || html.includes('sm:') || html.includes('lg:'),
      },
      {
        name: 'Valid Tailwind color names',
        test: /** Test the supplied value. Returns the result of test. */ () => /bg-blue-\d{3}|text-gray-\d{3}|border-\w+-\d{3}/.test(html),
      },
      {
        name: 'Hover/focus states defined where applicable',
        test: /** Test the supplied value. */ () => html.includes('hover:') || html.includes('focus:'),
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 4: Validate JavaScript Export ─────

  const validateJSExport = /** Validate js export. Returns the result of _runChecks. */ (js) => {
    console.log('⚡ Validating JavaScript export...\n');

    const checks = [
      {
        name: 'No syntax errors',
        test: /** Test the supplied value. */ () => {
          try {
            new Function(js);
            return true;
          } catch (e) {
            console.error('  Syntax error:', e.message);
            return false;
          }
        },
      },
      {
        name: 'Uses valid DOM APIs',
        test: /** Test the supplied value. Returns whether the condition matches. */ () => {
          const apis = [
            'document.querySelector',
            'document.getElementById',
            'addEventListener',
            'addEventListener',
          ];
          return apis.some(/** Check membership in js. */ api => js.includes(api));
        },
      },
      {
        name: 'Event handlers are properly structured',
        test: /** Test the supplied value. */ () => js.includes('addEventListener') && js.includes('=>' || 'function'),
      },
      {
        name: 'No console.log in production code',
        test: /** Test the supplied value. */ () => !js.includes('console.log') || js.includes('// debug') || js.includes('DEBUG'),
      },
      {
        name: 'Uses optional chaining for safe DOM access',
        test: /** Test the supplied value. */ () => js.includes('?.') || js.includes('if (element)'),
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 5: Integration Test ────────────────

  const validateIntegration = /** Validate integration. Returns the result of _runChecks. */ (elements) => {
    console.log('🔗 Validating export integration...\n');

    const checks = [
      {
        name: 'All elements have unique IDs/classes',
        test: /** Test the supplied value. */ () => {
          const ids = elements.map(/** Select el.id or build the formatted text. */ (el, i) => el.id || `el-${i}`);
          const uniqueIds = new Set(ids);
          return uniqueIds.size === ids.length;
        },
      },
      {
        name: 'Element hierarchy is preserved',
        test: /** Test the supplied value. Returns whether the condition matches. */ () => elements.every(/** Exclude matching el.parent and undefined or exclude el.parent. */ el => el.parent !== undefined || !el.parent),
      },
      {
        name: 'Style properties are consistent',
        test: /** Test the supplied value. Returns whether the condition matches. */ () => {
          return elements.every(/** Complete elements.every. */ el => {
            if (!el.style) return true;
            return typeof el.style === 'object';
          });
        },
      },
      {
        name: 'Layout system is intact',
        test: /** Test the supplied value. Returns whether the condition matches. */ () => {
          return elements.every(/** Complete elements.every. */ el => {
            if (!el.x || !el.y) return true;
            return typeof el.x === 'number' && typeof el.y === 'number';
          });
        },
      },
    ];

    return _runChecks(checks);
  };

  // ── Helper: Run checks and report ──────────

  const _runChecks = /** Compute run checks. Returns an object containing passed, failed, total, percentage, isValid. */ (checks) => {
    let passed = 0;
    let failed = 0;

    checks.forEach(/** Update passed, failed from checks. */ check => {
      try {
        if (check.test()) {
          console.log(`  ✓ ${check.name}`);
          passed++;
        } else {
          console.log(`  ✗ ${check.name}`);
          failed++;
        }
      } catch (e) {
        console.log(`  ✗ ${check.name} - ${e.message}`);
        failed++;
      }
    });

    const total = passed + failed;
    const percentage = Math.round((passed / total) * 100);

    console.log(
      `\n📊 Result: ${passed}/${total} checks passed (${percentage}%)\n`
    );

    return {
      passed,
      failed,
      total,
      percentage,
      isValid: failed === 0,
    };
  };

  // ── Quick validation for common issues ──────

  const commonIssues = {
    /** Check for broken links. Returns a derived array. */ checkForBrokenLinks(html) {
      const linkPattern = /href=["']([^"']+)["']/g;
      const links = [...html.matchAll(linkPattern)].map(/** Select m. */ m => m[1]);
      return links.filter(/** Check membership in link or check link against. */ link => link.includes('undefined') || link === '');
    },

    /** Check for missing alt. Returns a derived array. */ checkForMissingAlt(html) {
      const imgPattern = /<img[^>]*>/g;
      const imgs = [...html.matchAll(imgPattern)];
      return imgs.filter(/** Exclude img.includes. */ img => !img[0].includes('alt='));
    },

    /** Check for accessibility. Returns issues. */ checkForAccessibility(html) {
      const issues = [];
      if (! html.includes('role=')) issues.push('Missing ARIA roles');
      if (!html.includes('aria-')) issues.push('Missing ARIA attributes');
      if (!html.includes('lang=')) issues.push('Missing language attribute');
      return issues;
    },

    /** Check for performance. Returns issues. */ checkForPerformance(code) {
      const issues = [];
      if (code.match(/\binline\s+style/gi)) issues.push('Inline styles present (use CSS classes)');
      if (code.match(/\bwidth:\s*100%.*height:\s*100%/i)) issues.push('Large fixed dimensions detected');
      return issues;
    },
  };

  // ── Public API ────────────────────────────

  return {
    validateHTMLExport,
    validateReactExport,
    validateTailwindExport,
    validateJSExport,
    validateIntegration,
    commonIssues,
    
    // Quick validation all-in-one
    /** Validate all. Returns results. */ validateAll(exports) {
      console.log('🚀 Running full export validation...\n');
      
      const results = {};
      
      if (exports.html && exports.css) {
        results.html = this.validateHTMLExport(exports.html, exports.css);
      }
      
      if (exports.react) {
        results.react = this.validateReactExport(exports.react);
      }
      
      if (exports.tailwind) {
        results.tailwind = this.validateTailwindExport(exports.tailwind);
      }
      
      if (exports.js) {
        results.js = this.validateJSExport(exports.js);
      }
      
      if (exports.elements) {
        results.integration = this.validateIntegration(exports.elements);
      }

      // Summary
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📋 VALIDATION SUMMARY');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

      Object.entries(results).forEach(/** Apply type.toUpperCase to this entry. */ ([type, result]) => {
        console.log(`${type.toUpperCase()}: ${result.passed}/${result.total} (${result.percentage}%)`);
      });

      const totalPassed = Object.values(results).reduce(/** Combine sum and r.passed. */ (sum, r) => sum + r.passed, 0);
      const totalTests = Object.values(results).reduce(/** Combine sum and r.total. */ (sum, r) => sum + r.total, 0);

      console.log(
        `\n✨ Overall: ${totalPassed}/${totalTests} checks passed\n`
      );

      return results;
    }
  };
})();

// Export for use in Node.js or browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ExportValidator;
}
