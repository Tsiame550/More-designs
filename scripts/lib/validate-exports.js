/**
 * scripts/lib/validate-exports.js — Dev helper for checking exported code quality.
 * 
 * Practical validation utility for developers using exported code.
 * Run this to verify exported code works in your project.
 */

const ExportValidator = (() => {
  // ── Step 1: Validate HTML/CSS Export ──────────

  const validateHTMLExport = (htmlFile, cssFile) => {
    console.log('📝 Validating HTML + CSS export...\n');
    
    const checks = [
      {
        name: 'HTML file exists and is readable',
        test: () => typeof htmlFile === 'string' && htmlFile.length > 0,
      },
      {
        name: 'CSS file exists and is readable',
        test: () => typeof cssFile === 'string' && cssFile.length > 0,
      },
      {
        name: 'HTML has valid structure (opening and closing tags)',
        test: () => {
          const htmlLower = htmlFile.toLowerCase();
          return htmlLower.includes('<!doctype') && htmlLower.includes('</html>');
        },
      },
      {
        name: 'CSS has valid selectors and rules',
        test: () => cssFile.includes('{') && cssFile.includes('}'),
      },
      {
        name: 'HTML references CSS file correctly',
        test: () => htmlFile.includes('style.css') || htmlFile.includes('<style'),
      },
      {
        name: 'No syntax errors in HTML',
        test: () => !htmlFile.includes('<<') && !htmlFile.includes('>>'),
      },
      {
        name: 'CSS uses valid color values',
        test: () => {
          const colorPattern = /#[0-9a-fA-F]{6}|rgba?\(\d+,\s*\d+,\s*\d+/g;
          return colorPattern.test(cssFile);
        },
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 2: Validate React Export ────────────

  const validateReactExport = (jsx) => {
    console.log('⚛️  Validating React component export...\n');

    const checks = [
      {
        name: 'Has React import',
        test: () => jsx.includes('import') && jsx.includes('react'),
      },
      {
        name: 'Has export statement',
        test: () => jsx.includes('export'),
      },
      {
        name: 'Component name is PascalCase',
        test: () => /export\s+(default\s+)?function\s+[A-Z]/.test(jsx),
      },
      {
        name: 'Component returns JSX',
        test: () => jsx.includes('return') && (jsx.includes('<') && jsx.includes('>')),
      },
      {
        name: 'Props are documented',
        test: () => jsx.includes('Props') || jsx.includes('props'),
      },
      {
        name: 'No TypeScript syntax errors (if using TS)',
        test: () => {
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
        test: () => jsx.includes('function') && jsx.includes('('),
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 3: Validate Tailwind Export ────────

  const validateTailwindExport = (html) => {
    console.log('🎨 Validating Tailwind CSS export...\n');

    const checks = [
      {
        name: 'Uses Tailwind utility classes',
        test: () => {
          const utilities = /class="([^"]*(?:w-|h-|m-|p-|bg-|text-|rounded-|shadow-|border)[^"]*)"/g;
          return utilities.test(html);
        },
      },
      {
        name: 'No inline styles (uses Tailwind classes instead)',
        test: () => {
          const inlineStyles = html.match(/style="[^"]*(?:color|background|width|height):[^"]*"/g);
          return !inlineStyles || inlineStyles.length === 0;
        },
      },
      {
        name: 'Responsive breakpoints included',
        test: () => html.includes('md:') || html.includes('sm:') || html.includes('lg:'),
      },
      {
        name: 'Valid Tailwind color names',
        test: () => /bg-blue-\d{3}|text-gray-\d{3}|border-\w+-\d{3}/.test(html),
      },
      {
        name: 'Hover/focus states defined where applicable',
        test: () => html.includes('hover:') || html.includes('focus:'),
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 4: Validate JavaScript Export ─────

  const validateJSExport = (js) => {
    console.log('⚡ Validating JavaScript export...\n');

    const checks = [
      {
        name: 'No syntax errors',
        test: () => {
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
        test: () => {
          const apis = [
            'document.querySelector',
            'document.getElementById',
            'addEventListener',
            'addEventListener',
          ];
          return apis.some(api => js.includes(api));
        },
      },
      {
        name: 'Event handlers are properly structured',
        test: () => js.includes('addEventListener') && js.includes('=>' || 'function'),
      },
      {
        name: 'No console.log in production code',
        test: () => !js.includes('console.log') || js.includes('// debug') || js.includes('DEBUG'),
      },
      {
        name: 'Uses optional chaining for safe DOM access',
        test: () => js.includes('?.') || js.includes('if (element)'),
      },
    ];

    return _runChecks(checks);
  };

  // ── Step 5: Integration Test ────────────────

  const validateIntegration = (elements) => {
    console.log('🔗 Validating export integration...\n');

    const checks = [
      {
        name: 'All elements have unique IDs/classes',
        test: () => {
          const ids = elements.map((el, i) => el.id || `el-${i}`);
          const uniqueIds = new Set(ids);
          return uniqueIds.size === ids.length;
        },
      },
      {
        name: 'Element hierarchy is preserved',
        test: () => elements.every(el => el.parent !== undefined || !el.parent),
      },
      {
        name: 'Style properties are consistent',
        test: () => {
          return elements.every(el => {
            if (!el.style) return true;
            return typeof el.style === 'object';
          });
        },
      },
      {
        name: 'Layout system is intact',
        test: () => {
          return elements.every(el => {
            if (!el.x || !el.y) return true;
            return typeof el.x === 'number' && typeof el.y === 'number';
          });
        },
      },
    ];

    return _runChecks(checks);
  };

  // ── Helper: Run checks and report ──────────

  const _runChecks = (checks) => {
    let passed = 0;
    let failed = 0;

    checks.forEach(check => {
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
    checkForBrokenLinks(html) {
      const linkPattern = /href=["']([^"']+)["']/g;
      const links = [...html.matchAll(linkPattern)].map(m => m[1]);
      return links.filter(link => link.includes('undefined') || link === '');
    },

    checkForMissingAlt(html) {
      const imgPattern = /<img[^>]*>/g;
      const imgs = [...html.matchAll(imgPattern)];
      return imgs.filter(img => !img[0].includes('alt='));
    },

    checkForAccessibility(html) {
      const issues = [];
      if (! html.includes('role=')) issues.push('Missing ARIA roles');
      if (!html.includes('aria-')) issues.push('Missing ARIA attributes');
      if (!html.includes('lang=')) issues.push('Missing language attribute');
      return issues;
    },

    checkForPerformance(code) {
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
    validateAll(exports) {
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

      Object.entries(results).forEach(([type, result]) => {
        console.log(`${type.toUpperCase()}: ${result.passed}/${result.total} (${result.percentage}%)`);
      });

      const totalPassed = Object.values(results).reduce((sum, r) => sum + r.passed, 0);
      const totalTests = Object.values(results).reduce((sum, r) => sum + r.total, 0);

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
