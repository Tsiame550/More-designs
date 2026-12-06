import { Bio11 } from "./models.js";

export function mount(root, id, { initialState, onState } = {}) {
  const index = Number(id.slice(-2)) - 1;
  if (!/^bio11-e0[1-8]$/.test(id)) throw Error("Unknown Biology lab");
  const panel = document.createElement("section");
  panel.setAttribute("aria-labelledby", "heading");
  panel.innerHTML = `<h2 id="heading"></h2><p id="intro"></p><div id="controls" class="controls"></div><div id="visual" class="viz"></div><div id="result" role="status" aria-live="polite"></div><p id="note" class="note"></p><div class="buttons"><button id="reset">Reset laboratory</button></div>`;
  root.append(panel);

  const M = Bio11,
    $ = (id) => panel.querySelector("#" + id),
    fmt = (n) =>
      n === null
        ? "not yet available"
        : Number(n.toFixed(2)).toLocaleString("en-US");
  const labs = [
    [
      "Chromosome Count Explorer",
      "Choose an even number of chromosomes in a model body cell. Predict the chromosome count after each division.",
      "This counts chromosomes per nucleus, not DNA molecules. It is a simplified model of normal division.",
    ],
    [
      "Inheritance Probability Lab",
      "Choose the two fictional flower parent genotypes. Compare the possible offspring combinations.",
      "Assumes complete dominance, equal gamete probabilities and a single gene. Probabilities do not guarantee the outcomes of a small family.",
    ],
    [
      "Moth Selection Model",
      "Compare the two colour forms against a light or dark background. Predict which will have a larger share of survivors.",
      "The 75% and 25% survival probabilities are invented and rounded to counts. This is a model, not measured moth data or a prediction of real survival.",
    ],
    [
      "Frequency Graph Explorer",
      "Change the number of dark moths and total population in two fictional generations.",
      "A difference in proportions does not demonstrate the cause. These are fictional counts.",
    ],
    [
      "Energy Transfer Explorer",
      "Change the starting energy and the two transfer efficiencies. Compare the three feeding levels.",
      "Energy transfer efficiency varies. This is invented energy accounting, not field data. Energy not transferred into new biomass has other pathways including heat and waste.",
    ],
    [
      "Population Change Lab",
      "Change births, deaths, arrivals and departures. Calculate the next population.",
      "The model is a one-period accounting equation, not a forecast; removal cannot exceed available individuals.",
    ],
    [
      "Virtual Quadrat Survey",
      "Choose four distinct 1 m² plots before revealing their plant counts. Estimate abundance in a 100 m² habitat.",
      "The 16 plots are fictional. Selecting locations without looking at counts helps reduce selection bias, but is not itself random sampling. Estimates have uncertainty.",
    ],
    [
      "Measurement and Graph Lab",
      "Adjust four fictional height measurements. Compare mean and range and observe the bars.",
      "Do not automatically delete unusual data. All measurements are invented; use consistent units and record limitations.",
    ],
  ];
  const defaults = [
    { n: 4 },
    { a: "Pp", b: "Pp" },
    { light: 20, dark: 20, background: "dark" },
    { a: 20, t1: 80, b: 30, t2: 60 },
    { initial: 8000, p1: 15, p2: 10 },
    { start: 100, births: 18, deaths: 8, arrivals: 3, departures: 5 },
    { indices: [], revealed: false },
    { v1: 4, v2: 5, v3: 5, v4: 6 },
  ];
  let state = structuredClone(defaults[index]);
  const saved = initialState ?? {};
  for (const [key, value] of Object.entries(state)) {
    const candidate = saved[key];
    if (typeof value === "number" && Number.isFinite(candidate))
      state[key] = candidate;
  }
  for (const key of ["a", "b"])
    if (index === 1 && ["PP", "Pp", "pp"].includes(saved[key]))
      state[key] = saved[key];
  if (index === 2 && ["light", "dark"].includes(saved.background))
    state.background = saved.background;
  if (index === 6 && Array.isArray(saved.indices)) {
    state.indices = [
      ...new Set(
        saved.indices.filter(
          (value) => Number.isInteger(value) && value >= 0 && value < 16,
        ),
      ),
    ].slice(0, 4);
    state.revealed = saved.revealed === true && state.indices.length === 4;
  }
  const publish = () => onState?.(structuredClone(state));
  function reset() {
    state = structuredClone(defaults[index]);
    draw();
    publish();
  }
  $("reset").addEventListener("click", reset);
  function slider(key, label, min, max, step = 1) {
    const wrap = document.createElement("div"),
      l = document.createElement("label"),
      inp = document.createElement("input"),
      out = document.createElement("output");
    l.htmlFor = key;
    l.textContent = label;
    inp.id = key;
    inp.type = "range";
    inp.min = min;
    inp.max = max;
    inp.step = step;
    inp.value = state[key];
    state[key] = +inp.value;
    out.textContent = state[key];
    out.htmlFor = key;
    inp.addEventListener("input", () => {
      state[key] = +inp.value;
      out.textContent = inp.value;
      if (index === 3) {
        if (key === "t1" && state.a > state.t1) {
          state.a = state.t1;
          updateCount("a", state.t1);
        }
        if (key === "t2" && state.b > state.t2) {
          state.b = state.t2;
          updateCount("b", state.t2);
        }
        if (key === "t1" || key === "t2")
          updateCount(key === "t1" ? "a" : "b", state[key]);
      }
      render();
      publish();
    });
    wrap.append(l, inp, out);
    $("controls").append(wrap);
  }
  function updateCount(id, max) {
    const el = $(id);
    el.max = max;
    el.value = state[id];
    el.nextElementSibling.textContent = state[id];
  }
  function select(key, label, options) {
    const wrap = document.createElement("div"),
      l = document.createElement("label"),
      s = document.createElement("select");
    l.htmlFor = key;
    l.textContent = label;
    s.id = key;
    options.forEach((x) => {
      const o = document.createElement("option");
      o.value = x;
      o.textContent = x;
      s.append(o);
    });
    s.value = state[key];
    s.addEventListener("change", () => {
      state[key] = s.value;
      render();
      publish();
    });
    wrap.append(l, s);
    $("controls").append(wrap);
  }
  function svg(body, description) {
    return `<svg class="diagram" viewBox="0 0 640 230" role="img" aria-label="${description}" xmlns="http://www.w3.org/2000/svg"><rect width="640" height="230" rx="10" fill="#f1f6f4"/>${body}</svg>`;
  }
  function t(x, y, s, sz = 17) {
    return `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" text-anchor="middle" font-size="${sz}" fill="#15394b">${s}</text>`;
  }
  function chart(labels, values, unit) {
    const max = Math.max(1, ...values),
      w = 480 / values.length;
    let body =
      '<path d="M50 22 V186 H620" fill="none" stroke="#426071" stroke-width="2"/>';
    values.forEach((v, i) => {
      const x = 72 + i * w,
        h = (140 * v) / max;
      body +=
        `<rect x="${x}" y="${186 - h}" width="${Math.min(95, w - 20)}" height="${h}" fill="${["#2879a7", "#287b59", "#bd7b26", "#79569f"][i % 4]}" rx="3"/>` +
        t(x + Math.min(95, w - 20) / 2, 178 - h, fmt(v), 15) +
        t(x + Math.min(95, w - 20) / 2, 207, labels[i], 14);
    });
    return svg(
      body + t(320, 18, unit, 15),
      `Bar chart of ${unit}; values are listed in the result.`,
    );
  }
  function draw() {
    const [title, intro, note] = labs[index];
    $("heading").textContent = title;
    $("intro").textContent = intro;
    $("note").textContent = note;
    $("controls").replaceChildren();
    switch (index) {
      case 0:
        slider("n", "Body cell chromosomes", 2, 48, 2);
        break;
      case 1:
        select("a", "Parent A", ["PP", "Pp", "pp"]);
        select("b", "Parent B", ["PP", "Pp", "pp"]);
        break;
      case 2:
        slider("light", "Starting light moths", 0, 100);
        slider("dark", "Starting dark moths", 0, 100);
        select("background", "Background", ["light", "dark"]);
        break;
      case 3:
        slider("a", "Generation 1 dark count", 0, state.t1);
        slider("t1", "Generation 1 total", 1, 200);
        slider("b", "Generation 2 dark count", 0, state.t2);
        slider("t2", "Generation 2 total", 1, 200);
        break;
      case 4:
        slider("initial", "Starting energy (kJ)", 0, 10000, 100);
        slider("p1", "First transfer (%)", 0, 100);
        slider("p2", "Second transfer (%)", 0, 100);
        break;
      case 5:
        slider("start", "Starting population", 0, 200);
        slider("births", "Births", 0, 100);
        slider("deaths", "Deaths", 0, 100);
        slider("arrivals", "Arrivals", 0, 100);
        slider("departures", "Departures", 0, 100);
        break;
      case 6:
        break;
      case 7:
        ["v1", "v2", "v3", "v4"].forEach((k, i) =>
          slider(k, `Measurement ${i + 1} (cm)`, 0, 20),
        );
        break;
    }
    render();
  }
  function render() {
    let result = "",
      visual = "";
    const s = state;
    try {
      switch (index) {
        case 0: {
          const r = M.chromosomes(s.n);
          visual = chart(
            ["Body cell", "Mitosis", "Meiosis"],
            [s.n, r.mitosis[0], r.meiosis[0]],
            "Chromosomes per nucleus",
          );
          result = `Mitosis: 2 nuclei, ${r.mitosis[0]} chromosomes each.\nMeiosis: 4 nuclei, ${r.meiosis[0]} chromosomes each.\nFertilisation restores ${r.fertilisation} chromosomes.`;
          break;
        }
        case 1: {
          const r = M.cross(s.a, s.b);
          visual = `<table aria-label="Punnett square"><thead><tr><th scope="col">Gametes</th>${[...s.b].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${[
            ...s.a,
          ]
            .map(
              (x, i) =>
                `<tr><th scope="row">${x}</th>${r.grid
                  .slice(i * 2, i * 2 + 2)
                  .map(
                    (y) =>
                      `<td class="${y === "pp" ? "recessive" : "dominant"}">${y}</td>`,
                  )
                  .join("")}</tr>`,
            )
            .join("")}</tbody></table>`;
          result = `Purple: ${r.purple}%. White: ${r.white}%. Four equally likely combinations: ${r.grid.join(", ")}.`;
          break;
        }
        case 2: {
          const r = M.selection(s.light, s.dark, s.background);
          visual = chart(
            ["Light start", "Dark start", "Light survive", "Dark survive"],
            [s.light, s.dark, r.light, r.dark],
            "Fictional moth counts",
          );
          result = `Survivors: ${r.light} light, ${r.dark} dark. Dark share: ${r.share === null ? "undefined (no survivors)" : fmt(r.share) + "%"}.`;
          break;
        }
        case 3: {
          const a = M.frequency(s.a, s.t1),
            b = M.frequency(s.b, s.t2);
          visual = chart(["Gen 1", "Gen 2"], [a, b], "Dark share (%)");
          result = `Generation 1: ${fmt(a)}%. Generation 2: ${fmt(b)}%. Change: ${fmt(b - a)} percentage points.`;
          break;
        }
        case 4: {
          const r = M.energy(s.initial, s.p1, s.p2);
          visual = chart(
            ["Producers", "Herbivores", "Next level"],
            r,
            "Energy (kJ)",
          );
          result = `Producers: ${fmt(r[0])} kJ. Herbivores: ${fmt(r[1])} kJ. Next level: ${fmt(r[2])} kJ.`;
          break;
        }
        case 5: {
          const r = M.population(
            s.start,
            s.births,
            s.deaths,
            s.arrivals,
            s.departures,
          );
          visual = chart(["Start", "Next"], [s.start, r], "Individuals");
          result = `New population: ${r}. Net change: ${r - s.start}.`;
          break;
        }
        case 6: {
          const r = M.sample(s.indices);
          result = s.revealed
            ? `Selected ${s.indices.length} m². Count: ${r.sum}. Density: ${fmt(r.density)} plants/m². Estimate: ${fmt(r.estimate)} plants.`
            : `Selected ${s.indices.length} of 4 plots. Reveal after choosing all four.`;
          break;
        }
        case 7: {
          const vals = [s.v1, s.v2, s.v3, s.v4],
            r = M.stats(vals);
          visual = chart(["1", "2", "3", "4"], vals, "Height (cm)");
          result = `Mean: ${fmt(r.mean)} cm. Range: ${fmt(r.range)} cm.`;
          break;
        }
      }
    } catch (e) {
      result = e.message;
      visual = "";
    }
    $("result").textContent = result;
    $("visual").innerHTML = visual;
    if (index === 6) {
      const g = document.createElement("div");
      g.className = "plot-grid";
      M.plots.forEach((v, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent =
          s.revealed && s.indices.includes(i)
            ? `Plot ${i + 1}: ${v}`
            : `Plot ${i + 1}`;
        b.setAttribute("aria-pressed", String(s.indices.includes(i)));
        b.disabled =
          s.revealed || (!s.indices.includes(i) && s.indices.length === 4);
        b.onclick = () => {
          s.indices = s.indices.includes(i)
            ? s.indices.filter((x) => x !== i)
            : [...s.indices, i];
          render();
          publish();
          const current = $("visual").querySelectorAll("button")[i];
          if (!current.disabled) current.focus();
        };
        g.append(b);
      });
      const b = document.createElement("button");
      b.id = "reveal";
      b.type = "button";
      b.textContent = "Reveal selected counts";
      b.disabled = s.revealed || s.indices.length !== 4;
      b.onclick = () => {
        s.revealed = true;
        render();
        publish();
        $("reset").focus();
      };
      $("visual").append(g, b);
    }
  }

  draw();
  return {
    destroy() {
      panel.remove();
    },
  };
}
