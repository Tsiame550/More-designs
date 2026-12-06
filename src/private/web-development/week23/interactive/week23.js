const markup = {
  "webdev-w23-e01":
    '<h2>01 \u00b7 Git history simulator</h2><p>Commit a change on each branch, attempt a merge, then resolve the conflict.</p><div class="diagram" id="graph" aria-label="Simulated Git history"></div><div><button id="feature">Commit feature</button><button id="main">Commit main</button><button id="merge">Attempt merge</button><button id="resolve">Resolve conflict</button><button id="reset1">Reset</button></div><output id="gout" aria-live="polite"></output>',
  "webdev-w23-e02":
    '<h2>02 \u00b7 Build and container explorer</h2><p>Change the model\'s inputs. A successful simulated build is required before running.</p><label><input id="approved" type="checkbox"> Approved digest</label><label><input id="lock" type="checkbox"> Recorded dependency inputs</label><label><input id="clean" type="checkbox"> Clean build context</label><button id="build">Build image</button><label><input id="nonroot" type="checkbox"> Non-root runtime</label><label><input id="loopback" type="checkbox"> Loopback-only port binding</label><button id="run">Run container</button><button id="reset2">Reset</button><output id="bout" aria-live="polite">No image yet.</output>',
  "webdev-w23-e03":
    '<h2>03 \u00b7 Release evidence gates</h2><p>Check fictional evidence gates to see whether a simulated candidate is blocked.</p><div id="gates"></div><button id="reset3">Reset</button><output id="rout" aria-live="polite"></output>',
  "webdev-w23-e04":
    '<h2>04 \u00b7 Health and log trace</h2><label for="scenario">Scenario</label><select id="scenario"><option value="healthy">Healthy</option><option value="dependency">Dependency unavailable</option><option value="slow">Slow response</option></select><output id="trace" aria-live="polite"></output><label for="action">Choose a next action</label><select id="action"><option value="observe">Continue observing</option><option value="dependency">Check dependency and approved settings</option><option value="timing">Inspect timing and performance evidence</option></select><button id="check">Check action</button><button id="repair">Apply fictional repair</button><button id="reset4">Reset</button><output id="feedback" aria-live="polite">Select an action.</output>',
};

let sequence = 0;
const buildControls = ["approved", "lock", "clean", "nonroot", "loopback"];

