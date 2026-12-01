/* Render published template content inside an isolated, interactive preview. */
const TemplateLivePreview = (() => {
  let renderer;

  function loadNativeRenderer() {
    if (!renderer) {
      const scripts = ['state', 'forms', 'interactive-components', 'export-style-runtime', 'codegen'];
      renderer = Promise.all(scripts.map(name => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.async = false;
        script.src = '/js/' + name + '.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      })));
    }
    return renderer;
  }

  async function load(template, signal) {
    const response = await fetch(AccountPages.apiBase() + '/templates/' + encodeURIComponent(template.id), { signal });
    if (!response.ok) throw new Error('Could not load template');
    const result = await response.json();
    const code = result.template?.code;
    if (typeof code !== 'string' || !code.trim()) return [];
    if (code.trimStart().startsWith('<')) return [{ slug: 'home', name: 'Home', html: code }];

    const document = JSON.parse(code);
    if (document.moreNativeTemplate === 1) {
      await loadNativeRenderer();
      signal.throwIfAborted();
      State.set('breakpoints', State.get('breakpoints').filter(bp => bp.id !== 'tablet').map(bp =>
        bp.id === 'mobile' ? { ...bp, maxWidth: 900 } : bp
      ));
      return (document.pages?.length ? document.pages : [document]).map(page => {
        State.set('elements', page.elements || {});
        State.set('layerOrder', page.layerOrder || []);
        State.set('frameWidth', page.frameWidth || document.frameWidth);
        State.set('frameHeight', page.frameHeight || document.frameHeight);
        return { slug: page.id || 'home', name: page.name || 'Home', html: CodeGen.generatePage('html') };
      }).filter(page => page.html);
    }
    return (document.pages || []).filter(page => typeof page.html === 'string' && page.html.trim());
  }

  function prepare(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('base, meta[http-equiv], script[data-more-form-runtime]').forEach(node => node.remove());
    const policy = doc.createElement('meta');
    policy.httpEquiv = 'Content-Security-Policy';
    policy.content = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: http: https:; font-src data: https:; media-src data: blob: http: https:; base-uri 'none'; form-action 'none'";
    const boot = doc.createElement('script');
    boot.textContent = `document.addEventListener('submit', event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      let status = document.querySelector('[data-template-test-result]');
      if (!status) {
        status = document.createElement('p');
        status.dataset.templateTestResult = '';
        status.setAttribute('role', 'status');
        Object.assign(status.style, {
          position: 'fixed', inset: 'auto 12px 12px', padding: '12px', background: '#fff',
          color: '#181818', border: '1px solid #555', borderRadius: '8px', zIndex: '10000'
        });
        document.body.appendChild(status);
      }
      status.textContent = 'Test submission complete. No information was sent.';
    }, true);
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href], a[data-more-nav]');
      if (!link) return;
      const slug = link.dataset.moreNav || link.dataset.morePage;
      if (slug) {
        event.preventDefault();
        event.stopImmediatePropagation();
        parent.postMessage({ type: 'template-preview-page', slug }, '*');
      } else if (!link.getAttribute('href')?.startsWith('#')) {
        event.preventDefault();
      }
    }, true);`;
    doc.head.prepend(policy, boot);
    if (!doc.querySelector('meta[name="viewport"]')) {
      const viewport = doc.createElement('meta');
      viewport.name = 'viewport';
      viewport.content = 'width=device-width, initial-scale=1';
      doc.head.appendChild(viewport);
    }
    return '<!doctype html>' + doc.documentElement.outerHTML;
  }

  return { load, prepare };
})();
