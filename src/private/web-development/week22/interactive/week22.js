const markup = {
  "webdev-w22-e01":
    '<h2>E01 \u00b7 Test matrix</h2><label for="risk">Choose a risk</label><select id="risk"><option value="unit">Duration accepts zero</option><option value="component">Input error is not displayed</option><option value="integration">API does not store the accepted task</option><option value="e2e">Browser sign-in to task reload fails</option></select><label for="type">Best first test</label><select id="type"><option value="unit">Unit</option><option value="component">Component</option><option value="integration">Integration</option><option value="e2e">End-to-end</option></select><button id="matrixCheck">Check choice</button><p id="matrixFeedback" class="feedback" role="status">Choose a test and explain why.</p>',
  "webdev-w22-e02":
    '<h2>E02 \u00b7 Failure state explorer</h2><label for="scenario">Simulated outcome</label><select id="scenario"><option value="success">Accepted task</option><option value="empty">Valid empty project</option><option value="invalid">Invalid duration</option><option value="denied">Viewer cannot edit</option><option value="unavailable">Service unavailable</option><option value="expired">Expired session</option></select><label for="prediction">Predict the UI state</label><select id="prediction"><option value="confirmed">Confirmed task</option><option value="empty">Empty state</option><option value="validation">Field validation error</option><option value="denied">Permission denied</option><option value="error">Unavailable; explain safe retry</option><option value="signed-out">Sign-in state</option></select><button id="stateCheck">Check prediction</button><p class="feedback" id="stateFeedback" role="status">Predict before revealing the result.</p>',
  "webdev-w22-e03":
    '<h2>E03 \u00b7 Accessibility review panel</h2><p>Intentionally inaccessible example: inspect it, then switch to the improved example. Keyboard focus is intentionally not visible in the weak demo only.</p><label for="mode">Form version</label><select id="mode"><option value="weak">Intentionally weak</option><option value="improved">Improved</option></select><form id="weakForm" class="weak"><input type="text" placeholder="Task title"><button>Add</button><span id="weakResult"></span></form><form id="goodForm" hidden><label for="title">Task title</label><input id="title" required aria-describedby="help"><p id="help">Enter a short title.</p><button>Add task</button><p id="goodResult" role="status"></p></form><fieldset><legend>Record observations for the selected version</legend><div id="review"></div><button id="reviewBtn" type="button">Summarize review</button><p id="reviewResult" role="status"></p></fieldset>',
  "webdev-w22-e04":
    '<h2>E04 \u00b7 Performance trace viewer</h2><p>Adjust the durations of this sequential synthetic trace. The numbers are not measured from your app.</p><div class="controls" id="stages"></div><label for="budget">Budget (ms)</label><input id="budget" type="number" min="0" max="10000" value="800"><div class="bar" aria-hidden="true" id="bar"></div><p class="feedback" id="traceResult" role="status"></p><button id="resetTrace">Reset trace</button>',
};

let mountCount = 0;
const bounded = (value, max, fallback) =>
  Number.isFinite(value) && value >= 0 && value <= max ? value : fallback;

