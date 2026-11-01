# Testing Exported Code for Developers

This guide explains how to validate that code exported from more is production-ready and works correctly in your projects.

## Quick Start

### 1. **Export Code from more**

```
1. Select element(s) on the canvas
2. Press Ctrl+E or click the Export button
3. Choose your format:
   - HTML + CSS (traditional web)
   - React (component-based)
   - Tailwind CSS (utility-first)
   - JavaScript (interactions)
4. Click "Download .zip"
```

### 2. **Validate Exported Code**

Use the validation tools:

```javascript
// In your project, import the validator
import ExportValidator from './scripts/lib/validate-exports.js';

// Validate your exports
const results = ExportValidator.validateAll({
  html: htmlContent,
  css: cssContent,
  react: reactJsxContent,
  js: jsContent,
  elements: elementDataArray
});

// Check results
if (results.html.isValid && results.react.isValid) {
  console.log('✓ All exports are production-ready!');
}
```

---

## Testing by Export Type

### HTML + CSS Export

**What to check:**
- ✅ HTML file opens in browser without errors
- ✅ Styling matches canvas design
- ✅ Responsive behavior works (resize window)
- ✅ No broken links or missing resources

**Test procedure:**

```bash
# 1. Open the HTML file in your browser
open export.html

# 2. Inspect element styles (F12)
# 3. Verify colors, spacing, typography match

# 4. Test responsiveness
# Make browser window narrower — check media queries work
```

**Validation code:**

```javascript
ExportValidator.validateHTMLExport(htmlContent, cssContent);
```

---

### React Component Export

**What to check:**
- ✅ Component imports without errors
- ✅ Component renders with no warnings
- ✅ Props are clearly documented
- ✅ Component is reusable
- ✅ TypeScript types (if applicable) are correct

**Test procedure:**

```bash
# 1. Copy exported .jsx file to your React project
cp Button.jsx src/components/

# 2. Import and use in a test file
import Button from './Button';

# 3. Render it
<Button onClick={() => alert('Clicked!')} />

# 4. Check browser console for warnings/errors
# 5. Verify styling applies correctly in your project
```

**Example React test:**

```javascript
import { render, screen } from '@testing-library/react';
import Button from './Button';

test('exported button renders', () => {
  render(<Button>Click me</Button>);
  expect(screen.getByRole('button')).toBeInTheDocument();
});
```

**Validation code:**

```javascript
ExportValidator.validateReactExport(jsxContent);
```

---

### Tailwind CSS Export

**What to check:**
- ✅ Uses only Tailwind utility classes (no inline styles)
- ✅ Responsive classes work (`md:`, `lg:`, etc.)
- ✅ Color values are valid Tailwind colors
- ✅ No redundant classes
- ✅ Hover/focus states are defined

**Test procedure:**

```bash
# 1. Add Tailwind to your project (if not already)
npm install -D tailwindcss

# 2. Create test HTML file with exported Tailwind classes
# 3. Build Tailwind CSS
npx tailwindcss -i ./input.css -o ./output.css

# 4. Open HTML in browser
# 5. Inspect DevTools to verify classes are applied
```

**Common issues:**

```javascript
// ❌ Bad - inline styles
<button style="background: blue">Button</button>

// ✅ Good - Tailwind classes
<button class="bg-blue-600 rounded-lg px-4 py-2">Button</button>
```

**Validation code:**

```javascript
ExportValidator.validateTailwindExport(htmlContent);
```

---

### JavaScript Export

**What to check:**
- ✅ No syntax errors
- ✅ Event handlers work correctly
- ✅ DOM queries target correct elements
- ✅ No browser console errors
- ✅ Works across different browsers

**Test procedure:**

```bash
# 1. Open browser DevTools (F12)
# 2. Go to Console tab
# 3. Include exported JS in HTML
<script src="export.js"></script>

# 4. Interact with elements
# 5. Check console for errors
# 6. Verify interactions work as designed
```

**Test script:**

```javascript
// Test exported JS works
const htmlWithJS = `
  <button id="myButton">Click me</button>
  <script>
    ${exportedJSCode}
  </script>
`;

// Check for syntax errors
try {
  new Function(exportedJSCode);
  console.log('✓ JS is syntactically valid');
} catch (e) {
  console.error('✗ JS syntax error:', e.message);
}
```

