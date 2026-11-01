/* megstudio-pdf.js — True PDF download (html2canvas + jsPDF) */
(function (global) {
  'use strict';

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (document.querySelector('script[src="' + src + '"]')) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function ensureLibs() {
    if (!global.html2canvas) {
      await loadScript('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js');
    }
    if (!global.jspdf || !global.jspdf.jsPDF) {
      await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js');
    }
  }

  async function renderPdfFromHtml(html, title, pageSelector, onProgress) {
    await ensureLibs();
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;pointer-events:none';
    host.innerHTML = html;
    document.body.appendChild(host);

    const pages = host.querySelectorAll(pageSelector);
    if (!pages.length) {
      host.remove();
      throw new Error('No pages to export');
    }

    const jsPDF = global.jspdf.jsPDF;
    let pdf = null;

    for (let i = 0; i < pages.length; i++) {
      if (onProgress) onProgress(i + 1, pages.length);
      const page = pages[i];
      const w = page.offsetWidth || 816;
      const h = page.offsetHeight || 1056;
      const canvas = await global.html2canvas(page, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const img = canvas.toDataURL('image/jpeg', 0.92);
      const landscape = w > h;
      if (i === 0) {
        pdf = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'px', format: [w, h], compress: true });
      } else {
        pdf.addPage([w, h], landscape ? 'landscape' : 'portrait');
      }
      pdf.addImage(img, 'JPEG', 0, 0, w, h, undefined, 'FAST');
    }

    host.remove();
    return pdf;
  }

  async function downloadPdf(doc, title, onProgress) {
    if (!global.MegstudioExport) throw new Error('Export module not loaded');
    const pdf = await renderPdfFromHtml(MegstudioExport.buildDocumentHtml(doc, title), title, '.meg-page', onProgress);
    const name = (title || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + '.pdf';
    pdf.save(name);
    return name;
  }

  async function downloadPrintPdf(doc, title, onProgress) {
    if (!global.MegstudioExport || !MegstudioExport.buildPrintDocumentHtml) throw new Error('Export module not loaded');
    const pdf = await renderPdfFromHtml(MegstudioExport.buildPrintDocumentHtml(doc, title), title, '.meg-print-sheet', onProgress);
    const name = (title || 'magazine').replace(/[^\w\-]+/g, '-').toLowerCase() + '-print.pdf';
    pdf.save(name);
    return name;
  }

  global.MegstudioPdf = { downloadPdf: downloadPdf, downloadPrintPdf: downloadPrintPdf };
})(typeof window !== 'undefined' ? window : globalThis);
