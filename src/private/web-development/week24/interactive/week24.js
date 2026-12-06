const C = globalThis.Capstone;
const titles = [
  "Scope Prioritizer",
  "Architecture Review",
  "Evidence Checklist",
  "Interview and Debugging Practice",
];
let sequence = 0;
const initial = () => ({
  scope: [],
  architecture: Array(4).fill(null),
  evidence: Array(7).fill("missing"),
  cards: Array(8).fill(null),
  card: 0,
});
const validAnswers = (value, length) =>
  Array.isArray(value) &&
  value.length === length &&
  value.every(
    (answer) =>
      answer === null ||
      (Number.isInteger(answer) && answer >= 0 && answer < 3),
  );
function el(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text !== null) node.textContent = text;
  for (const [name, value] of Object.entries(attrs))
    node.setAttribute(name, value);
  return node;
}
function mount(root, id, { initialState, onState } = {}) {
  const current = [
    "webdev-w24-e01",
    "webdev-w24-e02",
    "webdev-w24-e03",
    "webdev-w24-e04",
  ].indexOf(id);
  if (current < 0) throw new Error("Unknown Week 24 laboratory");
  const prefix = "wd24-" + ++sequence + "-";
  const key = ["scope", "architecture", "evidence", "cards"][current];
  const state = initial();
  const saved = initialState?.[key];
  if (current === 0 && Array.isArray(saved))
    state.scope = C.features
      .filter((feature) => saved.includes(feature.id))
      .map((feature) => feature.id);
  if (current === 1 && validAnswers(saved, 4)) state.architecture = [...saved];
  if (
    current === 2 &&
    Array.isArray(saved) &&
    saved.length === 7 &&
    saved.every((v) => ["missing", "model", "actual"].includes(v))
  )
    state.evidence = [...saved];
  if (current === 3 && validAnswers(saved, 8)) state.cards = [...saved];
  if (
    current === 3 &&
    Number.isInteger(initialState?.card) &&
    initialState.card >= 0 &&
    initialState.card < 8
  )
    state.card = initialState.card;
  const container = el("section", null, {
    class: "wd24-lab",
    "aria-labelledby": prefix + "title",
  });
  const lab = el("div", null);
  const resetButton = el("button", "Reset this laboratory", { type: "button" });
  const status = el("p", "", { role: "status" });
  container.append(lab, resetButton, status);
  root.append(container);
  const getState = () => ({
    [key]: [...state[key]],
    ...(current === 3 && { card: state.card }),
  });
  const save = () => onState?.(getState());
  function render() {
    lab.replaceChildren(
      el("h2", titles[current], { id: prefix + "title" }),
      el(
        "p",
        "Fictional practice model. Real evidence and mastery require instructor review.",
      ),
    );
    [scope, architecture, evidence, cards][current]();
  }
  function output(id) {
    return el("div", "", {
      class: "output",
      id: prefix + id,
      role: "status",
      "aria-live": "polite",
    });
  }
  function scope() {
    lab.append(
      el(
        "p",
        "Choose a feasible release. Effort budget: 9 fictional points. Required features include permissions and persistence.",
      ),
    );
    let bar = el("div", null, { class: "bar", "aria-hidden": "true" }),
      fill = el("div", null, { class: "fill" });
    bar.append(fill);
    lab.append(bar);
    let out = output("scope-result");
    function update() {
      let s = C.scope(state.scope);
      fill.style.width = Math.min(100, (s.cost / 9) * 100) + "%";
      out.textContent = `Effort ${s.cost}/9. Remaining: ${s.remaining}.\n${s.ready ? "Required scope fits. Ready for instructor review." : "Scope blocked."}${s.missing.length ? "\nMissing required: " + s.missing.join("; ") : ""}${s.cost > 9 ? "\nRemove optional work to reduce effort." : ""}`;
      save();
    }
    for (let f of C.features) {
      let line = el("div", null, { class: "row" }),
        label = el("label", null),
        inp = el("input", null, {
          type: "checkbox",
          id: prefix + "feature-" + f.id,
        });
      inp.checked = state.scope.includes(f.id);
      label.append(
        inp,
        el("span", f.name + (f.required ? " (required)" : " (optional)")),
      );
      line.append(label, el("span", f.cost + " pts"));
      inp.addEventListener("change", () => {
        state.scope = state.scope.filter((v) => v !== f.id);
        if (inp.checked) state.scope.push(f.id);
        update();
      });
      lab.append(line);
    }
    lab.append(out);
    update();
  }
  function question(items, i, values, container, group) {
    let q = items[i],
      f = el("fieldset", null),
      legend = el("legend", q.q);
    f.append(legend);
    let out = output(group + "-feedback-" + i);
    function update() {
      let a = values[i];
      out.textContent =
        a === null
          ? "Choose an answer to see reasoning."
          : (C.feedback(items, i, a).correct ? "Correct. " : "Not quite. ") +
            q.why;
      save();
    }
    q.options.forEach((v, j) => {
      let label = el("label", null),
        inp = el("input", null, {
          type: "radio",
          name: prefix + group + i,
          value: j,
        });
      inp.checked = values[i] === j;
      label.append(inp, el("span", v));
      inp.addEventListener("change", () => {
        values[i] = j;
        update();
      });
      f.append(label);
    });
    f.append(out);
    container.append(f);
    update();
  }
  function architecture() {
    lab.append(
      el(
        "p",
        "Review each fictional architecture decision. These are conceptual questions, not a live security audit.",
      ),
    );
    C.architecture.forEach((_, i) =>
      question(C.architecture, i, state.architecture, lab, "arch"),
    );
  }
  function evidence() {
    lab.append(
      el(
        "p",
        "Record the kind of evidence you have. Selecting “Actual evidence recorded” is a self-report, not validation.",
      ),
    );
    let out = output("evidence-result");
    function update() {
      let s = C.evidence(state.evidence);
      out.textContent = `Actual claims: ${s.actual}/7. Model only: ${s.model}. Missing: ${s.missing}.\n${s.readyForReview ? "All categories claimed. Instructor must inspect actual evidence." : "Evidence incomplete. Do not claim mastery."}`;
      save();
    }
    C.gates.forEach((g, i) => {
      let row = el("div", null, { class: "row" }),
        id = prefix + "evidence-" + i,
        label = el("label", g, { for: id }),
        select = el("select", null, { id });
      [
        ["missing", "Missing"],
        ["model", "Model only"],
        ["actual", "Actual evidence recorded"],
      ].forEach(([v, t]) => select.append(el("option", t, { value: v })));
      select.value = state.evidence[i];
      select.addEventListener("change", () => {
        state.evidence[i] = select.value;
        update();
      });
      row.append(label, select);
      lab.append(row);
    });
    lab.append(out);
    update();
  }
  function cards() {
    lab.append(
      el(
        "p",
        `Card ${state.card + 1} of 8. Explain your answer before choosing. This is practice, not a hiring assessment.`,
      ),
    );
    question(C.cards, state.card, state.cards, lab, "card");
    let buttons = el("div", null, { class: "buttons" });
    for (let [label, step] of [
      ["Previous card", -1],
      ["Next card", 1],
    ]) {
      let b = el("button", label, { type: "button" });
      b.disabled = state.card + step < 0 || state.card + step >= C.cards.length;
      b.addEventListener("click", () => {
        state.card += step;
        save();
        render();
        let h = lab.querySelector("h2");
        h.tabIndex = -1;
        h.focus();
      });
      buttons.append(b);
    }
    lab.append(buttons);
  }
  function reset() {
    state[key] = initial()[key];
    state.card = 0;
    render();
    status.textContent = "This laboratory was reset.";
  }
  resetButton.addEventListener("click", reset);
  render();
  return { getState, reset, destroy: () => container.remove() };
}
globalThis.WebWeek24 = { mount };
