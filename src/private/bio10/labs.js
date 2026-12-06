import { M } from "./models.js";

export function mount(root, id, { initialState, onState } = {}) {
  const index = Number(id.slice(-2)) - 1;
  if (!/^bio10-e0[1-8]$/.test(id)) throw Error("Unknown Biology lab");
  const panel = document.createElement("section");
  root.append(panel);
  let state, step;
  const publish = () => onState?.({ state: { ...state }, step });
  const labs = [
    {
      id: "bio10-e01",
      title: "Cell size explorer",
      desc: "Change a cube side length. Predict how much surface it has for each unit of volume.",
      controls: [["side", "Side length (cm)", 1, 6, 2]],
      limit: "A cube is a geometry model, not the shape of all cells.",
    },
    {
      id: "bio10-e02",
      title: "Osmosis direction explorer",
      desc: "Change dissolved-solute levels on both sides. Water can cross; dissolved solute cannot.",
      controls: [
        ["outside", "Outside solute level", 0, 10, 2],
        ["inside", "Inside solute level", 0, 10, 7],
      ],
      limit:
        "Equal pressure and simplified solutions assumed; real water potential includes pressure.",
    },
    {
      id: "bio10-e03",
      title: "Enzyme activity model",
      desc: "Adjust temperature and pH. Predict how far the conditions are from the model enzyme optimum.",
      controls: [
        ["temp", "Temperature (°C)", 0, 70, 37],
        ["ph", "pH", 0, 14, 7],
      ],
      limit:
        "A fictional enzyme with an assumed optimum of 37°C and pH 7. Not measured enzyme data; denaturation and time effects are simplified.",
    },
    {
      id: "bio10-e04",
      title: "Photosynthesis limiting factors",
      desc: "Change the light, carbon dioxide and temperature suitability scores. Identify the smallest factor.",
      controls: [
        ["light", "Light score", 0, 10, 5],
        ["co2", "Carbon dioxide score", 0, 10, 8],
        ["temp", "Temperature suitability score", 0, 10, 7],
      ],
      limit:
        "The minimum-score rule is a teaching model, not a biological rate equation.",
    },
    {
      id: "bio10-e05",
      title: "Transpiration explorer",
      desc: "Change wind, dryness and stomatal opening. Predict which changes increase model water loss.",
      controls: [
        ["wind", "Wind score", 0, 10, 5],
        ["dry", "Dryness score", 0, 10, 5],
        ["open", "Stomatal opening score", 0, 10, 8],
      ],
      limit:
        "Fictional scores, not measured water loss. Plants may respond by changing stomata.",
    },
    {
      id: "bio10-e06",
      title: "Double circulation journey",
      desc: "Follow blood from the right atrium, through the lungs and body, and back again.",
      controls: [],
      limit:
        "Simplified route, not a timed model. Blue and red are diagram conventions, not literal blood colours.",
    },
    {
      id: "bio10-e07",
      title: "Negative feedback explorer",
      desc: "Choose a fictional glucose score. Advance a step to see which response opposes a change.",
      controls: [["value", "Fictional glucose score", 0, 10, 8]],
      limit:
        "Scores and steps are invented, not clinical glucose values or treatment guidance.",
    },
    {
      id: "bio10-e08",
      title: "Kidney water balance",
      desc: "Change the number of water units filtered and the proportion returned to blood.",
      controls: [
        ["filtered", "Filtered water units", 0, 100, 100],
        ["percent", "Reabsorbed (%)", 0, 100, 95],
      ],
      limit:
        "Fictional amounts; ignores other kidney functions and does not provide personal hydration advice.",
    },
  ];
  function svg(body) {
    return `<svg viewBox="0 0 360 150" role="img" aria-label="Simplified visual model">${body}</svg>`;
  }
  function txt(x, y, s) {
    return `<text x="${x}" y="${y}" fill="#17433e" font-size="12" text-anchor="middle">${s}</text>`;
  }
  function render() {
    const l = labs[index];
    let result = "",
      visual = "";
    for (const [key] of l.controls) {
      panel.querySelector("#out-" + key).textContent = state[key];
    }
    switch (index) {
      case 0: {
        let r = M.cube(state.side),
          s = 15 * state.side,
          x = 180 - s / 2,
          y = 75 - s / 2;
        result = `Surface area: ${r.area} cm²; volume: ${r.volume} cm³; surface area per volume: ${r.ratio.toFixed(2)} cm⁻¹. Larger cubes have less surface per unit of volume.`;
        visual = svg(
          `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#9bd2bb" stroke="#286f65" stroke-width="2"/><path d="M${x} ${y}l18 -14h${s}l-18 14 M${x + s} ${y}l18 -14v${s}l-18 14" stroke="#286f65" fill="#d4e9dd"/>` +
            txt(180, 141, `${state.side} cm side`),
        );
        break;
      }
      case 1: {
        result =
          M.osmosis(state.outside, state.inside) +
          ". Water moves overall towards lower water potential under model assumptions.";
        let dots = "";
        [state.outside, state.inside].forEach((n, i) => {
          for (let k = 0; k < n; k++)
            dots += `<circle cx="${45 + i * 190 + (k % 5) * 21}" cy="${50 + Math.floor(k / 5) * 23}" r="6" fill="#3a7fb1"/>`;
        });
        visual = svg(
          '<rect x="15" y="20" width="330" height="110" fill="#e3f0fa" stroke="#6c9aba"/><path d="M180 20V130" stroke="#457b9a" stroke-width="3" stroke-dasharray="5 5"/>' +
            dots +
            txt(88, 113, "Outside") +
            txt(267, 113, "Inside"),
        );
        break;
      }
      case 2: {
        let r = M.enzyme(state.temp, state.ph);
        result = `Fictional activity: ${r}/100. Changing either condition away from the assumed optimum reduces the model score.`;
        visual = svg(
          `<path d="M35 20V120H330" fill="none" stroke="#55756c"/><path d="M35 115L${35 + (295 * 37) / 70} 30L330 115" fill="none" stroke="#2c8878" stroke-width="3"/><circle cx="${35 + (295 * state.temp) / 70}" cy="${120 - r * 0.9}" r="7" fill="#c37732"/>` +
            txt(180, 142, "Temperature; point includes pH factor"),
        );
        break;
      }
      case 3: {
        let r = M.photo(state.light, state.co2, state.temp);
        result = `Fictional sugar-making potential: ${r}/10. Limiting score(s): ${Object.entries(
          state,
        )
          .filter(([k, v]) => v === r)
          .map(
            ([k]) =>
              ({
                light: "light",
                co2: "carbon dioxide",
                temp: "temperature suitability",
              })[k],
          )
          .join(", ")}.`;
        visual = svg(
          Object.entries(state)
            .map(
              ([k, v], i) =>
                `<rect x="${45 + i * 110}" y="${113 - v * 8}" width="55" height="${v * 8}" fill="${["#c0a748", "#4687b5", "#479774"][i]}"/>` +
                txt(72 + i * 110, 135, ["Light", "CO₂", "Temp."][i]),
            )
            .join(""),
        );
        break;
      }
      case 4: {
        let r = M.transpire(state.wind, state.dry, state.open);
        result = `Fictional water-loss score: ${r}/10. Closing stomata lowers this model's water loss.`;
        visual = svg(
          `<path d="M180 132V58M180 92Q110 36 72 80Q118 130 180 92M180 75Q244 25 289 67Q245 109 180 75" stroke="#387d48" stroke-width="4" fill="#94c894"/>` +
            Array.from(
              { length: r },
              (_, i) =>
                `<circle cx="${60 + i * 26}" cy="${20 + (i % 2) * 17}" r="4" fill="#4f9aca"/>`,
            ).join("") +
            txt(180, 145, "Water vapour dots are fictional"),
        );
        break;
      }
      case 5: {
        let name = M.circulation(step);
        result = `Stage ${(step % 10) + 1} of 10: ${name}. Advance to trace the next stage.`;
        visual = svg(
          ["Right heart", "Lungs", "Left heart", "Body"]
            .map(
              (v, i) =>
                `<rect x="${6 + i * 90}" y="45" width="80" height="48" rx="8" fill="${[0, 0, 1, 1, 2, 2, 2, 3, 3, 3][step % 10] === i ? "#93cbb8" : "#e0ebe7"}" stroke="#397c6a"/>` +
                txt(46 + i * 90, 73, v),
            )
            .join("") +
            txt(
              180,
              124,
              "Right heart → lungs → left heart → body → right heart",
            ),
        );
        break;
      }
      case 6: {
        let r = M.feedback(state.value);
        result = `Current score: ${state.value}. Signal: ${r.signal}. Next model score: ${r.next}. The response opposes the change.`;
        visual = svg(
          '<rect x="25" y="60" width="310" height="20" rx="5" fill="#d9ebe4"/><rect x="158" y="60" width="44" height="20" fill="#68b29a"/>' +
            `<circle cx="${25 + state.value * 31}" cy="70" r="10" fill="#be7334"/>` +
            txt(180, 115, "Fictional balance point: 5"),
        );
        break;
      }
      case 7: {
        let returned = Math.round((state.filtered * state.percent) / 100),
          r = M.kidney(state.filtered, returned);
        result = `Filtered: ${state.filtered} units; returned: ${returned} units; remaining: ${r} units. Water is conserved in this model.`;
        visual = svg(
          '<rect x="30" y="30" width="300" height="30" fill="#9dcce3"/>' +
            `<rect x="30" y="80" width="${returned * 3}" height="25" fill="#428e77"/><rect x="${30 + returned * 3}" y="80" width="${r * 3}" height="25" fill="#d6a54e"/>` +
            txt(180, 22, "Filtered water") +
            txt(180, 132, "Green: returned · Gold: remaining"),
        );
        break;
      }
    }
    panel.querySelector("#visual").innerHTML = visual;
    panel.querySelector("#result").textContent = result;
  }
  function openLab(i, saved) {
    step =
      Number.isInteger(saved?.step) && saved.step >= 0 && saved.step < 10
        ? saved.step
        : 0;
    const l = labs[i];
    state = Object.fromEntries(
      l.controls.map(([k, n, min, max, initial]) => [
        k,
        Number.isInteger(saved?.state?.[k]) &&
        saved.state[k] >= min &&
        saved.state[k] <= max
          ? saved.state[k]
          : initial,
      ]),
    );
    panel.innerHTML = `<h2 id="labtitle">${l.title}</h2><p>${l.desc}</p><div id="visual"></div><div>${l.controls.map(([k, n, min, max, initial]) => `<label for="${k}">${n}: <span id="out-${k}">${state[k]}</span></label><input id="${k}" type="range" min="${min}" max="${max}" value="${state[k]}" step="1">`).join("")}</div>${i === 5 || i === 6 ? '<button id="advance">Advance one step</button>' : ""}<button id="reset">Reset</button><output id="result" aria-live="polite"></output><p class="limit">${l.limit}</p><p><strong>Explain:</strong> What changed? Why? What does this model leave out?</p>`;
    for (const [k] of l.controls) {
      panel.querySelector("#" + k).addEventListener("input", (e) => {
        state[k] = Number(e.target.value);
        render();
        publish();
      });
    }
    panel.querySelector("#reset").onclick = () => {
      openLab(index);
      panel.querySelector("#reset").focus();
      publish();
    };
    if (i === 5 || i === 6)
      panel.querySelector("#advance").onclick = () => {
        if (i === 5) step = (step + 1) % 10;
        else {
          state.value = M.feedback(state.value).next;
          panel.querySelector("#value").value = state.value;
        }
        render();
        publish();
      };
    render();
  }
  openLab(index, initialState);
  return {
    destroy() {
      panel.remove();
    },
  };
}
