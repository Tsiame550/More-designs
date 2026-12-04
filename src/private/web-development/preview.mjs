const tags = new Set('a article aside b blockquote br button code div em figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img li main nav ol p pre section small span strong table tbody td th thead tr ul'.split(' '));
const attributes = new Set(['alt', 'class', 'height', 'id', 'lang', 'role', 'style', 'title', 'width']);
const imageSource = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z\d+/=]+$/i;

export function previewMarkup(html) {
  const template = document.createElement('template');
  template.innerHTML = html.slice(0, 50_000);
  const clean = document.createElement('template');
  function copy(source, target, depth = 0) {
    if (depth > 80) return;
    for (const child of source.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) target.append(document.createTextNode(child.data));
      if (child.nodeType !== Node.ELEMENT_NODE || !tags.has(child.localName)) continue;
      const element = document.createElement(child.localName);
      for (const { name, value } of child.attributes) {
        if (attributes.has(name) || name.startsWith('aria-') || (name === 'src' && element.localName === 'img' && imageSource.test(value))) {
          element.setAttribute(name, value);
        }
      }
      if (element.localName === 'button') element.type = 'button';
      copy(child, element, depth + 1);
      target.append(element);
    }
  }
  copy(template.content, clean.content);
  return clean;
}

export function previewFrame(title) {
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.setAttribute('sandbox', '');
  return frame;
}

export function renderPreview(frame, markup, css = '') {
  const policy = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";
  frame.srcdoc = '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy +
    '"><style>' + css.slice(0, 50_000).replace(/<(?=\/style\b)/gi, '\\3c ') + '</style>' + markup.innerHTML;
}

function workerHost() {
  const bootstrap = "for (const level of ['log', 'info', 'warn', 'error']) console[level] = (...values) => postMessage([level, values.map(String).join(' ').slice(0, 500)]);\n";
  addEventListener('message', event => {
    if (event.source !== parent || !event.ports.length || typeof event.data !== 'string') return;
    const port = event.ports[0];
    const url = URL.createObjectURL(new Blob([bootstrap, event.data], { type: 'text/javascript' }));
    const worker = new Worker(url);
    let count = 0;
    worker.onmessage = ({ data }) => {
      if (count++ < 40 && Array.isArray(data) && ['log', 'info', 'warn', 'error'].includes(data[0]) && typeof data[1] === 'string') {
        port.postMessage(data[0] + ' · ' + data[1].slice(0, 500));
      }
    };
    worker.onerror = event => {
      event.preventDefault();
      port.postMessage('Error · ' + (event.message || 'JavaScript could not run').slice(0, 500));
    };
    setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      port.postMessage('Run ended · 1 second execution window');
      port.close();
    }, 1000);
  }, { once: true });
}

export function runJavaScript(source, write) {
  const frame = previewFrame('JavaScript worker host');
  frame.hidden = true;
  frame.style.display = 'none';
  frame.setAttribute('sandbox', 'allow-scripts');
  const nonce = crypto.randomUUID();
  const policy = "default-src 'none'; script-src 'nonce-" + nonce + "'; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'";
  const channel = new MessageChannel();
  channel.port1.onmessage = event => {
    if (typeof event.data === 'string') write(event.data.slice(0, 550));
  };
  frame.addEventListener('load', () => frame.contentWindow.postMessage(source.slice(0, 30_000), '*', [channel.port2]), { once: true });
  frame.srcdoc = '<meta http-equiv="Content-Security-Policy" content="' + policy + '"><script nonce="' + nonce +
    '">(' + workerHost.toString() + ')()</script>';
  document.body.append(frame);
  const stop = () => {
    clearTimeout(deadline);
    channel.port1.close();
    frame.remove();
  };
  const deadline = setTimeout(stop, 2400);
  return stop;
}
