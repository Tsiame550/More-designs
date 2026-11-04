// @name        Screenshot → Editable Design
// @version     1.0.0
// @description Upload a screenshot and convert it into editable canvas elements
//              using AI vision analysis. Detects layout regions, text, shapes,
//              buttons, and colours — then recreates them as native more elements.
// @permissions read, write, ui, network
// @allowedDomains localhost
// @autostart   false
// @author      more

// ── UI Panel ─────────────────────────────────────────────────────────────────

const UI_HTML = /* html */`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background: #0f1117;
    color: #e8eaf0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  /* ── Header ── */
  .header {
    padding: 14px 16px 10px;
    border-bottom: 1px solid #1e2130;
    flex-shrink: 0;
  }
  .header h1 {
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: #ffffff;
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .header h1 .badge {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    color: white;
    padding: 2px 6px;
    border-radius: 4px;
  }
  .header p {
    font-size: 11px;
    color: #6b7280;
    margin-top: 4px;
    line-height: 1.4;
  }

  /* ── Main content ── */
  .content {
    flex: 1;
    overflow-y: auto;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  /* ── Drop zone ── */
  .dropzone {
    border: 2px dashed #2d3148;
    border-radius: 10px;
    padding: 28px 16px;
    text-align: center;
    cursor: pointer;
    transition: all 0.18s;
    background: #13161f;
    position: relative;
    overflow: hidden;
  }
  .dropzone:hover, .dropzone.drag-over {
    border-color: #6366f1;
    background: #16192a;
  }
  .dropzone input[type="file"] {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
    width: 100%;
    height: 100%;
  }
  .dropzone .icon {
    font-size: 28px;
    margin-bottom: 8px;
    display: block;
  }
  .dropzone .label {
    font-size: 12px;
    font-weight: 500;
    color: #9ca3af;
    display: block;
    margin-bottom: 4px;
  }
  .dropzone .sub {
    font-size: 10px;
    color: #4b5563;
  }

  /* ── Preview image ── */
  #preview-wrap {
    display: none;
    position: relative;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #1e2130;
  }
  #preview-wrap img {
    width: 100%;
    height: auto;
    display: block;
    max-height: 180px;
    object-fit: cover;
  }
  #preview-wrap .remove-btn {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(15,17,23,0.85);
    border: 1px solid #374151;
    color: #9ca3af;
    font-size: 12px;
    line-height: 22px;
    text-align: center;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.15s;
  }
  #preview-wrap .remove-btn:hover { background: #1f2333; color: #e5e7eb; }

  /* ── Options ── */
  .section-label {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #4b5563;
    margin-bottom: 8px;
  }

  .options-grid {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .option-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    background: #13161f;
    border: 1px solid #1e2130;
    border-radius: 7px;
  }
  .option-row .opt-label {
    font-size: 11px;
    color: #d1d5db;
    font-weight: 500;
  }
  .option-row .opt-hint {
    font-size: 10px;
    color: #4b5563;
    margin-top: 1px;
  }

  /* Toggle switch */
  .toggle {
    position: relative;
    width: 32px;
    height: 18px;
    flex-shrink: 0;
  }
  .toggle input { opacity: 0; width: 0; height: 0; position: absolute; }
  .toggle .slider {
    position: absolute;
    inset: 0;
    background: #1e2130;
    border-radius: 9px;
    cursor: pointer;
    transition: background 0.2s;
    border: 1px solid #2d3148;
  }
  .toggle .slider:before {
    content: '';
    position: absolute;
    width: 12px;
    height: 12px;
    left: 2px;
    top: 2px;
    background: #6b7280;
    border-radius: 50%;
    transition: transform 0.2s, background 0.2s;
  }
  .toggle input:checked + .slider { background: #4f46e5; border-color: #4f46e5; }
  .toggle input:checked + .slider:before { transform: translateX(14px); background: #fff; }

  /* ── Scale selector ── */
  .scale-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    background: #13161f;
    border: 1px solid #1e2130;
    border-radius: 7px;
  }
  .scale-row select {
    background: #0f1117;
    border: 1px solid #2d3148;
    color: #e8eaf0;
    font-size: 11px;
    padding: 3px 6px;
    border-radius: 5px;
    outline: none;
    cursor: pointer;
  }

  /* ── Convert button ── */
  #convert-btn {
    width: 100%;
    padding: 10px;
    background: linear-gradient(135deg, #4f46e5, #7c3aed);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    transition: opacity 0.15s, transform 0.1s;
    letter-spacing: 0.02em;
  }
  #convert-btn:hover:not(:disabled) { opacity: 0.88; transform: translateY(-1px); }
  #convert-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

  /* ── Progress ── */
  #progress-wrap {
    display: none;
    flex-direction: column;
    gap: 8px;
  }
  .progress-step {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    color: #6b7280;
    transition: color 0.2s;
  }
  .progress-step.active { color: #a5b4fc; }
  .progress-step.done   { color: #34d399; }
  .progress-step.error  { color: #f87171; }
  .step-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: #2d3148;
    flex-shrink: 0;
    transition: background 0.2s;
  }
  .progress-step.active .step-dot { background: #6366f1; animation: pulse 1s infinite; }
  .progress-step.done   .step-dot { background: #34d399; }
  .progress-step.error  .step-dot { background: #ef4444; }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.3; }
  }

  /* ── Result summary ── */
  #result-wrap {
    display: none;
    background: #13161f;
    border: 1px solid #1e2130;
    border-radius: 8px;
    padding: 12px;
  }
  #result-wrap .result-title {
    font-size: 11px;
    font-weight: 600;
    color: #34d399;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  #result-wrap .stat-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .stat-card {
    background: #0f1117;
    border-radius: 6px;
    padding: 7px 9px;
    border: 1px solid #1e2130;
  }
  .stat-card .num {
    font-size: 18px;
    font-weight: 700;
    color: #a5b4fc;
    line-height: 1;
  }
  .stat-card .lbl {
    font-size: 9px;
    color: #4b5563;
    margin-top: 2px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  /* ── Error banner ── */
  #error-wrap {
    display: none;
    background: rgba(239,68,68,0.08);
    border: 1px solid rgba(239,68,68,0.2);
    border-radius: 8px;
    padding: 10px 12px;
    font-size: 11px;
    color: #fca5a5;
    line-height: 1.5;
  }

  /* ── Reset link ── */
  #reset-link {
    display: none;
    text-align: center;
    font-size: 11px;
    color: #4b5563;
    cursor: pointer;
    text-decoration: underline;
    margin-top: 4px;
  }
  #reset-link:hover { color: #9ca3af; }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #2d3148; border-radius: 4px; }
</style>
</head>
<body>

<div class="header">
  <h1>
    Screenshot → Design
    <span class="badge">AI</span>
  </h1>
  <p>Upload a screenshot and get editable canvas elements back.</p>
</div>

<div class="content">

  <!-- Drop zone -->
  <div class="dropzone" id="dropzone">
    <input type="file" id="file-input" accept="image/png,image/jpeg,image/webp,image/gif"/>
    <span class="icon">🖼️</span>
    <span class="label">Drop a screenshot here</span>
    <span class="sub">PNG, JPG, WEBP · max 20 MB</span>
  </div>

  <!-- Preview -->
  <div id="preview-wrap">
    <img id="preview-img" src="" alt="preview"/>
    <button class="remove-btn" id="remove-btn" title="Remove image">✕</button>
  </div>

  <!-- Options -->
  <div id="options-section">
    <div class="section-label">Options</div>
    <div class="options-grid">

      <div class="option-row">
        <div>
          <div class="opt-label">Extract text</div>
          <div class="opt-hint">Create editable text elements</div>
        </div>
        <label class="toggle">
          <input type="checkbox" id="opt-text" checked/>
          <span class="slider"></span>
        </label>
      </div>

      <div class="option-row">
        <div>
          <div class="opt-label">Detect shapes & frames</div>
          <div class="opt-hint">Rectangles, cards, sections</div>
        </div>
        <label class="toggle">
          <input type="checkbox" id="opt-shapes" checked/>
          <span class="slider"></span>
        </label>
      </div>

      <div class="option-row">
        <div>
          <div class="opt-label">Sample colours</div>
          <div class="opt-hint">Apply detected fill colours</div>
        </div>
        <label class="toggle">
          <input type="checkbox" id="opt-colors" checked/>
          <span class="slider"></span>
        </label>
      </div>

      <div class="option-row">
        <div>
          <div class="opt-label">Place screenshot as background</div>
          <div class="opt-hint">Keeps original image on canvas</div>
        </div>
        <label class="toggle">
          <input type="checkbox" id="opt-bg"/>
          <span class="slider"></span>
        </label>
      </div>

      <div class="scale-row">
        <div>
          <div class="opt-label" style="font-size:11px;color:#d1d5db;font-weight:500;">Canvas placement</div>
          <div class="opt-hint" style="font-size:10px;color:#4b5563;">Where to place generated elements</div>
        </div>
        <select id="opt-placement">
          <option value="origin">Top-left (0, 0)</option>
          <option value="center" selected>Canvas centre</option>
          <option value="cursor">Near selection</option>
        </select>
      </div>

    </div>
  </div>

  <!-- Convert button -->
  <button id="convert-btn" disabled>Choose a screenshot first</button>

  <!-- Progress -->
  <div id="progress-wrap">
    <div class="progress-step" id="step-upload">
      <div class="step-dot"></div>Preparing image
    </div>
    <div class="progress-step" id="step-ai">
      <div class="step-dot"></div>Analysing with AI
    </div>
    <div class="progress-step" id="step-elements">
      <div class="step-dot"></div>Creating elements
    </div>
    <div class="progress-step" id="step-done">
      <div class="step-dot"></div>Finalising
    </div>
  </div>

  <!-- Result -->
  <div id="result-wrap">
    <div class="result-title">✓ Design recreated!</div>
    <div class="stat-grid" id="stat-grid"></div>
  </div>

  <!-- Error -->
  <div id="error-wrap" id="error-wrap"></div>

  <!-- Reset -->
  <div id="reset-link">Start over with a new screenshot</div>

</div>

<script>
  let _imageBase64 = null;
  let _imageMime   = null;

  const dropzone    = document.getElementById('dropzone');
  const fileInput   = document.getElementById('file-input');
  const previewWrap = document.getElementById('preview-wrap');
  const previewImg  = document.getElementById('preview-img');
  const removeBtn   = document.getElementById('remove-btn');
  const convertBtn  = document.getElementById('convert-btn');
  const progressWrap= document.getElementById('progress-wrap');
  const resultWrap  = document.getElementById('result-wrap');
  const errorWrap   = document.getElementById('error-wrap');
  const resetLink   = document.getElementById('reset-link');
  const statGrid    = document.getElementById('stat-grid');

  // ── Drag & drop events ──────────────────────────────────────────────────────
  dropzone.addEventListener('dragover',  e => { e.preventDefault(); dropzone.classList.add('drag-over'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    const f = e.dataTransfer.files[0];
    if (f) loadFile(f);
  });
  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) loadFile(e.target.files[0]);
  });
  removeBtn.addEventListener('click', resetImage);

  function loadFile(file) {
    if (!file.type.startsWith('image/')) {
      showError('Please upload an image file (PNG, JPG, or WEBP).');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showError('Image is too large. Please use an image under 20 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target.result;
      // Extract base64 without the data URL prefix
      _imageBase64 = dataUrl.split(',')[1];
      _imageMime   = file.type;
      previewImg.src = dataUrl;
      previewWrap.style.display = 'block';
      dropzone.style.display = 'none';
      convertBtn.disabled = false;
      convertBtn.textContent = 'Convert to Editable Design';
      hideError();
      resultWrap.style.display = 'none';
      resetLink.style.display  = 'none';
      progressWrap.style.display = 'none';
    };
    reader.readAsDataURL(file);
  }

  function resetImage() {
    _imageBase64 = null;
    _imageMime   = null;
    previewImg.src = '';
    previewWrap.style.display  = 'none';
    dropzone.style.display     = 'block';
    fileInput.value            = '';
    convertBtn.disabled        = true;
    convertBtn.textContent     = 'Choose a screenshot first';
    progressWrap.style.display = 'none';
    resultWrap.style.display   = 'none';
    resetLink.style.display    = 'none';
    hideError();
    resetSteps();
  }

  resetLink.addEventListener('click', resetImage);

  // ── Step helpers ─────────────────────────────────────────────────────────────
  function resetSteps() {
    ['step-upload','step-ai','step-elements','step-done'].forEach(id => {
      const el = document.getElementById(id);
      el.className = 'progress-step';
    });
  }
  function setStep(id, state) {
    const el = document.getElementById(id);
    el.className = 'progress-step ' + state;
  }

  function showError(msg) {
    errorWrap.style.display = 'block';
    errorWrap.textContent   = msg;
  }
  function hideError() {
    errorWrap.style.display = 'none';
    errorWrap.textContent   = '';
  }

  // ── Convert ───────────────────────────────────────────────────────────────────
  convertBtn.addEventListener('click', async () => {
    if (!_imageBase64) return;

    const opts = {
      extractText:   document.getElementById('opt-text').checked,
      detectShapes:  document.getElementById('opt-shapes').checked,
      sampleColors:  document.getElementById('opt-colors').checked,
      placeBg:       document.getElementById('opt-bg').checked,
      placement:     document.getElementById('opt-placement').value,
    };

    convertBtn.disabled = true;
    convertBtn.textContent = 'Converting…';
    hideError();
    resultWrap.style.display   = 'none';
    resetLink.style.display    = 'none';
    progressWrap.style.display = 'flex';
    resetSteps();

    // Send to plugin code
    parent.postMessage({ type: 'convert', imageBase64: _imageBase64, imageMime: _imageMime, opts }, '*');
  });

  // ── Messages from plugin code ─────────────────────────────────────────────────
  window.addEventListener('message', e => {
    const msg = e.data;
    if (!msg || !msg.type) return;

    switch (msg.type) {
      case 'step':
        setStep(msg.step, msg.state);
        break;

      case 'done': {
        setStep('step-done', 'done');
        convertBtn.disabled    = false;
        convertBtn.textContent = 'Convert Another';
        resetLink.style.display = 'block';

        // Stats
        statGrid.innerHTML = '';
        const stats = msg.stats || {};
        [
          { num: stats.total   || 0, lbl: 'Elements' },
          { num: stats.texts   || 0, lbl: 'Text layers' },
          { num: stats.shapes  || 0, lbl: 'Shapes' },
          { num: stats.colors  || 0, lbl: 'Colours' },
        ].forEach(({ num, lbl }) => {
          const card = document.createElement('div');
          card.className = 'stat-card';
          card.innerHTML = \`<div class="num">\${num}</div><div class="lbl">\${lbl}</div>\`;
          statGrid.appendChild(card);
        });
        resultWrap.style.display = 'block';
        break;
      }

      case 'error':
        setStep(msg.step || 'step-ai', 'error');
        showError(msg.message || 'Something went wrong. Please try again.');
        convertBtn.disabled    = false;
        convertBtn.textContent = 'Try Again';
        resetLink.style.display = 'block';
        break;
    }
  });
</script>
</body>
</html>`;

