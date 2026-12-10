'use strict';

async function attachPreview(appServer) {
  if (process.env.NODE_ENV === 'production') return;
  let appClosed = false;
  let preview;
  const stop = () => {
    appClosed = true;
    preview?.close();
  };
  appServer.once('close', stop);
  try {
    const { startPreview } = await import('./serve.mjs');
    if (appClosed) return;
    preview = await startPreview();
    if (appClosed) preview.close();
    else preview.unref();
  } catch (error) {
    appServer.removeListener('close', stop);
    console.warn('[Web Development preview]', error.code === 'EADDRINUSE'
      ? 'Port 4179 is already in use. Close any old preview process and restart More Courses.'
      : error.message);
  }
}

async function localWeekPreview(request, response, next) {
  // Grade 9 uses the same explicit asset allowlist in development and production.
  if (request.path.startsWith('/math9/')) return require('./public-reading').serveReading(request, response);
  if (!/^\/(?:math8|bio(?:[89]|1[01]))\//.test(request.path) && !/^\/week(?:0[1-9]|1[0-9]|2[0-4])\//.test(request.path)) return next();
  if (process.env.NODE_ENV === 'production') return require('./public-reading').serveReading(request, response);
  if (request.path.startsWith('/week01/lab/') || request.path.startsWith('/week02/interactive/fixtures/') ||
      /^\/week11\/interactive\/frame\.(?:html|js|css)$/.test(request.path)) return response.sendStatus(404);
  if (process.env.NODE_ENV === 'production' ||
      !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress)) {
    return response.sendStatus(404);
  }
  try {
    const { handlePreviewRequest } = await import('./serve.mjs');
    return await handlePreviewRequest(request, response);
  } catch (error) {
    console.warn('[Web Development preview]', error.message);
    if (!response.headersSent) return response.sendStatus(503);
    response.end();
  }
}

module.exports = { attachPreview, localWeekPreview };
