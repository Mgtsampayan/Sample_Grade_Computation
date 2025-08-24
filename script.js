'use strict';

const CONFIG = { MAX: 100, MIN: 0, DEC: 2 },
  COMP = { a: 'Written Work', b: 'Performance Tasks', c: 'Quarterly Assessment', d: 'Kasipsipan' },
  state = { step: 0, withKasipsipan: false, formula: '', scores: {}, weights: {}, req: [], idx: 0 },
  elements = {
    out: document.getElementById('output'),
    inp: document.getElementById('cmdInput'),
    reset: document.getElementById('resetBtn'),
    toggle: document.getElementById('toggleKasipsipanBtn')
  };

const init = () => {
  Object.assign(state, { step: 0, formula: '', scores: {}, weights: {}, req: [], idx: 0 });
  elements.out.innerHTML = `<span class="header">-- Sample Grade Computation Gagawin ang lahat para sa 500 🤣 mula kay Sir. Frace Marteja --</span>
My Own Formula: Base% + (a * W%) + (b * X%) + (c * Y%)${state.withKasipsipan ? ' + (d * Z%)' : ''}
Example: 65 + (a * 5%) + (b * 20%) + (c * 10%)${state.withKasipsipan ? ' + (d * 15%)' : ''}

Where:
  a is for "Written Work"
  b is for "Performance Tasks"
  c is for "Quarterly Assessment"${state.withKasipsipan ? '\n  d is for "Kasipsipan"' : ''}

Note: Total must equal 100%
Input formula: `;
  elements.inp.value = '';
  elements.inp.focus();
};

const processFormula = input => {
  try {
    const formula = input.trim();
    const components = {};

    // 1. Match all weighted components (a,b,c,d)
    [...formula.matchAll(/\(([abcd])\s*\*\s*([0-9]+(?:\.\d+)?|[A-Za-z])%\)/g)]
      .forEach(([, k, v]) => {
        if (isNaN(v)) {
          throw new Error(`Weight for ${COMP[k]} must be a number. Got: ${v}`);
        }
        components[k] = +v;
      });

    // 2. Match standalone base numbers (not followed by % and not part of *)
    const baseCandidates = [...formula.matchAll(/(?<!\*)\b(\d+(?:\.\d+)?)\b(?!\s*%)/g)].map(m => +m[1]);
    components.base = baseCandidates.length ? baseCandidates[0] : 0;

    // 3. Validation: kasipsipan required
    if (state.withKasipsipan && !components.d) {
      throw new Error("Formula must include '(d * Z%)' when Kasipsipan is enabled");
    }

    // 4. Validation: total must equal 100
    const total = Object.entries(components).reduce((sum, [, v]) => sum + v, 0);
    if (Math.abs(total - 100) > 0.01) {
      throw new Error(`Total must be 100%. Got: ${total.toFixed(CONFIG.DEC)}%`);
    }

    // 5. Save
    state.weights = components;
    state.req = Object.keys(components).filter(k => k !== 'base' && components[k] > 0);
    state.formula = formula;
    state.step = 1;
    state.idx = 0;

    state.req.length
      ? appendOutput(`Input ${COMP[state.req[0]]} score [${CONFIG.MIN}-${CONFIG.MAX}]:`)
      : calculateGrade();

    return true;
  } catch (e) {
    appendOutput(`<span class="error">Error: ${e.message}</span>\nInput formula: `);
    return false;
  }
};

const processScore = input => {
  const score = parseFloat(input);
  if (isNaN(score) || score < CONFIG.MIN || score > CONFIG.MAX) {
    throw new Error(`Score must be ${CONFIG.MIN}-${CONFIG.MAX}`);
  }
  return score;
};

const calculateGrade = () => {
  // Replace formula with actual values
  let expr = state.formula;

  // replace each (a * 20%) with actual score * 20/100
  for (const [k, w] of Object.entries(state.weights)) {
    if (k === 'base') continue;
    const score = state.scores[k] || 0;
    const value = (score * w / 100).toFixed(CONFIG.DEC);
    const regex = new RegExp(`\\(${k}\\s*\\*\\s*${w}%\\)`, 'g');
    expr = expr.replace(regex, value);
  }

  // replace base number
  if (state.weights.base) {
    const regexBase = new RegExp(`\\b${state.weights.base}\\b`, 'g');
    expr = expr.replace(regexBase, state.weights.base.toFixed(CONFIG.DEC));
  }

  // final safe evaluation
  const grade = Function(`"use strict"; return (${expr});`)();

  appendOutput(`Grade: <span class="grade">${grade.toFixed(CONFIG.DEC)}</span>\nDone. Click Reset to start over.`);
  state.step = 2;
};

const appendOutput = text => {
  elements.out.innerHTML += '\n' + text;
  elements.out.scrollTop = elements.out.scrollHeight;
};

const processInput = input => {
  if (!input) return;
  appendOutput(`<span class="input">${input.replace(/[&<>"']/g, m =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[m])}</span>`);

  if (state.step === 0) {
    processFormula(input);
  } else if (state.step === 1) {
    try {
      const key = state.req[state.idx];
      state.scores[key] = processScore(input);
      state.idx++;
      state.idx < state.req.length
        ? appendOutput(`Input ${COMP[state.req[state.idx]]} score [${CONFIG.MIN}-${CONFIG.MAX}]:`)
        : calculateGrade();
    } catch (e) {
      appendOutput(`<span class="error">Error: ${e.message}</span>`);
    }
  }
  elements.inp.value = '';
};

elements.inp.addEventListener('keydown', e =>
  e.key === 'Enter' && (e.preventDefault(), processInput(e.target.value.trim()))
);
elements.reset.addEventListener('click', init);
elements.toggle.addEventListener('click', () => {
  state.withKasipsipan = !state.withKasipsipan;
  init();
  elements.toggle.textContent = `${state.withKasipsipan ? 'Remove' : 'Add'} Kasipsipan`;
});

init();