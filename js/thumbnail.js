/**
 * thumbnail.js — Capture a PNG cover from the Design canvas frame.
 */
const Thumbnail = (() => {
  const WIDTH = 800;
  const HEIGHT = 600;

  function loadHtml2Canvas() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      s.onload = () => resolve(window.html2canvas);
      s.onerror = () => reject(new Error('html2canvas failed to load'));
      document.head.appendChild(s);
    });
  }

  async function capture() {
    try {
      const frame =
        document.getElementById('canvas-frame') ||
        document.querySelector('.canvas-frame, [data-frame]');
      if (frame) {
        const h2c = await loadHtml2Canvas();
        const raw = await h2c(frame, {
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#F5F4F0',
          scale: Math.min(1.25, 1200 / Math.max(frame.offsetWidth || 1, 1)),
        });
        return _fitToThumb(raw);
      }

      const canvasEl = document.querySelector('canvas#more-canvas, canvas.more-canvas');
      if (canvasEl) return _fromCanvasElement(canvasEl);

      return null;
    } catch (err) {
      console.warn('[Thumbnail] Capture failed:', err.message);
      return null;
    }
  }

  function _fitToThumb(source) {
    const thumb = document.createElement('canvas');
    thumb.width = WIDTH;
    thumb.height = HEIGHT;
    const ctx = thumb.getContext('2d');
    ctx.fillStyle = '#F5F4F0';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const srcW = source.width;
    const srcH = source.height;
    if (!srcW || !srcH) return null;
    const scale = Math.min(WIDTH / srcW, HEIGHT / srcH);
    const dw = srcW * scale;
    const dh = srcH * scale;
    ctx.drawImage(source, (WIDTH - dw) / 2, (HEIGHT - dh) / 2, dw, dh);
    return thumb.toDataURL('image/jpeg', 0.82);
  }

  function _fromCanvasElement(canvasEl) {
    return _fitToThumb(canvasEl);
  }

  return { capture };
})();

if (typeof window !== 'undefined') window.Thumbnail = Thumbnail;