**Validation code:**

```javascript
ExportValidator.validateJSExport(jsContent);
```

---

## Complete Validation Checklist

### ✓ Before Using in Production

- [ ] **Syntax**: No errors when code is parsed
- [ ] **Styling**: Colors, fonts, spacing match design
- [ ] **Responsiveness**: Works on mobile, tablet, desktop
- [ ] **Performance**: No console warnings
- [ ] **Accessibility**: ARIA labels, alt text present
- [ ] **Browser Support**: Works in target browsers
- [ ] **Dependencies**: All required packages installed
- [ ] **File Paths**: All URLs and imports are correct
- [ ] **Comments**: Code is documented
- [ ] **Best Practices**: Code follows language conventions

### ✓ Common Issues and Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| Styles not applying | CSS file path incorrect | Update `<link rel="stylesheet" href="...">` |
| React component won't import | Missing default export | Check component has `export default` |
| Tailwind classes not showing | Tailwind CSS not included | Add Tailwind CDN or build from source |
| JavaScript events don't fire | Wrong selector | Update `querySelector` to match element IDs/classes |
| Mobile view looks broken | Missing viewport meta tag | Add `<meta name="viewport" content="width=device-width">` |

---

## Automated Testing

### Run Test Suite

```bash
# In more project
npm test

# This runs:
# - Syntax validation (HTML, CSS, JS, React)
# - Best practices check
# - Accessibility check
# - Performance check
```

### In Your Project

```javascript
// Import validator
const { ExportValidator } = require('./scripts/lib/validate-exports.js');

// Validate before using
const isValid = ExportValidator.validateAll({
  html: require('fs').readFileSync('export.html', 'utf8'),
  css: require('fs').readFileSync('export.css', 'utf8'),
  react: require('fs').readFileSync('Button.jsx', 'utf8'),
});

if (isValid.integration.isValid) {
  console.log('✨ Ready for production!');
} else {
  console.error('⚠️  Fix issues before deploying');
}
```

---

## Developer FAQ

<details>
<summary><strong>Q: Can I modify the exported code?</strong></summary>

**A:** Yes! The exported code is meant as a starting point. Feel free to:
- Refactor components
- Add custom styles
- Implement additional interactions
- Use as a template

Think of it like a high-quality code scaffold, not a locked artifact.
</details>

<details>
<summary><strong>Q: Do I need to install dependencies?</strong></summary>

**A:** For React exports:
```bash
# If using TypeScript interfaces or advanced features
npm install react

# For CSS modules
npm install css-loader
```

HTML/CSS exports work standalone — no dependencies needed.
</details>

<details>
<summary><strong>Q: How accurate is the exported code to my design?</strong></summary>

**A:** The exported code is **pixel-perfect** and matches your canvas design exactly — including:
- Layout (x, y, width, height)
- Colors and gradients
- Typography
- Shadows and effects
- Responsive breakpoints

All values are directly from your design file.
</details>

<details>
<summary><strong>Q: Can I regenerate code if I change my design?</strong></summary>

**A:** Yes! Make changes in more and export again. The new code will reflect all updates. Keep exported files in version control to track design changes.
</details>

<details>
<summary><strong>Q: What if the exported code has issues?</strong></summary>

**A:** Use the validation tools to identify problems:

```javascript
// Get detailed issues
const result = ExportValidator.validateHTMLExport(html, css);

// Check common problems
ExportValidator.commonIssues.checkForBrokenLinks(html);
ExportValidator.commonIssues.checkForAccessibility(html);
ExportValidator.commonIssues.checkForPerformance(html);
```

Report issues with:
- The exported code content
- Your more version
- Expected vs actual result
</details>

---

## Next Steps

1. **Export your first component** from more
2. **Run validation tools** to ensure quality
3. **Integrate into your project** following the format-specific guide
4. **Test in your target browsers** and devices
5. **Deploy with confidence!**

## Support

For help with:
- **more exports**: Check the export modal settings
- **Code quality**: Run the validation suite
- **Integration**: See format-specific examples above
- **Bugs**: Report with exported code sample and error message

---

**Happy coding! 🚀**