function renderLab(root, id, { initialState = {}, onState, onReset }) {
  if (!Object.hasOwn(markup, id)) throw new Error("Unknown Week 22 laboratory");
  const prefix = "wd22-" + ++mountCount + "-";
  const lab = document.createElement("section");
  lab.className = "wd22-lab";
  lab.innerHTML = markup[id];
  for (const node of lab.querySelectorAll("[id]")) {
    node.dataset.control = node.id;
    node.id = prefix + node.id;
  }
  for (const node of lab.querySelectorAll("[for], [aria-describedby]")) {
    for (const name of ["for", "aria-describedby"]) {
      if (node.hasAttribute(name))
        node.setAttribute(name, prefix + node.getAttribute(name));
    }
  }
  root.append(lab);
  const $ = (key) => lab.querySelector("#" + prefix + key);
  const controls = ["risk", "type", "scenario", "prediction", "mode"];
  for (const name of controls) {
    const control = $(name);
    if (
      control &&
      Array.from(control.options).some(
        (option) => option.value === initialState?.[name],
      )
    ) {
      control.value = initialState[name];
    }
  }
  let readReview;
  const getState = () => {
    const state = {};
    for (const name of controls) if ($(name)) state[name] = $(name).value;
    for (const name of ["stage0", "stage1", "stage2", "stage3", "budget"]) {
      if ($(name) && Number.isFinite($(name).valueAsNumber))
        state[name] = $(name).valueAsNumber;
    }
    if (readReview) state.review = structuredClone(readReview());
    return state;
  };
  const publish = () => onState?.(getState());
  if (id.endsWith("e01")) {
    const reason = {
      unit: "Isolate the duration rule.",
      component: "Check what the component displays.",
      integration: "Check API and storage cooperation.",
      e2e: "Check the whole browser journey.",
    };
    $("matrixCheck").addEventListener("click", () => {
      const r = $("risk").value,
        t = $("type").value;
      $("matrixFeedback").textContent =
        t === r
          ? "Correct. " + reason[r]
          : "Not the best first test. " + reason[r] + " Try again.";
    });
  }
  if (id.endsWith("e02")) {
    const state = {
      success: ["confirmed", "Show confirmed task."],
      empty: ["empty", "Show empty project, not an error."],
      invalid: [
        "validation",
        "Show field error and preserve input; do not save.",
      ],
      denied: ["denied", "Explain lack of permission; data stays unchanged."],
      unavailable: [
        "error",
        "Explain unavailability; confirm uncertain writes before retry.",
      ],
      expired: ["signed-out", "Show sign-in; do not make unauthorized writes."],
    };
    $("stateCheck").addEventListener("click", () => {
      const [s, msg] = state[$("scenario").value];
      $("stateFeedback").textContent =
        ($("prediction").value === s ? "Correct. " : "Try again. ") + msg;
    });
  }
  if (id.endsWith("e03")) {
    $("weakForm").addEventListener("submit", (e) => {
      e.preventDefault();
      $("weakResult").textContent = " ✓";
    });
    $("goodForm").addEventListener("submit", (e) => {
      e.preventDefault();
      $("goodResult").textContent = "Example task added: " + $("title").value;
    });
    const checks = [
      "Keyboard access",
      "Visible focus",
      "Labels and instructions",
      "Feedback announcement",
      "Zoom and contrast",
    ];
    const review = { weak: {}, improved: {} };
    for (const mode of Object.keys(review)) {
      checks.forEach((_, i) => {
        const value = initialState?.review?.[mode]?.[i];
        if (["Pass", "Fail"].includes(value)) review[mode][i] = value;
      });
    }
    function renderReview() {
      const mode = $("mode").value;
      $("weakForm").hidden = mode !== "weak";
      $("goodForm").hidden = mode !== "improved";
      $("review").replaceChildren();
      checks.forEach((c, i) => {
        let l = document.createElement("label"),
          s = document.createElement("select");
        l.textContent = c;
        s.id = prefix + "check" + i;
        l.htmlFor = s.id;
        for (const v of ["Not tested", "Pass", "Fail"]) {
          const o = document.createElement("option");
          o.textContent = v;
          s.append(o);
        }
        s.value = review[mode][i] || "Not tested";
        s.addEventListener("change", () => {
          review[mode][i] = s.value;
          publish();
        });
        $("review").append(l, s);
      });
      $("reviewResult").textContent = "";
    }
    $("mode").addEventListener("change", renderReview);
    renderReview();
    $("reviewBtn").addEventListener("click", () => {
      const values = checks.map(
        (_, i) => review[$("mode").value][i] || "Not tested",
      );
      $("reviewResult").textContent =
        `Observed: ${values.filter((v) => v === "Pass").length} pass, ${values.filter((v) => v === "Fail").length} fail, ${values.filter((v) => v === "Not tested").length} not tested. This is not a complete accessibility audit.`;
    });

    readReview = () => review;
  }
  if (id.endsWith("e04")) {
    const names = ["Request", "Server", "Transfer", "Render"],
      initial = [120, 180, 80, 120];
    names.forEach((n, i) => {
      const l = document.createElement("label"),
        r = document.createElement("input"),
        o = document.createElement("span");
      r.type = "range";
      r.min = 0;
      r.max = 1000;
      r.step = 10;
      r.value = bounded(initialState?.["stage" + i], 1000, initial[i]);
      r.id = prefix + "stage" + i;
      r.dataset.control = "stage" + i;
      l.htmlFor = r.id;
      l.textContent = n + " ";
      o.id = prefix + "amount" + i;
      l.append(o);
      const d = document.createElement("div");
      d.append(l, r);
      $("stages").append(d);
      r.addEventListener("input", draw);
    });
    function draw() {
      const values = names.map((_, i) => Number($("stage" + i).value));
      const total = values.reduce((a, b) => a + b, 0);
      const budget = $("budget").valueAsNumber;
      let max = Math.max(...values);
      $("bar").replaceChildren();
      values.forEach((v, i) => {
        $("amount" + i).textContent = v + " ms";
        const b = document.createElement("div");
        b.className = "seg";
        b.style.flexGrow = total ? v : 1;
        b.style.flexBasis = "0";
        $("bar").append(b);
      });
      $("traceResult").textContent =
        Number.isFinite(budget) && budget >= 0 && budget <= 10000
          ? `Total ${total} ms. ${total <= budget ? "Within" : "Over"} ${budget} ms budget. Longest: ${names.filter((_, i) => values[i] === max).join(", ")}.`
          : "Enter a budget between 0 and 10000 ms.";
    }
    $("budget").value = bounded(initialState?.budget, 10000, 800);
    $("budget").addEventListener("input", draw);
    draw();
  }

  const controller = new AbortController();
  const listenerOptions = { signal: controller.signal };
  for (const event of ["input", "change"])
    lab.addEventListener(event, publish, listenerOptions);
  const resetButton = $("resetTrace") ?? document.createElement("button");
  if (!resetButton.isConnected) {
    resetButton.type = "button";
    resetButton.textContent = "Reset experiment";
    lab.append(resetButton);
  }
  resetButton.addEventListener("click", onReset, listenerOptions);
  return {
    getState,
    focusReset: () => resetButton.focus(),
    destroy() {
      controller.abort();
      lab.remove();
    },
  };
}

function mount(root, id, { initialState, onState } = {}) {
  let view = renderLab(root, id, { initialState, onState, onReset: reset });
  function reset() {
    view.destroy();
    view = renderLab(root, id, { onState, onReset: reset });
    view.focusReset();
    onState?.(view.getState());
  }
  return {
    getState: () => view.getState(),
    reset,
    destroy: () => view.destroy(),
  };
}

globalThis.WebWeek22 = { mount };
