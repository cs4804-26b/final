// model.js: geographic SEIR, one model per state coupled by travel flows.
// Plain ES module, no dependencies. Works in the browser and in Node.
//
// Output shape matches data/cases_daily.json: { fips: [cases per 100k per day] }.
// Time axis: day 0 = 2020-03-01, NUM_DAYS daily points through 2021-03-01.
//
// This is a "what-if" explorer, not a forecast. See docs/model.md.

export const START_DATE = "2020-03-01";
export const NUM_DAYS = 366; // 2020-03-01 .. 2021-03-01 inclusive

/** Date (UTC midnight) for a day index. dayToDate(0) -> 2020-03-01. */
export function dayToDate(day) {
  const d = new Date(START_DATE + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + day);
  return d;
}

/**
 * The user-facing sliders. C can build the controls straight from this list.
 * Values outside these ranges are clamped by clampParams().
 */
export const SLIDERS = [
  { key: "r0", label: "Basic reproduction number (R0)", min: 1.0, max: 4.0, step: 0.1, default: 1.5 },
  { key: "incubationDays", label: "Incubation period (days)", min: 2, max: 10, step: 0.5, default: 5 },
  { key: "infectiousDays", label: "Infectious period (days)", min: 3, max: 14, step: 0.5, default: 7 },
  { key: "vaccinationCoverage", label: "Vaccination coverage", min: 0, max: 0.9, step: 0.01, default: 0.1 },
  { key: "vaccinationStartDay", label: "Vaccination start (day)", min: 0, max: 365, step: 1, default: 288 },
  { key: "travelRestriction", label: "Travel restriction", min: 0, max: 1, step: 0.01, default: 0 },
];

export const DEFAULTS = {
  // slider parameters (placeholders until A calibrates)
  r0: 1.5,
  incubationDays: 5,
  infectiousDays: 7,
  vaccinationCoverage: 0.1,
  vaccinationStartDay: 288, // ~2020-12-14, start of the real US rollout
  travelRestriction: 0, // 0 = normal travel, 1 = no travel between states
  // optional parameters
  seedStates: ["36", "53", "06"], // NY, WA, CA: the real early hotspots
  seedPerMillion: 50, // infectious people per million residents in each seed state
  seedStartDay: 0,
  interventionStrength: 0, // 0..1, fraction cut from beta while active (lockdown-style)
  interventionStartDay: 0,
  interventionEndDay: NUM_DAYS, // exclusive
  // fixed assumptions (documented in docs/model.md; A may calibrate)
  baseCoupling: 0.05, // c0: share of contacts that are with other states
  reportingRate: 0.25, // fraction of new symptomatic infections that get reported
  vaccineEfficacy: 0.9,
  vaccRampDays: 90,
  stepsPerDay: 4,
  numDays: NUM_DAYS,
};

/** Clamp the slider keys of `params` to the SLIDERS ranges. Other keys pass through. */
export function clampParams(params = {}) {
  const out = { ...params };
  for (const s of SLIDERS) {
    if (out[s.key] === undefined) continue;
    const v = Number(out[s.key]);
    out[s.key] = Number.isFinite(v) ? Math.min(s.max, Math.max(s.min, v)) : s.default;
  }
  return out;
}

/**
 * Check that the inputs are usable. Throws an Error with a clear message if not.
 * inputs = { fips: string[], population: {fips: number}, flows: number[][] }
 */
export function validateInputs(inputs, tol = 1e-6) {
  if (!inputs || !Array.isArray(inputs.fips) || !inputs.population || !Array.isArray(inputs.flows)) {
    throw new Error("model inputs must be { fips: string[], population: {fips: number}, flows: number[][] }");
  }
  const { fips, population, flows } = inputs;
  const n = fips.length;
  if (n === 0) throw new Error("fips list is empty");
  if (new Set(fips).size !== n) throw new Error("fips list has duplicates");
  for (const f of fips) {
    const p = population[f];
    if (!(Number.isFinite(p) && p > 0)) throw new Error(`population missing or not positive for fips "${f}"`);
  }
  if (flows.length !== n) {
    throw new Error(`flows has ${flows.length} rows but fips has ${n} entries; they must match in order`);
  }
  for (let i = 0; i < n; i++) {
    const row = flows[i];
    if (!Array.isArray(row) || row.length !== n) {
      throw new Error(`flows row ${i} (fips "${fips[i]}") must have ${n} entries`);
    }
    let sum = 0;
    for (let j = 0; j < n; j++) {
      const v = row[j];
      if (!(Number.isFinite(v) && v >= 0)) throw new Error(`flows[${i}][${j}] is not a non-negative number`);
      sum += v;
    }
    if (Math.abs(row[i]) > tol) throw new Error(`flows diagonal must be 0, but flows[${i}][${i}] = ${row[i]}`);
    // A single isolated state has an all-zero row; that is allowed.
    if (n > 1 && Math.abs(sum - 1) > tol) {
      throw new Error(`flows row ${i} (fips "${fips[i]}") sums to ${sum}, expected 1`);
    }
  }
}