// ── Plugin logic ─────────────────────────────────────────────────────────────

more.ui.onmessage = /** Compute more.ui.onmessage. Performs a network request. */ async (msg) => {
  if (msg.type !== 'convert') return;

  const { imageBase64, imageMime, opts } = msg;

  // ── Step 1: prepare ───────────────────────────────────────────────────────
  more.ui.postMessage({ type: 'step', step: 'step-upload', state: 'active' });

  let frameW, frameH;
  try {
    frameW = await more.frameWidth  || 1440;
    frameH = await more.frameHeight || 900;
  } catch(_) {
    frameW = 1440;
    frameH = 900;
  }

  more.ui.postMessage({ type: 'step', step: 'step-upload', state: 'done' });

  // ── Step 2: AI analysis ───────────────────────────────────────────────────
  more.ui.postMessage({ type: 'step', step: 'step-ai', state: 'active' });

  const systemPrompt = `You are a UI analysis expert. Given a screenshot of a UI, you analyse the layout and return a structured JSON description of the design elements so they can be recreated as editable vector elements.

Your response must be ONLY valid JSON — no markdown, no code fences, no explanation.

The JSON schema is:
{
  "canvasWidth": <number, estimated pixel width of the design, e.g. 1440>,
  "canvasHeight": <number, estimated pixel height>,
  "backgroundColor": <hex string for overall page background>,
  "elements": [
    {
      "type": "frame"|"rect"|"text"|"ellipse"|"line",
      "label": <descriptive name string>,
      "x": <number, left position in px>,
      "y": <number, top position in px>,
      "width": <number>,
      "height": <number>,
      "fill": <hex string or "transparent">,
      "borderRadius": <number, 0 if sharp>,
      "borderWidth": <number, 0 if none>,
      "borderColor": <hex string>,
      "opacity": <number 0–100>,
      "text": <string, only for type="text">,
      "textColor": <hex string, only for type="text">,
      "fontSize": <number px, only for type="text">,
      "fontWeight": <400|500|600|700, only for type="text">,
      "zIndex": <number, lower = further back>
    }
  ],
  "colorPalette": [<array of up to 8 hex strings seen in the design>]
}

Rules:
- Include ALL visible structural sections: headers, navbars, hero areas, cards, buttons, footers, sidebars.
- Include text elements for headings, body text, labels, and button text.
- Positions are relative to the top-left of the screenshot.
- Estimate sizes proportionally. A typical web screenshot is 1440×900 or 1280×800.
- For text, estimate fontSize: headings ~24–48px, body ~14–16px, captions ~11–12px.
- Limit to a maximum of 40 elements total to keep things manageable.
- Sort elements by zIndex (background first, foreground last).`;

  const userPrompt = opts.extractText && opts.detectShapes
    ? 'Analyse this screenshot and extract all structural shapes/frames AND text elements. Return the JSON schema described.'
    : opts.detectShapes
    ? 'Analyse this screenshot and extract structural shapes/frames only (no text elements). Return the JSON schema described.'
    : 'Analyse this screenshot and extract text elements only. Return the JSON schema described.';

  let analysisResult;
  try {
    const resp = await more.fetch('/ai/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        max_tokens: 4096,
        system:     systemPrompt,
        messages:   [{
          role: 'user',
          content: [
            {
              type:   'image',
              source: {
                type:       'base64',
                media_type: imageMime || 'image/png',
                data:       imageBase64,
              },
            },
            { type: 'text', text: userPrompt },
          ],
        }],
      }),
    });

    const rawBody = typeof resp.body === 'string' ? resp.body : '';
    if (!resp.ok) {
      throw new Error(`API error ${resp.status}: ${rawBody.slice(0, 200)}`);
    }

    const data = JSON.parse(rawBody || '{}');
    const raw  = String(data.text || '').trim();

    // Strip any accidental markdown fences
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
    analysisResult = JSON.parse(cleaned);

  } catch (err) {
    more.ui.postMessage({ type: 'error', step: 'step-ai', message: `AI analysis failed: ${err.message}` });
    return;
  }

  more.ui.postMessage({ type: 'step', step: 'step-ai', state: 'done' });

  // ── Step 3: create elements ───────────────────────────────────────────────
  more.ui.postMessage({ type: 'step', step: 'step-elements', state: 'active' });

  const elements = analysisResult.elements || [];
  const srcW = analysisResult.canvasWidth  || 1440;
  const srcH = analysisResult.canvasHeight || 900;

  // Scale factor so the design fits sensibly on the canvas
  const scaleX = Math.min(1, frameW / srcW);
  const scaleY = Math.min(1, frameH / srcH);
  const scale  = Math.min(scaleX, scaleY);

  // Placement offset
  let offsetX = 0;
  let offsetY = 0;
  if (opts.placement === 'center') {
    offsetX = (frameW - srcW * scale) / 2;
    offsetY = (frameH - srcH * scale) / 2;
  } else if (opts.placement === 'cursor') {
    // Try to get selection bounding box and offset near it
    try {
      const sel = await more.getSelected();
      if (sel && sel.length) {
        const first = sel[0];
        offsetX = (first.x || 0) + 20;
        offsetY = (first.y || 0) + 20;
      }
    } catch(_) {}
  }

  // Place background screenshot image if requested
  if (opts.placeBg) {
    try {
      await more.createRect({
        label:        '📸 Screenshot (background)',
        x:            Math.round(offsetX),
        y:            Math.round(offsetY),
        width:        Math.round(srcW * scale),
        height:       Math.round(srcH * scale),
        fill:         analysisResult.backgroundColor || '#ffffff',
        opacity:      30,
        borderRadius: 0,
      });
    } catch(_) {}
  }

  // Sort by zIndex ascending
  elements.sort(/** Complete elements.sort. */ (a, b) => (a.zIndex || 0) - (b.zIndex || 0));

  let stats = { total: 0, texts: 0, shapes: 0, colors: 0 };
  const colorSet = new Set();

  for (const el of elements) {
    const x = Math.round(offsetX + (el.x || 0) * scale);
    const y = Math.round(offsetY + (el.y || 0) * scale);
    const w = Math.max(1, Math.round((el.width  || 100) * scale));
    const h = Math.max(1, Math.round((el.height || 40)  * scale));

    const fill        = opts.sampleColors ? (el.fill        || '#e5e7eb') : '#e5e7eb';
    const borderColor = opts.sampleColors ? (el.borderColor || 'transparent') : 'transparent';
    const textColor   = opts.sampleColors ? (el.textColor   || '#111827') : '#111827';

    if (fill && fill !== 'transparent') colorSet.add(fill);

    try {
      if (el.type === 'text' && opts.extractText) {
        await more.createText({
          label:      el.label   || 'Text',
          x, y, width: w, height: h,
          text:       el.text    || el.label || 'Text',
          textColor,
          fontSize:   Math.max(8, Math.round((el.fontSize  || 14) * scale)),
          fontWeight: el.fontWeight || 400,
          fontFamily: 'Inter, system-ui',
          fill:       'transparent',
          opacity:    el.opacity ?? 100,
        });
        stats.texts++;
      } else if (el.type === 'ellipse' && opts.detectShapes) {
        await more.createEllipse({
          label:       el.label || 'Ellipse',
          x, y, width: w, height: h,
          fill,
          borderWidth: el.borderWidth || 0,
          borderColor,
          opacity:     el.opacity ?? 100,
        });
        stats.shapes++;
      } else if (el.type === 'line' && opts.detectShapes) {
        await more.createLine({
          label:  el.label || 'Line',
          x, y, width: w, height: Math.max(1, h),
          fill,
          opacity: el.opacity ?? 100,
        });
        stats.shapes++;
      } else if (opts.detectShapes) {
        // frame or rect
        const creator = el.type === 'frame' ? more.createFrame : more.createRect;
        await creator({
          label:        el.label || 'Shape',
          x, y, width: w, height: h,
          fill,
          borderRadius: Math.round((el.borderRadius || 0) * scale),
          borderWidth:  el.borderWidth || 0,
          borderColor,
          opacity:      el.opacity ?? 100,
        });
        stats.shapes++;
      }
      stats.total++;
    } catch (_) {
      // continue on per-element errors
    }
  }

  stats.colors = colorSet.size;

  // ── Step 4: done ──────────────────────────────────────────────────────────
  more.ui.postMessage({ type: 'step', step: 'step-elements', state: 'done' });
  more.ui.postMessage({ type: 'step', step: 'step-done',     state: 'active' });

  await new Promise(/** Connect completion and rejection for the screenshot to design promise. */ r => setTimeout(r, 400));
  more.ui.postMessage({ type: 'step', step: 'step-done', state: 'done' });
  more.ui.postMessage({ type: 'done', stats });

  more.notify(`✓ Screenshot converted — ${stats.total} elements created!`);
};

// Show the panel
more.ui.show(UI_HTML, { width: 360, height: 580 });