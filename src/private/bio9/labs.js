export function mount(root, id, { initialState, onState } = {}) {
  const index = Number(id.slice(-2)) - 1;
  if (!/^bio9-e0[1-8]$/.test(id)) throw Error("Unknown Biology lab");
  const M = globalThis.Bio9;
  const area = document.createElement("section");
  root.append(area);
  const labs = [
    "Diffusion Explorer",
    "Microorganism Detective",
    "Breathing Model",
    "Reflex Signal Path",
    "Flower Reproduction Journey",
    "Inheritance Probability Lab",
    "Population Resource Model",
    "Quadrat Sampling Lab",
  ];
  const initial = () => ({
    left: 14,
    right: 2,
    clue: 0,
    choice: null,
    mode: "in",
    progress: 0,
    a: "Aa",
    b: "Aa",
    draws: [],
    food: 8,
    water: 5,
    space: 9,
    indices: [],
    revealed: false,
    message: "",
  });
  let S = initial();
  const saved = initialState ?? {};
  for (const [key, limit] of Object.entries({
    left: 40,
    right: 40,
    clue: 3,
    progress: 5,
    food: 10,
    water: 10,
    space: 10,
  })) {
    if (Number.isInteger(saved[key]) && saved[key] >= 0 && saved[key] <= limit)
      S[key] = saved[key];
  }
  if (["in", "out"].includes(saved.mode)) S.mode = saved.mode;
  if (Number.isInteger(saved.choice) && saved.choice >= 0 && saved.choice < 4)
    S.choice = saved.choice;
  for (const key of ["a", "b"])
    if (["AA", "Aa", "aa"].includes(saved[key])) S[key] = saved[key];
  if (Array.isArray(saved.draws))
    S.draws = saved.draws
      .slice(0, 100)
      .filter((value) => ["AA", "Aa", "aa"].includes(value));
  if (Array.isArray(saved.indices))
    S.indices = [
      ...new Set(
        saved.indices.filter(
          (value) => Number.isInteger(value) && value >= 0 && value < 16,
        ),
      ),
    ];
  S.revealed = saved.revealed === true && S.indices.length > 0;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  function publish() {
    const { message, ...draft } = S;
    onState?.(structuredClone(draft));
  }
  const svg = (body, label) =>
    `<svg class="diagram" viewBox="0 0 600 200" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const button = (label, id, disabled = false) =>
    `<button type="button" data-action="${id}" ${disabled ? "disabled" : ""}>${label}</button>`;
  const range = (label, id, value, min = 0, max = 10) =>
    `<label for="${id}">${label}: <span id="${id}-value">${value}</span></label><input type="range" id="${id}" min="${min}" max="${max}" value="${value}">`;
  const fb = (text) =>
    `<div class="feedback" role="status" aria-live="polite">${text}</div>`;
  function render() {
    const i = index;
    let content = "";
    if (i === 0) {
      const r = M.diffuse(S.left, S.right);
      const dots = (n, x) =>
        Array.from(
          { length: n },
          (_, j) =>
            `<circle cx="${x + (j % 6) * 38}" cy="${42 + Math.floor(j / 6) * 31}" r="9" fill="#2b76b5"/>`,
        ).join("");
      content = `<p>Predict which way particles will move overall. Set the starting counts, then take one or more model steps.</p>${range("Left side", "left", S.left, 0, 20)}${range("Right side", "right", S.right, 0, 20)}${svg(`<rect x="18" y="10" width="270" height="160" rx="10" fill="#dceef7" stroke="#527682"/><rect x="312" y="10" width="270" height="160" rx="10" fill="#dceef7" stroke="#527682"/>${dots(S.left, 39)}${dots(S.right, 333)}<text x="150" y="190" text-anchor="middle" fill="#183b48">Left: ${S.left}</text><text x="450" y="190" text-anchor="middle" fill="#183b48">Right: ${S.right}</text>`, `Two compartments: ${S.left} and ${S.right} particles`)}<div class="controls">${button("Take one step", "diffuse")}</div>${fb(`${r.direction}. Total particles: ${S.left + S.right}. This count model moves one net particle per step while counts differ by more than one. Odd totals leave a one-particle difference in this model. Real particles move randomly even at equilibrium.`)}`;
    }
    if (i === 1) {
      content = `<p>Read the fictional organism clue. Choose the group that matches its structure.</p><img class="diagram" alt="Illustrations of a bacterium, yeast, a protist and a mushroom" src="/bio9/assets/bio9-l04.svg"><h3>Clue ${S.clue + 1} of 4</h3><p>${M.clues[S.clue]}</p><div class="controls">${M.groups.map((x, j) => button(x, "micro-" + j)).join("")}</div>${fb(S.choice === null ? "Use the presence of a nucleus, cell structure or need for a host cell." : S.choice === S.clue ? `Correct: ${M.groups[S.clue]}. ${M.clues[S.clue]}` : `Try again. ${M.clues[S.clue]}`)}<div class="controls">${button("Previous clue", "prev", S.clue === 0)}${button("Next clue", "next", S.clue === 3)}</div>`;
    }
    if (i === 2) {
      const b = M.breathing(S.mode),
        flat = b.flat;
      content = `<p>Predict how chest volume and pressure change. Choose a normal breath in or out.</p><div class="controls">${button("Breathe in (model)", "in", flat)}${button("Breathe out (model)", "out", !flat)}</div>${svg(`<rect x="155" y="12" width="290" height="174" rx="38" fill="#f3e6e1" stroke="#925f59" stroke-width="3"/><ellipse cx="241" cy="94" rx="57" ry="${flat ? 62 : 43}" fill="#e0a7aa" stroke="#9a4d54"/><ellipse cx="359" cy="94" rx="57" ry="${flat ? 62 : 43}" fill="#e0a7aa" stroke="#9a4d54"/><path d="M300 5 V54 L241 78 M300 54 L359 78" stroke="#6e8d9c" stroke-width="9" fill="none"/><path d="M165 166 Q300 ${flat ? 180 : 89} 435 166" stroke="#aa6b26" stroke-width="7" fill="none"/><text x="30" y="28" fill="#183b48">${flat ? "IN" : "OUT"}</text><path d="${flat ? "M125 50 L125 102 L115 88 M125 102 L135 88" : "M125 102 L125 50 L115 64 M125 50 L135 64"}" stroke="#2675aa" stroke-width="4" fill="none"/>`, flat ? "Chest expands, diaphragm flattens" : "Chest space decreases, diaphragm domes")}${fb(`Chest volume: ${b.volume}. Lung pressure during airflow: ${b.pressure}. ${b.flow}. At the end of a normal breath, pressure equalises.`)}<p>Do not change your own breathing for this activity; use the model controls.</p>`;
    }
    if (i === 3 || i === 4) {
      const seq = i === 3 ? M.reflex : M.flower,
        scrambled = i === 3 ? [2, 4, 0, 3, 1] : [3, 1, 4, 0, 2];
      content = `<p>${i === 3 ? "Build a simple reflex signal route. Select the next part in the correct order." : "Follow a successful flowering-plant reproduction sequence. Pollination does not guarantee fertilisation."}</p><img class="diagram" src="/bio9/assets/bio9-l${i === 3 ? "12" : "15"}.svg" alt="${i === 3 ? "Reflex pathway diagram" : "Flower reproduction diagram"}"><div aria-label="Completed steps">${seq.map((x, j) => `<span class="step ${j < S.progress ? "done" : ""}">${j < S.progress ? x : `Step ${j + 1}`}</span>`).join("")}</div><div class="controls">${scrambled.map((j) => button(seq[j], "order-" + j, j < S.progress)).join("")}</div>${fb(S.message || (S.progress === seq.length ? "Sequence complete. Explain why the order matters." : "Which event happens first?"))}`;
    }
    if (i === 5) {
      const r = M.cross(S.a, S.b);
      content = `<p>Choose two parent allele pairs for a fictional single-gene plant feature. The model assumes equally likely gametes.</p><label for="a">Parent 1</label><select id="a">${["AA", "Aa", "aa"].map((x) => `<option ${x === S.a ? "selected" : ""}>${x}</option>`).join("")}</select><label for="b">Parent 2</label><select id="b">${["AA", "Aa", "aa"].map((x) => `<option ${x === S.b ? "selected" : ""}>${x}</option>`).join("")}</select><div class="grid">${r.boxes.map((x) => `<div class="panel" style="text-align:center">${x}</div>`).join("")}</div>${fb(`Chance of aa: ${r.aa * 100}%. Each box is one equally likely outcome.`)}<div class="controls">${button("Simulate one offspring", "draw", S.draws.length >= 100)}${button("Clear offspring", "clear")}</div><p>Observed model offspring: ${S.draws.length}; aa: ${S.draws.filter((x) => x === "aa").length}. Random results do not have to match the exact predicted fraction.</p>`;
    }
    if (i === 6) {
      let r = M.resource(S.food, S.water, S.space);
      content = `<p>Set fictional resource capacities. Each value represents the number of model animals that resource could support.</p>${range("Food", "food", S.food)}${range("Water", "water", S.water)}${range("Space", "space", S.space)}<div class="track"><div class="bar" style="width:${r.support * 10}%"></div></div>${fb(`Model support: ${r.support} animals. Limiting resource(s): ${r.limits.join(", ")}. Change one resource and explain why increasing a different resource may not help.`)}<p>This minimum-resource model ignores interactions, time and many other ecological factors.</p>`;
    }
    if (i === 7) {
      const r = M.sample(S.indices);
      content = `<p>Choose numbered 1 m² plots before seeing their counts. Reveal the selected plots to estimate plant density in the fictional 16 m² field.</p><div class="grid">${M.field.map((x, j) => `<button type="button" class="${S.indices.includes(j) ? "selected" : ""}" aria-pressed="${S.indices.includes(j)}" data-action="plot-${j}" ${S.revealed ? "disabled" : ""}>${j + 1}${S.revealed && S.indices.includes(j) ? `: ${x}` : ""}</button>`).join("")}</div><div class="controls">${button("Reveal counts", "reveal", S.indices.length === 0 || S.revealed)}${button("New sample", "new")}</div>${fb(S.revealed ? `Sample counts: ${r.counts.join(", ")}. Mean: ${r.mean.toFixed(2)} plants/m². Estimated total: ${r.estimate.toFixed(1)} plants in 16 m². Compare samples and discuss uncertainty.` : `${S.indices.length} plots selected. Plan a spread-out or randomly chosen sample before revealing counts.`)}`;
    }
    area.innerHTML = `<h2>${labs[i]}</h2>${content}<div class="controls">${button("Reset laboratory", "reset")}</div>`;
  }
  area.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest("button[data-action]");
      if (!b) return;
      const a = b.dataset.action,
        i = index;
      if (a === "reset") S = initial();
      else if (a === "diffuse") [S.left, S.right] = M.step(S.left, S.right);
      else if (a.startsWith("micro-")) S.choice = Number(a.split("-")[1]);
      else if (a === "prev" || a === "next") {
        S.clue += a === "prev" ? -1 : 1;
        S.choice = null;
      } else if (a === "in" || a === "out") S.mode = a;
      else if (a.startsWith("order-")) {
        const seq = i === 3 ? M.reflex : M.flower;
        const j = Number(a.split("-")[1]);
        const r = M.next(seq, S.progress, seq[j]);
        S.progress = r.progress;
        S.message = r.correct
          ? S.progress === seq.length
            ? "Sequence complete! Explain the pathway."
            : `Correct. Next, what follows ${seq[j]}?`
          : "Not the next step. Look at the route and try again.";
      } else if (a === "draw") {
        const r = M.cross(S.a, S.b);
        S.draws.push(r.boxes[Math.floor(Math.random() * 4)]);
      } else if (a === "clear") S.draws = [];
      else if (a.startsWith("plot-")) {
        const j = Number(a.split("-")[1]);
        S.indices = S.indices.includes(j)
          ? S.indices.filter((x) => x !== j)
          : [...S.indices, j];
      } else if (a === "reveal") S.revealed = true;
      else if (a === "new") {
        S.indices = [];
        S.revealed = false;
      }
      render();
      const replacement = area.querySelector(`[data-action="${a}"]`);
      if (replacement && !replacement.disabled) replacement.focus();
      else {
        const title = area.querySelector("h2");
        title.tabIndex = -1;
        title.focus();
      }
      publish();
    },
    options,
  );
  area.addEventListener(
    "change",
    (e) => {
      const k = e.target.id;
      if (["left", "right", "food", "water", "space"].includes(k)) {
        S[k] = Number(e.target.value);
        render();
        area.querySelector("#" + k).focus();
      } else if (k === "a" || k === "b") {
        S[k] = e.target.value;
        S.draws = [];
        render();
        area.querySelector("#" + k).focus();
      }
      publish();
    },
    options,
  );
  area.addEventListener(
    "input",
    (e) => {
      const label = area.querySelector("#" + e.target.id + "-value");
      if (label) label.textContent = e.target.value;
    },
    options,
  );
  render();
  return {
    destroy() {
      abort.abort();
      area.remove();
    },
  };
}