function checkParams(p) {
  const pos = ["incubationDays", "infectiousDays", "vaccRampDays", "stepsPerDay", "numDays"];
  for (const k of pos) {
    if (!(Number.isFinite(p[k]) && p[k] > 0)) throw new Error(`parameter ${k} must be a positive number, got ${p[k]}`);
  }
  const unit = ["vaccinationCoverage", "travelRestriction", "interventionStrength", "baseCoupling", "reportingRate", "vaccineEfficacy"];
  for (const k of unit) {
    if (!(Number.isFinite(p[k]) && p[k] >= 0 && p[k] <= 1)) throw new Error(`parameter ${k} must be in [0, 1], got ${p[k]}`);
  }
  const nonneg = ["r0", "seedPerMillion"];
  for (const k of nonneg) {
    if (!(Number.isFinite(p[k]) && p[k] >= 0)) throw new Error(`parameter ${k} must be a non-negative number, got ${p[k]}`);
  }
  if (!Array.isArray(p.seedStates)) throw new Error("parameter seedStates must be an array of fips codes");
  if (!Number.isInteger(p.stepsPerDay) || !Number.isInteger(p.numDays)) {
    throw new Error("stepsPerDay and numDays must be integers");
  }
}

/**
 * Run the coupled SEIR model.
 *
 * params: any subset of DEFAULTS. Values are used as given (call clampParams()
 *   first for slider input). Out-of-range values that make no sense throw.
 * inputs: { fips, population, flows }, see validateInputs().
 *
 * returns {
 *   fips, numDays,
 *   cases:    { fips: number[numDays] }  reported new cases per 100k per day,
 *   national: number[numDays]            same, for all states combined,
 *   final:    { S, E, I, R: number[] }   compartments after the last day, ordered like fips
 * }
 */
