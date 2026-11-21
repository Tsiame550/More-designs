'use strict';

// One visible deadline for each disposable live-provider check. No provider,
// model or retry changes are made by this diagnostic wrapper.
async function runStage(label, budgetMs, run, log = console.log) {
  const started = Date.now(), controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Live check deadline exceeded.', 'TimeoutError')), budgetMs);
  const heartbeat = setInterval(() => log('LIVE ' + label + ': waiting for provider (' + ((Date.now() - started) / 1000).toFixed(1) + 's elapsed)…'), 10000);
  let onAbort;
  try {
    log('LIVE ' + label + ' START (' + budgetMs / 1000 + 's deadline)');
    const aborted = new Promise((_resolve, reject) => {
      onAbort = () => reject(controller.signal.reason);
      controller.signal.addEventListener('abort', onAbort, { once: true });
    });
    // Bound reading the complete response too, including custom transports that
    // fail to reject when their AbortSignal fires.
    const result = await Promise.race([Promise.resolve().then(() => run(controller.signal)), aborted]);
    controller.signal.throwIfAborted();
    return result;
  } catch (error) {
    const failure = controller.signal.aborted ? controller.signal.reason : error;
    Object.defineProperty(failure, 'liveStage', { value: { label, budgetMs, elapsedMs: Date.now() - started }, configurable: true });
    throw failure;
  } finally {
    clearTimeout(timer); clearInterval(heartbeat);
    if (onAbort) controller.signal.removeEventListener('abort', onAbort);
  }
}

function describeFailure(error) {
  const stage = error.liveStage;
  const prefix = stage ? stage.label + ': ' : '';
  if (error.name === 'TimeoutError' || error.name === 'AbortError') {
    return stage
      ? prefix + 'provider did not return a complete response after ' + (stage.elapsedMs / 1000).toFixed(1) + 's (' + stage.budgetMs / 1000 + 's deadline).'
      : 'Provider request timed out or was aborted. The failing stage did not report a deadline.';
  }
  const transportCode = error.cause?.code;
  return prefix + error.message + (typeof transportCode === 'string' ? ' (Transport ' + transportCode + '.)' : '');
}

module.exports = { runStage, describeFailure };
