import { labs as week16Labs } from './java-week16-lab-data.js';
import { labs as week15Labs } from './java-week15-lab-data.js';
import { labs as week14Labs } from './java-week14-lab-data.js';
import { labs as week13Labs } from './java-week13-lab-data.js';
import { labs as week12Labs } from './java-week12-lab-data.js';
import { labs as week11Labs } from './java-week11-lab-data.js';
import { labs } from "./java-week10-lab-data.js";

class Week10Lab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const shadow = this.attachShadow({ mode: "open" });
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = new URL("./java-week10-lab.css", import.meta.url).href;
    const root = document.createElement("section");
    root.className = "w10-lab";
    shadow.append(stylesheet, root);
    this.restore(null);
  }

  restore(snapshot) {
    const root = this.shadowRoot.querySelector("section");
    const previous = root.querySelector("input");
    const draft = previous && !previous.disabled && !this.clearDraft ? previous.value : "";
    root.replaceChildren();
    const week16 = this.localName === "java-week16-lab";
    const week15 = this.localName === "java-week15-lab";
    const week14 = this.localName === "java-week14-lab";
    const week13 = this.localName === "java-week13-lab";
    const week12 = this.localName === "java-week12-lab";
    const collections = this.localName === "java-week10-lab";
    const models = collections ? labs : week16 ? week16Labs : week15 ? week15Labs : week14 ? week14Labs : week13 ? week13Labs : week12 ? week12Labs : week11Labs;
    const model = models[Number(this.getAttribute("component")) - 1];
    if (!model) return;
    const { id } = model;
    const { scenario, step } = snapshot?.state || { scenario: 0, step: 0 };
    const { feedback: result, view } = snapshot || {};
    const selected = model.options[scenario];
    const send = (action, value = "") => {
      this.clearDraft = ["field:scenario", "retry", "reset"].includes(action);
      return this.dispatchEvent(
        new CustomEvent("learning-experiment-state", {
          detail: { action, value },
          bubbles: true,
          composed: true,
        }),
      );
    };
    const create = (tag, cls, text, parent = root) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text !== undefined) el.textContent = text;
      parent.append(el);
      return el;
    };
    create("div", "eyebrow", "INTERACTIVE LAB " + id + " · SIMULATION");
    create("h3", "", model.title);
    create(
      "p",
      "muted",
      "Choose a situation, predict the result, then follow the steps. This simulation shows how the state changes at each step.",
    );
    const selLabel = create("label", "", "Choose a situation");
    const select = create("select", "", undefined, selLabel);
    select.setAttribute("aria-label", "Choose a situation");
    for (const s of model.options) {
      const o = create("option", "", s.label, select);
      o.value = s.id;
    }
    const q = create("p", "question", "");
    const label = create("label", "", "Your prediction");
    const input = create("input", "", undefined, label);
    input.setAttribute("aria-label", "Your prediction");
    const submit = create("button", "primary", "Submit prediction");
    const retry = create("button", "", "Try again");
    retry.hidden = true;
    const feedback = create("div", "", undefined);
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    const code = create("pre", "code", "");
    const items = create("div", "items");
    items.setAttribute("aria-label", collections ? "Visual collection state" : "Visual execution state");
    const extra = create("p", "muted", "");
    const note = create("div", "note", "");
    const consoleBox = create("div", "console");
    create("div", "eyebrow", "SIMULATED RESULT", consoleBox);
    const out = create("div", "output", "", consoleBox);
    out.setAttribute("aria-live", "polite");
    const counter = create("p", "muted", "");
    const controls = create("div", "controls");
    const prev = create("button", "", "Previous", controls),
      next = create("button", "primary", "Next step", controls),
      reset = create("button", "", "Reset", controls);

    select.value = selected.id;
    select.dataset.field = "scenario";
    select.onchange = () => send("field:scenario", select.value);
    q.textContent = selected.question;
    input.dataset.experimentPrediction = "";
    input.maxLength = 500;
    input.value = result?.submitted || draft;
    input.disabled = Boolean(result);
    submit.dataset.action = "check";
    submit.disabled = Boolean(result) || !input.value.trim();
    input.oninput = () => {
      submit.disabled = !input.value.trim();
    };
    input.onkeydown = (event) => {
      if (event.key === "Enter" && !submit.disabled) {
        event.preventDefault();
        submit.click();
      }
    };
    submit.onclick = () => send("check", input.value);
    retry.hidden = !result;
    retry.dataset.action = "retry";
    retry.onclick = () => send("retry");
    if (result) {
      feedback.className = result.ok ? "good" : "bad";
      feedback.textContent = [
        result.ok ? "Correct — 1/1" : "Incorrect — 0/1",
        "Your answer: " + result.submitted,
        "Correct answer: " + result.expected,
        result.why,
      ].join("\n");
    }
    const frame = view?.frame;
    code.textContent = frame?.code || "";
    note.textContent = frame?.description || "";
    extra.textContent = frame?.extra || "";
    out.textContent = frame?.output || "No result yet";
    counter.textContent =
      "Step " + (step + 1) + " of " + ((view?.lastStep ?? 0) + 1);
    if (!frame?.items.length) create("span", "muted", collections ? "No elements" : "No values yet", items);
    frame?.items.forEach((value, index) => {
      if (collections && id === "I02" && selected.id.startsWith("linkedlist") && index > 0)
        create("span", "arrow", "↔", items);
      const cell = create(
        "div",
        "cell" + (index === frame.active ? " active" : ""),
        undefined,
        items,
      );
      if (index === frame.active) cell.setAttribute("aria-current", "step");
      const heading =
        !collections ? (week12 || week13 || week14 || week15 || week16 ? "State " : "Value ") + (index + 1) : id === "I05"
          ? "Bucket " + index
          : id === "I04" || (id === "I01" && selected.id === "map")
            ? "Entry " + (index + 1)
            : "Position " + index;
      create("small", "", heading, cell);
      create("span", "", value, cell);
    });
    if (week13 && id === "I05") {
      const meter = create("div", "coverage-meter");
      const progress = create("progress", "", undefined, meter);
      const covered = Number(frame?.items.find(value => value.startsWith("Covered: "))?.slice(9) || 0);
      progress.max = 20;
      progress.value = covered;
      progress.setAttribute("aria-label", "Covered lines out of 20");
      create("p", "muted", covered + " / 20 executable lines covered (" + covered * 5 + "%)", meter);
      items.after(meter);
    }
    note.setAttribute("aria-live", "polite");
    prev.disabled = step === 0;
    next.disabled = !view || step >= view.lastStep;
    for (const [button, action] of [
      [prev, "prev"],
      [next, "next"],
      [reset, "reset"],
    ]) {
      button.dataset.action = action;
      button.onclick = () => send(action);
    }
  }
}

customElements.define("java-week10-lab", Week10Lab);
customElements.define("java-week11-lab", class extends Week10Lab {});
customElements.define("java-week12-lab", class extends Week10Lab {});
customElements.define("java-week13-lab", class extends Week10Lab {});
customElements.define("java-week14-lab", class extends Week10Lab {});
customElements.define("java-week15-lab", class extends Week10Lab {});
customElements.define("java-week16-lab", class extends Week10Lab {});