export function runSimulation(params, inputs) {
  const p = { ...DEFAULTS, ...params };
  checkParams(p);
  validateInputs(inputs);

  const { fips, flows } = inputs;
  const n = fips.length;
  const N = Float64Array.from(fips, (f) => inputs.population[f]);
  const T = p.numDays;
  const steps = p.stepsPerDay;
  const dt = 1 / steps;

  const sigma = 1 / p.incubationDays;
  const gamma = 1 / p.infectiousDays;
  const beta0 = p.r0 * gamma; // derived, so R0 and infectiousDays never fight
  const c = p.baseCoupling * (1 - p.travelRestriction);

  // Flatten the flow matrix once for a faster inner loop.
  const F = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) F[i * n + j] = flows[i][j];

  const S = Float64Array.from(N);
  const E = new Float64Array(n);
  const I = new Float64Array(n);
  const R = new Float64Array(n);
  const frac = new Float64Array(n); // I/N at the start of each day
  const mix = new Float64Array(n); // sum_j flows[i][j] * I_j/N_j, once per day
  const vacTarget = Float64Array.from(N, (Ni) => p.vaccinationCoverage * p.vaccineEfficacy * Ni);
  const vacDone = new Float64Array(n);
  const vacEnd = p.vaccinationStartDay + p.vaccRampDays;
  const seedSet = new Set(p.seedStates);
  const totalN = N.reduce((a, b) => a + b, 0);

  const out = fips.map(() => new Array(T).fill(0));
  const national = new Array(T).fill(0);
  const newSym = new Float64Array(n);

  for (let day = 0; day < T; day++) {
    if (day === p.seedStartDay) {
      for (let i = 0; i < n; i++) {
        if (!seedSet.has(fips[i])) continue;
        const seed = Math.min((p.seedPerMillion * N[i]) / 1e6, S[i]);
        I[i] += seed;
        S[i] -= seed;
      }
    }

    const intervening = day >= p.interventionStartDay && day < p.interventionEndDay;
    const beta = intervening ? beta0 * (1 - p.interventionStrength) : beta0;
    const vaccinating = day >= p.vaccinationStartDay && day < vacEnd;
    newSym.fill(0);

    // Cross-state pressure: the O(n^2) part, computed once per day from
    // start-of-day prevalence. It carries only a small share (c) of contacts
    // and changes slowly, so per-substep updates would add cost, not accuracy.
    if (c > 0) {
      for (let i = 0; i < n; i++) frac[i] = I[i] / N[i];
      for (let i = 0; i < n; i++) {
        let m = 0;
        const off = i * n;
        for (let j = 0; j < n; j++) m += F[off + j] * frac[j];
        mix[i] = m;
      }
    }

    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < n; i++) {
        const lambda = beta * ((1 - c) * (I[i] / N[i]) + c * mix[i]);

        const newExp = Math.min(lambda * S[i] * dt, S[i]);
        const newInf = sigma * E[i] * dt;
        const newRec = gamma * I[i] * dt;
        let vac = 0;
        if (vaccinating) {
          // Linear ramp toward the target; never past it, never more than S left.
          vac = (vacTarget[i] / p.vaccRampDays) * dt;
          vac = Math.max(0, Math.min(vac, vacTarget[i] - vacDone[i], S[i] - newExp));
          vacDone[i] += vac;
        }

        S[i] -= newExp + vac;
        E[i] += newExp - newInf;
        I[i] += newInf - newRec;
        R[i] += newRec + vac;
        newSym[i] += newInf;
      }
    }

    let natSum = 0;
    for (let i = 0; i < n; i++) {
      const reported = newSym[i] * p.reportingRate;
      out[i][day] = (reported / N[i]) * 1e5;
      natSum += reported;
    }
    national[day] = (natSum / totalN) * 1e5;
  }

  const cases = {};
  fips.forEach((f, i) => (cases[f] = out[i]));
  return {
    fips,
    numDays: T,
    cases,
    national,
    final: { S: Array.from(S), E: Array.from(E), I: Array.from(I), R: Array.from(R) },
  };
}

/**
 * Load real inputs from A's files (browser or any environment with fetch).
 * population.json: { "06": 39512223, ... }
 * flows.json:      { "fips": ["01", ...], "matrix": [[...], ...] }  (rows ordered like fips)
 */
export async function loadInputs(base = "data/") {
  const get = async (name) => {
    const r = await fetch(base + name);
    if (!r.ok) throw new Error(`could not load ${base + name}: HTTP ${r.status}`);
    return r.json();
  };
  const [population, flowsFile] = await Promise.all([get("population.json"), get("flows.json")]);
  const inputs = { fips: flowsFile.fips, population, flows: flowsFile.matrix };
  validateInputs(inputs);
  return inputs;
}

// Approximate 2019 Census population estimates. Placeholder only: A's
// data/population.json replaces these at integration.
const FAKE_POPULATION = {
  "01": 4903185, "02": 731545, "04": 7278717, "05": 3017804, "06": 39512223,
  "08": 5758736, "09": 3565287, "10": 973764, "11": 705749, "12": 21477737,
  "13": 10617423, "15": 1415872, "16": 1787065, "17": 12671821, "18": 6732219,
  "19": 3155070, "20": 2913314, "21": 4467673, "22": 4648794, "23": 1344212,
  "24": 6045680, "25": 6892503, "26": 9986857, "27": 5639632, "28": 2976149,
  "29": 6137428, "30": 1068778, "31": 1934408, "32": 3080156, "33": 1359711,
  "34": 8882190, "35": 2096829, "36": 19453561, "37": 10488084, "38": 762062,
  "39": 11689100, "40": 3956971, "41": 4217737, "42": 12801989, "44": 1059361,
  "45": 5148714, "46": 884659, "47": 6829174, "48": 28995881, "49": 3205958,
  "50": 623989, "51": 8535519, "53": 7614893, "54": 1792147, "55": 5822434,
  "56": 578759,
};

/**
 * Fake inputs so B and C can work before A delivers. 51 states (incl. DC).
 * Flows are gravity-style: contacts with other states weighted by their population.
 */
export function makeFakeInputs() {
  const fips = Object.keys(FAKE_POPULATION).sort();
  const population = { ...FAKE_POPULATION };
  const flows = fips.map((fi, i) => {
    const w = fips.map((fj, j) => (i === j ? 0 : population[fj]));
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / sum);
  });
  return { fips, population, flows };
}
