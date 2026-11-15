'use strict';
const assert = require('node:assert/strict'),
  fs = require('fs'),
  path = require('path'),
  os = require('os'),
  http = require('http'),
  { spawnSync } = require('child_process'),
  AdmZip = require('adm-zip'),
  { parse } = require('@babel/parser'),
  { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'),
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'more-react-export-')),
  archive = path.join(directory, 'site.zip'),
  project = path.join(directory, 'project');
function command(binary, args, cwd, env = {}) {
  const result = spawnSync(binary, args, {
    cwd,
    env: { ...process.env, ...env },
    encoding: 'utf8',
    timeout: 180000,
    maxBuffer: 8 * 1024 * 1024,
    shell: process.platform === 'win32' && binary === 'npm',
  });
  if (result.status !== 0)
    throw new Error((result.stdout || '') + (result.stderr || '') + (result.error || ''));
  return result.stdout;
}
(async () => {
  let browser, server;
  try {
    command(process.execPath, ['scripts/test-webworks-shell.js'], root, {
      WEBWORKS_REACT_EXPORT_ONLY: '1',
      WEBWORKS_REACT_ZIP_PATH: archive,
    });
    const zip = new AdmZip(archive);
    const supplement = new AdmZip(archive + '.supplement.zip');
    for (const file of ['react/package.json', 'react/src/main.jsx', 'react/src/useArtboardFit.js', 'react/tsconfig.json']) assert(supplement.getEntry(file), 'Supplemental React project missing ' + file);
    zip.extractAllTo(project, true);
    for (const entry of zip
      .getEntries()
      .filter((entry) => /\.(?:tsx|jsx)$/.test(entry.entryName))) {
      const code = zip.readAsText(entry),
        ast = parse(code, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
      function visit(node) {
        if (!node || typeof node !== 'object') return;
        if (node.type === 'JSXAttribute')
          assert.notEqual(node.name.name, 'style', entry.entryName + ' contains inline styling');
        for (const value of Object.values(node)) {
          if (Array.isArray(value)) value.forEach(visit);
          else if (value && typeof value === 'object') visit(value);
        }
      }
      visit(ast);
      assert(!code.includes('const styles ='));
    }
    const pages = JSON.parse(zip.readAsText('meta/project.json')).pages;
    assert.equal(pages.length, 3);
    assert.equal(new Set(pages.map((page) => page.component)).size, 3);
    assert(zip.getEntries().some((entry) => /^assets\/.*\.svg$/.test(entry.entryName)));
    command(
      'npm',
      [
        'install',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--cache',
        path.join(os.tmpdir(), 'more-export-test-npm-cache'),
      ],
      project,
    );
    command('npm', ['run', 'build'], project);
    const reference = fs.readFileSync(archive + '.html');
    const dist = path.join(project, 'dist');
    server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/reference.html') {
        res.setHeader('content-type', 'text/html');
        res.end(reference);
        return;
      }
      const file = path.resolve(dist, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
      if (!file.startsWith(dist + path.sep) || !fs.existsSync(file)) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.setHeader(
        'content-type',
        {
          '.html': 'text/html',
          '.css': 'text/css',
          '.js': 'application/javascript',
          '.svg': 'image/svg+xml',
        }[path.extname(file)] || 'application/octet-stream',
      );
      res.end(fs.readFileSync(file));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
        (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : chromium.executablePath()),
      args: ['--no-sandbox'],
    });
    const page = await browser.newPage();
    const errors = [];
    await page.route('https://**', (route) => route.abort());
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.getByText('Clean React export', { exact: true }).waitFor();
    assert.equal(await page.getByText('Nested content preserved', { exact: true }).count(), 1);
    assert.equal(await page.locator('[style]').count(), 0);
    assert.equal(
      await page.locator('img').evaluate((image) => image.complete && image.naturalWidth > 0),
      true,
    );
    assert.equal(await page.locator('svg').count(), 2);
    const heading = page.getByText('Clean React export', { exact: true });
    assert.equal(await heading.evaluate((node) => getComputedStyle(node).fontSize), '36px');
    assert.equal(await heading.evaluate((node) => getComputedStyle(node.parentElement).left), '40px');
    const next = page.getByText('Next page', { exact: true });
    await next.click();
    await page.getByText('Second page works', { exact: true }).waitFor();
    assert(!(await heading.count()));
    await page.goBack();
    await heading.waitFor();
    assert.equal(await page.locator('[style]').count(), 0);
    for (const width of [390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.waitForTimeout(100);
      const artboard = await page.locator('[class$="--viewport"]').boundingBox();
      assert(Math.abs(artboard.x) < 1 && Math.abs(artboard.y) < 1, 'React page starts at viewport origin');
      assert(Math.abs(artboard.width - width) < 1, 'React artboard fills viewport width');
      const production = await page.screenshot(),
        url = page.url();
      await page.goto('http://127.0.0.1:' + server.address().port + '/reference.html');
      await page.waitForTimeout(100);
      const expected = await page.screenshot();
      const expectedFont = await page
        .getByText('Clean React export', { exact: true })
        .evaluate((node) => getComputedStyle(node).fontSize);
      if (!production.equals(expected)) {
        await page.screenshot({
          path: path.join(os.tmpdir(), 'react-reference-' + width + '.png'),
        });
        fs.writeFileSync(path.join(os.tmpdir(), 'react-production-' + width + '.png'), production);
      }
      assert(production.equals(expected), 'React/reference screenshot mismatch at ' + width);
      await page.goto(url);
      await heading.waitFor();
      assert.equal(await heading.evaluate((node) => getComputedStyle(node).fontSize), expectedFont);
      assert.equal(await page.locator('[style]').count(), 0);
    }

    await page.goto(
      'http://127.0.0.1:' + server.address().port + '/#page-' + encodeURIComponent(pages[2].slug),
    );
    await page.getByRole('main', { name: 'Empty page' }).waitFor();
    assert.equal(await page.locator('[style]').count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      'React export: real editor ZIP, external CSS only, typed multi-layer/nested components, SVG/images, fresh install, TypeScript check, production build, blank/colliding page names, navigation/history, and exact mobile/tablet/desktop screenshots passed.',
    );
  } finally {
    await browser?.close();
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    fs.rmSync(directory, { recursive: true, force: true });
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
