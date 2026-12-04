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

module.exports = { attachPreview };
