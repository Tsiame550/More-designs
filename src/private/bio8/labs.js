export function mount(root, id, { initialState, onState } = {}) {
  const M = Bio8Models;
  const labs = document.createElement("div");
  const titles = [
    "Living things sorter",
    "Cell comparison",
    "Photosynthesis explorer",
    "Seed conditions",
    "Digestion journey",
    "Circulation journey",
    "Food web explorer",
    "Fair test planner",
  ];
  const lessons = [1, 5, 8, 12, 14, 16, 20, 24];
  const intro = [
    "What evidence helps you decide whether something is alive?",
    "What do typical leaf and animal cells share?",
    "What happens if a needed resource is in short supply?",
    "Can a seed begin growing without oxygen?",
    "Where does food go after you swallow?",
    "How does oxygen reach body cells?",
    "What direct links disappear if one species is missing?",
    "Which factor should change in a fair light experiment?",
  ];
  function build(i, markup) {
    const section = document.createElement("section");
    section.innerHTML = `<h2>${titles[i]}</h2><p>Predict first. ${intro[i]}</p>
 <p>Change the controls and observe the result. This simplified model uses fictional observations.</p>
 ${markup}<output role="status" aria-live="polite"></output>
 <div class="actions"><button type="button" data-reset>Reset activity</button></div>
 <p>Explain your prediction and what you observed in your own words. Opening the lab does not demonstrate mastery.</p>`;
    labs.append(section);
    return section;
  }
  const select = (id, label, opts) =>
    `<label for="${id}">${label}</label><select id="${id}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>`;
  const btn = (id, label) =>
    `<button type="button" id="${id}">${label}</button>`;
  const feedback = (s, t) => (s.querySelector("output").textContent = t);
  let s = build(
    0,
    select(
      "object",
      "Object",
      M.items.map((x, i) => [i, x[0]]),
    ) +
      select("group", "Your choice", [
        ["living", "Living"],
        ["once", "Once-living or made from living material"],
        ["never", "Never-living"],
      ]) +
      `<div class="actions">${btn("check-sort", "Check choice")}</div>`,
  );
  let n = s;
  const sort = () => {
    let r = M.classify(
      +n.querySelector("#object").value,
      n.querySelector("#group").value,
    );
    feedback(n, (r.correct ? "Correct. " : "Try again. ") + r.feedback);
  };
  n.querySelector("#check-sort").onclick = sort;
  n.querySelector("[data-reset]").onclick = () => {
    n.querySelector("#object").value = 0;
    n.querySelector("#group").value = "living";
    feedback(n, "Choose an object and a group.");
  };
  n.querySelector("[data-reset]").click();
  {
    const s = build(
      1,
      select("celltype", "Cell type", [
        ["plant", "Typical green leaf cell"],
        ["animal", "Typical animal cell"],
      ]) + select("cellpart", "Cell part", []),
    );
    const a = s.querySelector("#celltype"),
      b = s.querySelector("#cellpart");
    function read() {
      feedback(s, M.parts[a.value][b.value]);
    }
    function update() {
      b.replaceChildren(
        ...Object.keys(M.parts[a.value]).map((k) => new Option(k, k)),
      );
      read();
    }
    a.onchange = update;
    b.onchange = read;
    s.querySelector("[data-reset]").onclick = () => {
      a.value = "plant";
      update();
    };
    update();
  }
  {
    const sliders = ["Light", "Water", "Carbon dioxide"]
      .map(
        (a, i) =>
          `<label for="res${i}">${a}: <span id="val${i}">5</span> model units</label><input id="res${i}" type="range" min="0" max="10" value="5">`,
      )
      .join("");
    const s = build(
      2,
      sliders +
        '<p>Model sugar-making potential</p><meter id="potential" min="0" max="10" value="5" aria-label="Model sugar-making potential"></meter>',
    );
    const controls = [0, 1, 2].map((i) => s.querySelector("#res" + i));
    function update() {
      const vals = controls.map((x) => Number(x.value));
      vals.forEach((v, i) => (s.querySelector("#val" + i).textContent = v));
      const r = M.photosynthesis(...vals);
      s.querySelector("#potential").value = r.index;
      feedback(
        s,
        `Model index ${r.index}/10. Limiting resource(s): ${r.limits.join(", ")}. This simple minimum model assumes all other conditions are suitable; it is not a measured photosynthesis rate.`,
      );
    }
    controls.forEach((x) => (x.oninput = update));
    s.querySelector("[data-reset]").onclick = () => {
      controls.forEach((x) => (x.value = 5));
      update();
    };
    update();
  }
  {
    const s = build(
      3,
      ["Water available", "Oxygen available", "Suitable temperature"]
        .map(
          (v, i) =>
            `<label><input id="seed${i}" type="checkbox" checked> ${v}</label>`,
        )
        .join("") +
        '<svg viewBox="0 0 320 100" aria-label="Seed growth model"><ellipse cx="70" cy="48" rx="28" ry="18" fill="#a57449"/><path id="shoot" d="M95 48 Q150 68 180 88 M95 48 Q150 35 165 10" fill="none" stroke="#468b64" stroke-width="6" stroke-linecap="round"/><text x="220" y="50" fill="currentColor" font-size="14" id="seedstate"></text></svg>',
    );
    const c = [0, 1, 2].map((i) => s.querySelector("#seed" + i));
    function update() {
      let r = M.seed(...c.map((x) => x.checked));
      s.querySelector("#shoot").style.visibility = r.ready
        ? "visible"
        : "hidden";
      s.querySelector("#seedstate").textContent = r.ready
        ? "May grow"
        : "Waiting";
      feedback(
        s,
        r.ready
          ? "Conditions may support germination of a viable bean seed."
          : "Germination may be limited by missing " +
              r.missing.join(", ") +
              ".",
      );
    }
    c.forEach((x) => (x.onchange = update));
    s.querySelector("[data-reset]").onclick = () => {
      c.forEach((x) => (x.checked = true));
      update();
    };
    update();
  }
  function journey(i, stages) {
    const s = build(
      i,
      '<div class="stage" aria-label="Journey stages"></div><div class="actions">' +
        btn(`prev${i}`, "Previous step") +
        btn(`next${i}`, "Next step") +
        "</div>",
    );
    let step = 0;
    let prev = s.querySelector("#prev" + i),
      next = s.querySelector("#next" + i);
    function update() {
      s.querySelector(".stage").replaceChildren(
        ...stages.map(([v], j) => {
          let t = document.createElement("span");
          t.textContent = v;
          if (j === step) {
            t.className = "active";
            t.setAttribute("aria-current", "step");
          }
          return t;
        }),
      );
      feedback(
        s,
        `Step ${step + 1} of ${stages.length}: ${stages[step][0]}. ${stages[step][1]}`,
      );
      prev.disabled = step === 0;
      next.disabled = step === stages.length - 1;
    }
    prev.onclick = () => {
      step = Math.max(0, step - 1);
      update();
    };
    next.onclick = () => {
      step = Math.min(stages.length - 1, step + 1);
      update();
    };
    s.querySelector("[data-reset]").onclick = () => {
      step = 0;
      update();
    };
    s.restoreStep = (value) => {
      step = Math.max(0, Math.min(stages.length - 1, value));
      update();
    };
    s.readStep = () => step;
    update();
  }
  journey(4, M.digestion);
  journey(5, M.circulation);
  {
    const s = build(
      6,
      select("remove", "Temporarily remove one organism", [
        ["none", "None"],
        ...["Grass", "Grasshopper", "Mouse", "Bird", "Owl"].map((x) => [x, x]),
      ]) + '<div id="connections" aria-label="Active food web links"></div>',
    );
    const r = s.querySelector("#remove");
    function update() {
      let a = M.web(r.value);
      s.querySelector("#connections").replaceChildren(
        ...a.active.map((e) => {
          let p = document.createElement("p");
          p.textContent = e.join(" → ");
          return p;
        }),
      );
      feedback(
        s,
        r.value === "none"
          ? "All five feeding connections are shown."
          : `Direct connections removed: ${5 - a.active.length}. Connected organisms: ${[...new Set(a.affected)].join(", ")}. Real populations may respond in complex ways; this model does not predict population sizes.`,
      );
    }
    r.onchange = update;
    s.querySelector("[data-reset]").onclick = () => {
      r.value = "none";
      update();
    };
    update();
  }
  {
    const s = build(
      7,
      select("changed", "Factor changed", [
        ["light", "Light"],
        ["soil", "Soil"],
        ["water", "Water"],
      ]) +
        select("measured", "Factor measured", [
          ["height", "Plant height"],
          ["light", "Light level"],
          ["pot", "Pot colour"],
        ]) +
        "<fieldset><legend>Keep these conditions similar</legend>" +
        ["water", "soil", "temperature"]
          .map(
            (v) => `<label><input type="checkbox" value="${v}"> ${v}</label>`,
          )
          .join("") +
        "</fieldset>" +
        btn("fair-check", "Check plan"),
    );
    function check() {
      let r = M.fair(
        s.querySelector("#changed").value,
        s.querySelector("#measured").value,
        Array.from(s.querySelectorAll("input:checked")).map((x) => x.value),
      );
      feedback(
        s,
        r.ok
          ? "Good starting plan. Change light, measure growth, keep water, soil and temperature similar; use several plants and repeat."
          : "Try again: to investigate the effect of light on growth, change light, measure plant height, and control water, soil and temperature.",
      );
    }
    s.querySelector("#fair-check").onclick = check;
    s.querySelector("[data-reset]").onclick = () => {
      s.querySelector("#changed").value = "light";
      s.querySelector("#measured").value = "height";
      s.querySelectorAll("input").forEach((x) => (x.checked = false));
      feedback(s, "Choose your variables, then check the plan.");
    };
    s.querySelector("[data-reset]").click();
  }

  const index = Number(id.slice(-2)) - 1;
  const section = labs.children[index];
  if (!section || !/^bio8-e0[1-8]$/.test(id))
    throw Error("Unknown Biology laboratory");
  root.replaceChildren(section);
  const controls = [...section.querySelectorAll("select, input")];
  function read() {
    return {
      controls: controls.map((control) =>
        control.type === "checkbox" ? control.checked : control.value,
      ),
      step: section.readStep?.(),
    };
  }
  controls.forEach((control, index) => {
    const value = initialState?.controls?.[index];
    if (control.type === "checkbox" && typeof value === "boolean")
      control.checked = value;
    if (control.type === "range" && /^([0-9]|10)$/.test(value))
      control.value = value;
    if (
      control.tagName === "SELECT" &&
      [...control.options].some((option) => option.value === value)
    )
      control.value = value;
    if (value !== undefined)
      control.dispatchEvent(
        new Event(control.type === "range" ? "input" : "change"),
      );
  });
  if (Number.isInteger(initialState?.step))
    section.restoreStep?.(initialState.step);
  const controller = new AbortController();
  for (const event of ["input", "change", "click"])
    section.addEventListener(event, () => onState?.(read()), {
      signal: controller.signal,
    });
  return {
    destroy() {
      controller.abort();
      section.remove();
    },
  };
}
