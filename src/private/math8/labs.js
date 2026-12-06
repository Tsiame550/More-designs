export function mount(root, id, { initialState, onState } = {}) {
  if (!/^math8-e0[1-8]$/.test(id))
    throw Error("Unknown mathematics laboratory");
  const current = Number(id.slice(-2)) - 1;
  const M = globalThis.Math8;
  const panel = document.createElement("section");
  panel.setAttribute("aria-labelledby", "title");
  panel.innerHTML = `<h2 id="title"></h2><p id="instruction"></p><div id="controls" class="controls"></div><div id="visual"></div><div id="result" role="status" aria-live="polite"></div><p class="hint" id="hint"></p><div class="actions"><button id="reset" type="button">Reset experiment</button><button id="action" type="button" hidden></button></div>`;
  root.append(panel);
  const $ = (id) => panel.querySelector("#" + id);
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const publish = () => onState?.({ values: { ...values }, tosses, heads });
  const labs = [
    {
      title: "Integer number line",
      description:
        "Move left for a negative change and right for a positive change.",
      hint: "Predict the final position before moving the change slider.",
      controls: [
        ["start", "Starting integer", -8, 8, 1, -3],
        ["change", "Change", -8, 8, 1, 5],
      ],
      lesson: "math8-l04",
    },
    {
      title: "Fraction addition",
      description:
        "Use equal-length bars to see why fractions need a common denominator.",
      hint: "The two bars may have different numbers of parts, but the wholes must be the same size. The result bar can contain two wholes.",
      controls: [
        ["a", "First numerator", 0, 6, 1, 1],
        ["b", "First denominator", 1, 6, 1, 2],
        ["c", "Second numerator", 0, 6, 1, 1],
        ["d", "Second denominator", 1, 6, 1, 3],
      ],
      lesson: "math8-l05",
    },
    {
      title: "Ratio sharing",
      description: "Divide a total into equal parts, then assign each share.",
      hint: "Try doubling both parts of the ratio. The shares stay the same.",
      controls: [
        ["total", "Total (M)", 0, 120, 5, 60],
        ["a", "First share parts", 1, 6, 1, 2],
        ["b", "Second share parts", 1, 6, 1, 3],
      ],
      lesson: "math8-l08",
    },
    {
      title: "Equation balance",
      description:
        "Choose a coefficient, added amount and right side. The solution must make both sides equal.",
      hint: "Undo the added amount, then divide by the coefficient. Check by substitution.",
      controls: [
        ["a", "Coefficient of x", 1, 6, 1, 3],
        ["b", "Added amount", -12, 12, 1, -2],
        ["c", "Right side", -24, 36, 1, 13],
      ],
      lesson: "math8-l13",
    },
    {
      title: "Straight-line angles",
      description: "Rotate the ray. Watch the two angles add to 180 degrees.",
      hint: "Predict the second angle before adjusting the first angle.",
      controls: [["a", "First angle (degrees)", 0, 180, 5, 65]],
      lesson: "math8-l15",
    },
    {
      title: "Rectangle measurement",
      description:
        "Change the length and width. Count the square units inside and the distance around.",
      hint: "Find two rectangles with the same perimeter but different areas.",
      controls: [
        ["l", "Length (cm)", 1, 10, 1, 6],
        ["w", "Width (cm)", 1, 8, 1, 4],
      ],
      lesson: "math8-l19",
    },
    {
      title: "Data summaries",
      description:
        "Change any of five data values and compare mean, median and range.",
      hint: "Change the largest value. Does the median always change?",
      controls: [
        ["v1", "Value 1", 0, 12, 1, 2],
        ["v2", "Value 2", 0, 12, 1, 4],
        ["v3", "Value 3", 0, 12, 1, 4],
        ["v4", "Value 4", 0, 12, 1, 6],
        ["v5", "Value 5", 0, 12, 1, 9],
      ],
      lesson: "math8-l24",
    },
    {
      title: "Coin trial simulator",
      description:
        "Toss virtual fair coins and compare observed frequency with the theoretical probability of 1/2.",
      hint: "The random generator models independent fair trials. Results may vary. Zero trials have no relative frequency.",
      controls: [["count", "Trials per batch", 1, 100, 1, 10]],
      lesson: "math8-l26",
      action: "Toss coins",
    },
  ];
  let values = {},
    tosses = 0,
    heads = 0;
  const ink = "#263e4a",
    teal = "#176f82",
    orange = "#d88737",
    pale = "#dceef2";
  const t = (x, y, text, size = 15, color = ink) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-family="system-ui,sans-serif" text-anchor="middle">${text}</text>`;
  const r = (x, y, w, h, fill = pale, stroke = teal) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
  const line = (x, y, x2, y2, color = ink, width = 2) =>
    `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"/>`;
  const dot = (x, y, color = teal) =>
    `<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`;
  const fmt = (n) =>
    Number.isInteger(n) ? String(n) : Number(n.toFixed(3)).toString();
  const bar = (x, y, w, h, n, d) =>
    Array.from({ length: d }, (_, i) =>
      r(x + (i * w) / d, y, w / d, h, i < n ? teal : "white"),
    ).join("");
  function show(title, description, svg) {
    $("visual").innerHTML =
      `<svg viewBox="0 0 560 220" role="img" aria-label="${description}"><title>${title}</title>${svg}</svg>`;
  }
  function render() {
    const v = values;
    let s = "",
      msg = "",
      label = "";
    switch (current) {
      case 0: {
        const end = M.move(v.start, v.change),
          pos = (x) => 280 + x * 15.5;
        s += line(32, 130, 528, 130);
        for (let k = -16; k <= 16; k++) {
          s += line(pos(k), 125, pos(k), 135);
          if (k % 2 === 0) s += t(pos(k), 152, k, 11);
        }
        s +=
          dot(pos(v.start), 130, orange) +
          dot(pos(end), 130, teal) +
          line(pos(v.start), 80, pos(end), 80, orange, 3) +
          t(
            (pos(v.start) + pos(end)) / 2,
            65,
            `${v.change >= 0 ? "+" : ""}${v.change}`,
            18,
          );
        if (v.change !== 0) {
          const sign = Math.sign(v.change),
            x = pos(end);
          s += `<polygon points="${x},80 ${x - sign * 10},74 ${x - sign * 10},86" fill="${orange}"/>`;
        }
        s += t(280, 193, `${v.start} + (${v.change}) = ${end}`, 21);
        msg = `<strong>Final position: ${end}</strong>Start at ${v.start}. ${v.change === 0 ? "Do not move." : `Move ${Math.abs(v.change)} ${v.change > 0 ? "right" : "left"}.`}`;
        label = `Start ${v.start}, change ${v.change}, end ${end}`;
        break;
      }
      case 1: {
        if (v.a > v.b || v.c > v.d) {
          msg =
            "<strong>Choose proper fractions</strong>For this visual model, each numerator must not exceed its denominator.";
          s = t(
            280,
            110,
            "Choose a numerator no greater than its denominator.",
          );
          label = "No visual result for improper input";
          break;
        }
        let [n, d] = M.addFractions(v.a, v.b, v.c, v.d),
          l = (v.b * v.d) / M.gcd(v.b, v.d),
          total = (v.a * l) / v.b + (v.c * l) / v.d;
        s +=
          t(48, 44, `${v.a}/${v.b}`) +
          bar(100, 20, 220, 35, v.a, v.b) +
          t(48, 100, `${v.c}/${v.d}`) +
          bar(100, 76, 220, 35, v.c, v.d) +
          t(48, 163, "Sum") +
          bar(100, 138, 220, 35, Math.min(total, l), l) +
          bar(320, 138, 220, 35, Math.max(0, total - l), l) +
          t(280, 201, `${v.a}/${v.b} + ${v.c}/${v.d} = ${n}/${d}`, 20);
        msg = `<strong>Sum: ${n}/${d}</strong>Use common denominator ${l}. ${(v.a * l) / v.b}/${l} + ${(v.c * l) / v.d}/${l} = ${total}/${l}; simplify.`;
        label = `Fractions ${v.a}/${v.b} and ${v.c}/${v.d}; sum ${n}/${d}`;
        break;
      }
      case 2: {
        let [a, b] = M.share(v.total, v.a, v.b),
          n = v.a + v.b,
          step = 480 / n;
        for (let i = 0; i < n; i++) {
          s += r(40 + i * step, 60, step - 2, 65, i < v.a ? teal : orange);
          s += t(
            40 + (i + 0.5) * step,
            99,
            fmt(v.total / n),
            Math.min(14, step / 4),
            "white",
          );
        }
        s += t(280, 160, `First: M${fmt(a)}   Second: M${fmt(b)}`, 20);
        msg = `<strong>Shares: M${fmt(a)} and M${fmt(b)}</strong>${n} equal parts; each is M${fmt(v.total / n)}. Displayed decimals are rounded where necessary.`;
        label = `Total ${v.total}; shares ${fmt(a)} and ${fmt(b)}`;
        break;
      }
      case 3: {
        let x = M.solve(v.a, v.b, v.c),
          sign = v.b < 0 ? "−" : "+";
        s +=
          line(75, 95, 485, 95, ink, 5) +
          `<polygon points="280,95 244,166 316,166" fill="${pale}" stroke="${teal}"/>` +
          r(80, 43, 180, 48, teal, teal) +
          r(300, 43, 180, 48, orange, orange) +
          t(170, 74, `${v.a}x ${sign} ${Math.abs(v.b)}`, 22, "white") +
          t(390, 74, v.c, 22, "white") +
          t(280, 202, `x = (${v.c} − (${v.b})) ÷ ${v.a}`, 18);
        msg = `<strong>Solution: x = ${fmt(x)}</strong>Subtract ${v.b} from both sides: ${v.a}x = ${v.c - v.b}. Divide by ${v.a}. Check with the exact fraction (${v.c - v.b})/${v.a}; both sides equal ${v.c}.`;
        label = `Balanced equation ${v.a}x ${sign} ${Math.abs(v.b)} equals ${v.c}`;
        break;
      }
      case 4: {
        const b = M.straight(v.a),
          rad = (v.a * Math.PI) / 180,
          x = 280 + 118 * Math.cos(rad),
          y = 154 - 118 * Math.sin(rad);
        s +=
          line(40, 154, 520, 154, ink, 3) +
          line(280, 154, x, y, teal, 4) +
          dot(280, 154, orange);
        s +=
          t(395, 135, `${v.a}°`, 20) +
          t(165, 135, `${b}°`, 20) +
          t(280, 200, `${v.a}° + ${b}° = 180°`, 21);
        msg = `<strong>Other angle: ${b}°</strong>Both angles form a straight line. 180 − ${v.a} = ${b}.`;
        label = `Adjacent angles ${v.a} and ${b} degrees`;
        break;
      }
      case 5: {
        let z = M.rectangle(v.l, v.w),
          step = Math.min(36, 420 / v.l, 152 / v.w),
          x = (560 - v.l * step) / 2,
          y = 25;
        for (let i = 0; i < v.l; i++)
          for (let j = 0; j < v.w; j++)
            s += r(x + i * step, y + j * step, step, step, pale, teal);
        s +=
          t(280, y + v.w * step + 20, `${v.l} cm`, 16) +
          t(x - 18, y + (v.w * step) / 2, `${v.w}`, 13) +
          t(280, 210, "Each small square is 1 cm²", 16);
        msg = `<strong>Area: ${z.area} cm² · Perimeter: ${z.perimeter} cm</strong>Area = ${v.l} × ${v.w}. Perimeter = 2 × (${v.l} + ${v.w}).`;
        label = `Rectangle ${v.l} by ${v.w} centimetres`;
        break;
      }
      case 6: {
        let a = [v.v1, v.v2, v.v3, v.v4, v.v5],
          z = M.stats(a),
          counts = {},
          pos = (k) => 40 + k * 40;
        s += line(40, 150, 520, 150);
        for (let i = 0; i <= 12; i++)
          s += line(pos(i), 145, pos(i), 155) + t(pos(i), 173, i, 11);
        for (let x of a) {
          counts[x] = (counts[x] || 0) + 1;
          s += dot(pos(x), 150 - 20 * counts[x], teal);
        }
        s +=
          line(pos(z.mean), 25, pos(z.mean), 150, orange, 2) +
          t(
            280,
            202,
            `Mean ${fmt(z.mean)} · Median ${z.median} · Range ${z.range}`,
            18,
          );
        msg = `<strong>Mean: ${fmt(z.mean)} · Median: ${z.median} · Range: ${z.range}</strong>Sorted values: ${[...a].sort((a, b) => a - b).join(", ")}. Mode: ${z.modes.length ? z.modes.join(", ") : "no repeated value"}.`;
        label = `Data dot plot for ${a.join(", ")}`;
        break;
      }
      case 7: {
        let h = heads,
          n = tosses,
          p = M.probability(h, n);
        s += r(40, 50, 480, 55, "white", teal);
        if (n) {
          s +=
            r(40, 50, 480 * p, 55, teal, teal) +
            r(40 + 480 * p, 50, 480 * (1 - p), 55, orange, orange);
        }
        s +=
          line(280, 40, 280, 115, ink, 2) +
          t(280, 135, "Theoretical: 50% heads", 16) +
          t(
            280,
            179,
            n ? `Observed heads ${fmt(p * 100)}%` : "No trials yet",
            21,
          );
        msg = `<strong>${n} trials · ${h} heads · ${n - h} tails</strong>${n ? `Observed frequency = ${h}/${n} = ${fmt(p)}. Compare with 0.5.` : "Toss a batch to begin."}`;
        label = n ? `${n} coin trials, ${h} heads` : "No coin trials yet";
        break;
      }
    }
    show(labs[current].title, label, s);
    $("result").innerHTML = msg;
  }
  function reset(saved) {
    values = {};
    tosses = 0;
    heads = 0;
    const lab = labs[current];
    $("title").textContent = lab.title;
    $("instruction").textContent = lab.description;
    $("hint").textContent = lab.hint;
    $("controls").innerHTML = "";
    for (const [id, label, min, max, step, value] of lab.controls) {
      const candidate = saved?.values?.[id];
      const restored =
        Number.isInteger(candidate) &&
        candidate >= min &&
        candidate <= max &&
        (candidate - min) % step === 0
          ? candidate
          : value;
      values[id] = restored;
      const wrap = document.createElement("div");
      wrap.className = "control";
      wrap.innerHTML = `<label for="${id}">${label}</label><output id="out-${id}" for="${id}">${restored}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${restored}">`;
      $("controls").append(wrap);
      $(id).addEventListener("input", () => {
        values[id] = Number($(id).value);
        $("out-" + id).value = $(id).value;
        render();
        publish();
      });
    }
    $("action").hidden = !lab.action;
    $("action").textContent = lab.action || "";
    if (
      current === 7 &&
      Number.isSafeInteger(saved?.tosses) &&
      Number.isSafeInteger(saved?.heads) &&
      saved.heads >= 0 &&
      saved.heads <= saved.tosses &&
      saved.tosses <= 1_000_000
    ) {
      tosses = saved.tosses;
      heads = saved.heads;
    }
    render();
  }

  $("reset").addEventListener(
    "click",
    () => {
      reset();
      publish();
    },
    options,
  );
  $("action").addEventListener(
    "click",
    () => {
      if (current !== 7 || tosses + values.count > 1_000_000) return;
      const batch = M.toss(values.count);
      tosses += batch.length;
      heads += batch.filter((value) => value === "H").length;
      render();
      publish();
    },
    options,
  );
  reset(initialState);
  return {
    destroy() {
      abort.abort();
      panel.remove();
    },
  };
}