function mount(root, id, { initialState, onState } = {}) {
  if (!Object.hasOwn(markup, id)) throw new Error("Unknown Week 23 laboratory");
  const lab = document.createElement("section");
  lab.className = "wd23-lab";
  const prefix = "wd23-" + ++sequence + "-";
  lab.innerHTML = markup[id];
  for (const node of lab.querySelectorAll("[id]")) node.id = prefix + node.id;
  for (const node of lab.querySelectorAll("[for]"))
    node.htmlFor = prefix + node.htmlFor;
  const notice = document.createElement("p");
  notice.textContent =
    "Fictional simulation. No Git, Docker, database or network operations are run.";
  lab.querySelector("h2").after(notice);
  root.append(lab);
  const R = globalThis.Release;
  const $ = (key) => lab.querySelector("#" + prefix + key);
  const restoreChecks = (keys) =>
    keys.forEach((key) => {
      $(key).checked = initialState?.[key] === true;
    });
  const readChecks = (keys) =>
    Object.fromEntries(keys.map((key) => [key, $(key).checked]));
  let getState;
  let reset;
  if (id.endsWith("e01")) {
    let g = R.initialGit();
    for (const action of ["main", "feature"])
      if (initialState?.[action] === 1) g = R.gitStep(g, action);
    if (initialState?.conflict === true || initialState?.merged === true)
      g = R.gitStep(g, "merge");
    if (initialState?.merged === true) g = R.gitStep(g, "resolve");
    function drawGit() {
      let nodes = [
        ["A", "Shared base"],
        ["Main", g.main ? "B · title changed" : "A"],
        ["Feature", g.feature ? "C · title changed" : "A"],
        [
          "Merge",
          g.merged
            ? "D · both parents"
            : g.conflict
              ? "Conflict"
              : "Not merged",
        ],
      ];
      $("graph").replaceChildren(
        ...nodes.map(([a, b]) => {
          let n = document.createElement("div");
          n.className = "node";
          n.textContent = a + " — " + b;
          return n;
        }),
      );
      $("gout").textContent = g.merged
        ? "Merge recorded with both parents. Run tests before release."
        : g.conflict
          ? "Conflict: Git cannot choose the intended title. Resolve after review."
          : "Create both divergent commits to demonstrate a conflict.";
      $("feature").disabled = !!g.feature || g.merged;
      $("main").disabled = !!g.main || g.merged;
      $("merge").disabled = !(g.main && g.feature) || g.conflict || g.merged;
      $("resolve").disabled = !g.conflict;
    }
    for (const a of ["feature", "main", "merge", "resolve"])
      $(a).onclick = () => {
        g = R.gitStep(g, a);
        drawGit();
      };
    $("reset1").onclick = () => {
      g = R.initialGit();
      drawGit();
    };
    drawGit();
    getState = () => ({ ...g });
    reset = () => $("reset1").click();
  }
  if (id.endsWith("e02")) {
    let built = false;
    restoreChecks(buildControls);
    const cfg = () =>
      Object.fromEntries(
        ["approved", "lock", "clean", "nonroot", "loopback"].map((k) => [
          k,
          $(k).checked,
        ]),
      );
    for (const k of ["approved", "lock", "clean"])
      $(k).onchange = () => {
        built = false;
        $("bout").textContent = "Inputs changed. Rebuild the image.";
      };
    $("build").onclick = () => {
      built = R.build(cfg());
      $("bout").textContent = built
        ? "Simulated image built."
        : "Build blocked: select approved digest, recorded inputs and clean context.";
    };
    $("run").onclick = () => {
      $("bout").textContent = R.run({ ...cfg(), built })
        ? "Simulated container running locally as non-root."
        : "Run blocked: requires built image, non-root user and loopback binding.";
    };
    $("reset2").onclick = () => {
      for (const k of Object.keys(cfg())) $(k).checked = false;
      built = false;
      $("bout").textContent = "No image yet.";
    };
    built = initialState?.built === true && R.build(cfg());
    if (built) $("bout").textContent = "Simulated image built.";
    getState = () => ({ ...cfg(), built });
    reset = () => $("reset2").click();
  }
  if (id.endsWith("e03")) {
    for (const k of R.gates) {
      let l = document.createElement("label"),
        i = document.createElement("input");
      i.type = "checkbox";
      i.id = prefix + "gate-" + k;
      i.onchange = drawRelease;
      l.append(
        i,
        " " +
          {
            tests: "Test evidence",
            build: "Build and image identifier",
            backup: "Backup evidence",
            restore: "Restore rehearsal",
            migration: "Migration evidence",
            smoke: "Smoke tests",
            rollback: "Compatibility and rollback plan",
          }[k],
      );
      $("gates").append(l);
    }
    function drawRelease() {
      const m = R.missing(
        Object.fromEntries(R.gates.map((k) => [k, $("gate-" + k).checked])),
      );
      $("rout").textContent = m.length
        ? "Blocked — missing: " + m.join(", ")
        : "All fictional gates present. Instructor approval and actual evidence still required.";
    }
    $("reset3").onclick = () => {
      R.gates.forEach((k) => ($("gate-" + k).checked = false));
      drawRelease();
    };
    drawRelease();
    const keys = R.gates.map((key) => "gate-" + key);
    restoreChecks(keys);
    drawRelease();
    getState = () => readChecks(keys);
    reset = () => $("reset3").click();
  }
  if (id.endsWith("e04")) {
    let validated = false;
    if (Object.hasOwn(R.scenarios, initialState?.scenario))
      $("scenario").value = initialState.scenario;
    if (
      Array.from($("action").options).some(
        (option) => option.value === initialState?.action,
      )
    )
      $("action").value = initialState.action;
    function trace() {
      let s = R.scenarios[$("scenario").value];
      $("trace").textContent =
        `Liveness ${s.health} · Readiness ${s.ready}\n${s.log}\n${s.failed}/${s.total} failed · error rate ${R.errorRate(s.total, s.failed)}% · duration ${s.ms} ms (fixture)`;
      validated = false;
      $("feedback").textContent = "Choose the next action.";
      $("repair").disabled = true;
    }
    $("scenario").onchange = trace;
    $("action").onchange = () => {
      validated = false;
      $("repair").disabled = true;
      $("feedback").textContent = "Check your new choice.";
    };
    $("check").onclick = () => {
      validated = $("action").value === R.scenarios[$("scenario").value].action;
      $("feedback").textContent = validated
        ? "Correct: action matches the evidence."
        : "Not yet: compare readiness, logs and duration.";
      $("repair").disabled = !validated || $("scenario").value === "healthy";
    };
    $("repair").onclick = () => {
      if (validated) {
        let old = $("scenario").value;
        $("scenario").value = "healthy";
        trace();
        $("feedback").textContent =
          "Fictional repair: " +
          old +
          " → healthy. Retest the real workflow separately.";
      }
    };
    $("reset4").onclick = () => {
      $("scenario").value = "healthy";
      $("action").value = "observe";
      trace();
    };
    trace();
    getState = () => ({
      scenario: $("scenario").value,
      action: $("action").value,
    });
    reset = () => $("reset4").click();
  }

  const listeners = new AbortController();
  const publish = () => onState?.(getState());
  for (const event of ["click", "change"])
    lab.addEventListener(event, publish, { signal: listeners.signal });
  return {
    getState,
    reset,
    destroy() {
      listeners.abort();
      lab.remove();
    },
  };
}

globalThis.WebWeek23 = { mount };
