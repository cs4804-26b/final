// model.js: geographic SEIR, one model per state coupled by travel flows.
// Plain ES module, no dependencies. Works in the browser and in Node.
//
// Output shape matches data/cases_daily.json: { fips: [cases per 100k per day] }.
// Time axis: day 0 = 2020-03-01. The number of days follows cases_daily.json
// when it is loaded, and is NUM_DAYS (366, through 2021-03-01) otherwise.
//
// This is a "what-if" explorer, not a forecast. See model/README.md.

export const START_DATE = "2020-03-01";
// The real US vaccine rollout began 2020-12-14, day 288 of the timeline.
export const REAL_VACCINATION_START_DAY = 288;
export const NUM_DAYS = 366; // default timeline: 2020-03-01 .. 2021-03-01 inclusive

/** Date (UTC midnight) for a day index. dayToDate(0) -> 2020-03-01. */
export function dayToDate(day) {
  const d = new Date(START_DATE + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + day);
  return d;
}

/**
 * The user-facing sliders, for the default 366-day timeline. Whoever builds the
 * site controls can generate them from this list (or from getSliders(numDays)
 * for a different timeline length). clampParams() keeps values in these ranges.
 */
export const SLIDERS = [
  { key: "r0", label: "Basic reproduction number (R0)", min: 1.0, max: 4.0, step: 0.1, default: 2.5 },
  { key: "incubationDays", label: "Incubation period (days)", min: 2, max: 10, step: 0.5, default: 5 },
  { key: "infectiousDays", label: "Infectious period (days)", min: 3, max: 14, step: 0.5, default: 7 },
  { key: "vaccinationUptake", label: "Vaccine uptake (share of the real rollout)", min: 0, max: 1.5, step: 0.05, default: 1 },
  { key: "vaccinationStartDay", label: "Vaccination start (day)", min: 0, max: NUM_DAYS - 1, step: 1, default: REAL_VACCINATION_START_DAY },
  // Used only when useHistoricalVaccinations is false (a hypothetical rollout).
  { key: "vaccinationCoverage", label: "Vaccinated (hypothetical rollout)", min: 0, max: 0.9, step: 0.01, default: 0.65 },
  { key: "immunityDays", label: "Immunity lasts (days)", min: 60, max: 1095, step: 15, default: 255 },
  { key: "travelRestriction", label: "Travel restriction", min: 0, max: 1, step: 0.01, default: 0 },
];

/** The sliders for a timeline of `numDays` days (only the day slider's max changes). */
export function getSliders(numDays = NUM_DAYS) {
  return SLIDERS.map((s) => (s.key === "vaccinationStartDay" ? { ...s, max: numDays - 1 } : { ...s }));
}

// Calibrated by model/calibrate.mjs (version E in model/calibration/results.json)
// against the real national 7-day average of reported cases, 2020-03-01 .. 2022-03-01,
// with real vaccination data. To recalibrate: run `node model/calibrate.mjs --only E`
// and copy version E's values here.
export const CALIBRATION = {
  r0: 2.5, // fixed during the fit: the virus's own transmissibility (original strain)
  reportingRate: 0.25, // fixed during the fit: about 1 in 4 infections reported
  baseCoupling: 0.144, // fitted
  immunityDays: 255, // fitted (248), rounded to the slider step: immunity fades over ~8 months
  // Contact level over time (1 = normal contact). Fitted monthly knots. In year
  // one this is mostly behavior (distancing, closures); in year two it also
  // absorbs the Delta (summer 2021) and Omicron (winter 2021-22) variants,
  // which the model does not represent. The sliders act on top of it.
  transmissionSchedule: [
    [0, 1.629], [30, 0.737], [60, 0.296], [90, 0.417], [120, 0.619], [150, 0.387], [180, 0.384],
    [210, 0.387], [240, 0.69], [270, 0.531], [300, 0.538], [330, 0.438], [360, 0.337], [390, 0.725],
    [420, 0.585], [450, 0.499], [480, 0.818], [510, 1.341], [540, 0.98], [570, 0.624], [600, 0.778],
    [630, 0.438], [660, 1.995], [690, 1.213], [720, 0.102],
  ],
  // Infectious per million on 2020-03-01: proportional to each state's real
  // reported cases in March 2020, with one fitted scale factor.
  seedPerMillionByState: {
    "10": 26.8, "11": 58.8, "12": 24.6, "13": 29.8, "15": 13.5, "16": 20.4, "17": 37.9, "18": 23.9,
    "19": 12.1, "20": 12, "21": 10.7, "22": 90, "23": 20.2, "24": 21.2, "25": 75.5, "26": 59.9,
    "27": 10.2, "28": 28.7, "29": 16.9, "30": 16.1, "31": 7.8, "32": 31.6, "33": 21.7, "34": 157.1,
    "35": 12.8, "36": 337.9, "37": 12.2, "38": 14, "39": 15.3, "40": 11.9, "41": 14.3, "42": 28.7,
    "44": 32.1, "45": 17.4, "46": 10.5, "47": 25.5, "48": 10.2, "49": 23.7, "50": 41.4, "51": 11.6,
    "53": 69.2, "54": 7.8, "55": 21.9, "56": 18, "01": 18.4, "02": 17, "04": 14.6, "05": 18,
    "06": 18.4, "08": 45, "09": 62.7,
  },
};

export const DEFAULTS = {
  // slider parameters
  r0: CALIBRATION.r0,
  incubationDays: 5,
  infectiousDays: 7,
  vaccinationUptake: 1, // with real vaccination data: 1 = the real rollout, 0.5 = half as many people, ...
  vaccinationStartDay: REAL_VACCINATION_START_DAY, // with real data, moving this shifts the real rollout in time
  travelRestriction: 0, // 0 = normal travel, 1 = no travel between states
  // How long immunity from infection or vaccination lasts, on average: people
  // leave R for S at rate 1/immunityDays (an SEIRS model). Infinity = permanent.
  immunityDays: CALIBRATION.immunityDays,
  // true: follow the real vaccination data (inputs.vaccination), scaled by
  // vaccinationUptake and shifted by vaccinationStartDay.
  // false, or no data loaded: a hypothetical rollout, vaccinationCoverage x
  // efficacy moved S -> R over vaccRampDays from vaccinationStartDay.
  useHistoricalVaccinations: true,
  vaccinationCoverage: 0.65, // about the real share fully vaccinated by early 2022
  // seeding
  seedStates: ["36", "53", "06"], // NY, WA, CA; used only when seedPerMillionByState is null
  seedPerMillion: 50, // infectious per million in each of seedStates
  // Per-state seeds { fips: infectious per million }. When set, it replaces
  // seedStates/seedPerMillion (states not listed get no seed).
  seedPerMillionByState: CALIBRATION.seedPerMillionByState,
  seedStartDay: 0,
  // Time-varying contact level: [[day, multiplier], ...] knots, linearly
  // interpolated and held constant past the ends; multiplies beta each day.
  // null = constant contact (multiplier 1). See contactMultipliers().
  transmissionSchedule: CALIBRATION.transmissionSchedule,
  // extra lockdown-style cut on top of the schedule (off by default)
  interventionStrength: 0, // 0..1, fraction cut from beta while active
  interventionStartDay: 0,
  interventionEndDay: Infinity, // exclusive; Infinity = never ends
  // fixed assumptions (documented in model/README.md)
  baseCoupling: CALIBRATION.baseCoupling, // c0: share of contacts that are with other states
  reportingRate: CALIBRATION.reportingRate, // fraction of new symptomatic infections that get reported
  vaccineEfficacy: 0.9,
  vaccRampDays: 90,
  stepsPerDay: 4,
  numDays: NUM_DAYS, // overridden by inputs.numDays when the real data sets it
  // output option: also return `spread`, the modeled infections passed between
  // states each day (for the map's spread animation). Off by default.
  trackSpread: false,
};

/**
 * The model without the calibrated behavior and seeds: constant contact,
 * seeds only in NY, WA and CA, permanent immunity. Pass as params to see a "pure SEIR" run:
 * runSimulation({ ...UNCALIBRATED, r0: 1.5 }, inputs).
 */
export const UNCALIBRATED = {
  transmissionSchedule: null,
  seedPerMillionByState: null,
  baseCoupling: 0.05,
  immunityDays: Infinity,
};

/**
 * Clamp the slider keys of `params` to the slider ranges for a timeline of
 * `numDays` days. Other keys pass through unchanged.
 */
export function clampParams(params = {}, numDays = NUM_DAYS) {
  const out = { ...params };
  for (const s of getSliders(numDays)) {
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
    // One isolated state has an all-zero row; that is allowed.
    if (n > 1 && Math.abs(sum - 1) > tol) {
      throw new Error(`flows row ${i} (fips "${fips[i]}") sums to ${sum}, expected 1`);
    }
  }
}

function checkParams(p) {
  const pos = ["incubationDays", "infectiousDays", "vaccRampDays", "stepsPerDay", "numDays"];
  if (!(p.immunityDays > 0)) throw new Error(`parameter immunityDays must be positive (Infinity = permanent), got ${p.immunityDays}`);
  for (const k of pos) {
    if (!(Number.isFinite(p[k]) && p[k] > 0)) throw new Error(`parameter ${k} must be a positive number, got ${p[k]}`);
  }
  const unit = ["vaccinationCoverage", "travelRestriction", "interventionStrength", "baseCoupling", "reportingRate", "vaccineEfficacy"];
  for (const k of unit) {
    if (!(Number.isFinite(p[k]) && p[k] >= 0 && p[k] <= 1)) throw new Error(`parameter ${k} must be in [0, 1], got ${p[k]}`);
  }
  const nonneg = ["r0", "seedPerMillion", "vaccinationUptake"];
  for (const k of nonneg) {
    if (!(Number.isFinite(p[k]) && p[k] >= 0)) throw new Error(`parameter ${k} must be a non-negative number, got ${p[k]}`);
  }
  if (!Array.isArray(p.seedStates)) throw new Error("parameter seedStates must be an array of fips codes");
  if (p.seedPerMillionByState != null) {
    const ok = typeof p.seedPerMillionByState === "object" &&
      Object.values(p.seedPerMillionByState).every((v) => Number.isFinite(v) && v >= 0);
    if (!ok) throw new Error("seedPerMillionByState must be { fips: non-negative number }");
  }
  if (p.transmissionSchedule != null) {
    const ok = Array.isArray(p.transmissionSchedule) && p.transmissionSchedule.length > 0 &&
      p.transmissionSchedule.every((k, i, a) => Array.isArray(k) && Number.isFinite(k[0]) && Number.isFinite(k[1]) &&
        k[1] >= 0 && (i === 0 || k[0] > a[i - 1][0]));
    if (!ok) throw new Error("transmissionSchedule must be [[day, multiplier], ...] with increasing days and multipliers >= 0");
  }
  if (!Number.isInteger(p.stepsPerDay) || !Number.isInteger(p.numDays)) {
    throw new Error("stepsPerDay and numDays must be integers");
  }
}

/**
 * People made immune by vaccine per day, per state, from the real coverage
 * curves in inputs.vaccination (share of each state fully vaccinated, by day).
 * vaccinationStartDay shifts the real rollout in time; vaccinationUptake scales
 * it (coverage capped at 95%). Returns a Float64Array indexed [i * T + day].
 */
function vaccineDoses(p, inputs, N, T) {
  const n = inputs.fips.length;
  const shift = Math.round(p.vaccinationStartDay - REAL_VACCINATION_START_DAY);
  const out = new Float64Array(n * T);
  for (let i = 0; i < n; i++) {
    const cov = inputs.vaccination[inputs.fips[i]];
    const at = (t) => {
      const k = t - shift;
      if (k < 0) return 0;
      return Math.min(0.95, p.vaccinationUptake * cov[Math.min(k, cov.length - 1)]) * p.vaccineEfficacy;
    };
    let prev = at(-1);
    for (let t = 0; t < T; t++) {
      const now = at(t);
      out[i * T + t] = Math.max(0, now - prev) * N[i]; // data corrections can dip; count those as 0
      prev = Math.max(prev, now);
    }
  }
  return out;
}

/**
 * Daily contact multipliers (length numDays) from a schedule of [day, multiplier]
 * knots: linear between knots, constant before the first and after the last.
 * A null schedule gives all ones.
 */
export function contactMultipliers(schedule, numDays) {
  const out = new Float64Array(numDays).fill(1);
  if (!schedule || schedule.length === 0) return out;
  let k = 0;
  for (let d = 0; d < numDays; d++) {
    while (k < schedule.length - 1 && schedule[k + 1][0] <= d) k++;
    const [d0, m0] = schedule[k];
    if (d <= d0 || k === schedule.length - 1) out[d] = d < d0 ? schedule[0][1] : m0;
    else {
      const [d1, m1] = schedule[k + 1];
      out[d] = m0 + ((m1 - m0) * (d - d0)) / (d1 - d0);
    }
  }
  return out;
}

/**
 * Run the coupled SEIR model.
 *
 * params: any subset of DEFAULTS. Values are used as given (call clampParams()
 *   first for slider input). Out-of-range values that make no sense throw.
 * inputs: { fips, population, flows, numDays? }, see validateInputs(). If
 *   inputs.numDays is set (loadInputs() sets it from cases_daily.json), it is
 *   the default timeline length; params.numDays still takes precedence.
 *
 * returns {
 *   fips, numDays,
 *   cases:    { fips: number[numDays] }  reported new cases per 100k per day,
 *   national: number[numDays]            same, for all states combined,
 *   final:    { S, E, I, R: number[] }   compartments after the last day, ordered like fips
 *   spread:   Float32Array | null        only with params.trackSpread (see below)
 * }
 *
 * spread[day * n * n + i * n + j] (n = fips.length) is the number of new
 * infections in state fips[i] on that day caused by contact with infectious
 * residents of state fips[j], estimated from start-of-day values:
 *   beta_t * c * flows[i][j] * I_j/N_j * S_i
 * These are modeled infections (not reported cases), and they come from the
 * flow matrix (gravity model unless flows.json exists), not from travel records.
 */
export function runSimulation(params, inputs) {
  const p = { ...DEFAULTS, ...(inputs && inputs.numDays ? { numDays: inputs.numDays } : {}), ...params };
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
  // Real vaccination: people made immune by vaccine each day, per state.
  const realVax = p.useHistoricalVaccinations && inputs.vaccination ? vaccineDoses(p, inputs, N, T) : null;
  const wane = Number.isFinite(p.immunityDays) ? 1 / p.immunityDays : 0;
  const seedSet = new Set(p.seedStates);
  const contact = contactMultipliers(p.transmissionSchedule, T);
  const totalN = N.reduce((a, b) => a + b, 0);

  const out = fips.map(() => new Array(T).fill(0));
  const national = new Array(T).fill(0);
  const newSym = new Float64Array(n);
  const spread = p.trackSpread ? new Float32Array(T * n * n) : null;

  for (let day = 0; day < T; day++) {
    if (day === p.seedStartDay) {
      for (let i = 0; i < n; i++) {
        const perMillion = p.seedPerMillionByState
          ? p.seedPerMillionByState[fips[i]] || 0
          : seedSet.has(fips[i]) ? p.seedPerMillion : 0;
        if (perMillion === 0) continue;
        const seed = Math.min((perMillion * N[i]) / 1e6, S[i]);
        I[i] += seed;
        S[i] -= seed;
      }
    }

    const intervening = day >= p.interventionStartDay && day < p.interventionEndDay;
    const beta = beta0 * contact[day] * (intervening ? 1 - p.interventionStrength : 1);
    const vaccinating = !realVax && day >= p.vaccinationStartDay && day < vacEnd;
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
      if (spread) {
        const base = day * n * n;
        for (let i = 0; i < n; i++) {
          const k = beta * c * S[i];
          const off = i * n;
          for (let j = 0; j < n; j++) spread[base + off + j] = k * F[off + j] * frac[j];
        }
      }
    }

    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < n; i++) {
        const lambda = beta * ((1 - c) * (I[i] / N[i]) + c * mix[i]);

        const newExp = Math.min(lambda * S[i] * dt, S[i]);
        const newInf = sigma * E[i] * dt;
        const newRec = gamma * I[i] * dt;
        const waned = wane * R[i] * dt;
        let vac = 0;
        if (realVax) {
          // That day's real doses, spread over the substeps; never more than S left.
          vac = Math.max(0, Math.min(realVax[i * T + day] * dt, S[i] - newExp));
        } else if (vaccinating) {
          // Linear ramp toward the target; never past it, never more than S left.
          vac = (vacTarget[i] / p.vaccRampDays) * dt;
          vac = Math.max(0, Math.min(vac, vacTarget[i] - vacDone[i], S[i] - newExp));
          vacDone[i] += vac;
        }

        S[i] += waned - newExp - vac;
        E[i] += newExp - newInf;
        I[i] += newInf - newRec;
        R[i] += newRec + vac - waned;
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
    spread,
  };
}

// ---------------------------------------------------------------------------
// Geography: state centroids and gravity flows
// ---------------------------------------------------------------------------

/**
 * Area-weighted centroid [lon, lat] of each state in a TopoJSON topology such
 * as data/rawData/states-10m.json (us-atlas). Returns { fips: [lon, lat] } for
 * every geometry in topology.objects[objectName] that has an id.
 * Longitudes east of 0 are shifted by -360 so Alaska's Aleutian Islands, which
 * cross the 180th meridian, do not pull its centroid to the wrong side.
 */
export function centroidsFromTopology(topology, objectName = "states") {
  const obj = topology && topology.objects && topology.objects[objectName];
  if (!obj) throw new Error(`topology has no object "${objectName}"`);
  const tf = topology.transform;

  // Decode every arc once (TopoJSON arcs are delta-encoded when quantized).
  const arcs = topology.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      let lon, lat;
      if (tf) {
        x += dx; y += dy;
        lon = x * tf.scale[0] + tf.translate[0];
        lat = y * tf.scale[1] + tf.translate[1];
      } else {
        lon = dx; lat = dy;
      }
      return [lon > 0 ? lon - 360 : lon, lat];
    });
  });

  const ring = (indexes) => {
    const pts = [];
    for (const k of indexes) {
      const a = k >= 0 ? arcs[k] : arcs[~k].slice().reverse();
      // Consecutive arcs share an endpoint; skip the duplicate.
      pts.push(...(pts.length ? a.slice(1) : a));
    }
    return pts;
  };

  const out = {};
  for (const g of obj.geometries) {
    if (g.id === undefined || g.id === null) continue;
    const polygons = g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : [];
    let A = 0, cx = 0, cy = 0;
    for (const poly of polygons) {
      // Signed shoelace area; holes have the opposite orientation to the outer
      // ring, so summing signed areas subtracts them. Normalize by the outer ring's sign.
      let pa = 0, px = 0, py = 0, sign = 0;
      poly.forEach((indexes, r) => {
        const pts = ring(indexes);
        let a = 0, sx = 0, sy = 0;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const cross = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
          a += cross;
          sx += (pts[j][0] + pts[i][0]) * cross;
          sy += (pts[j][1] + pts[i][1]) * cross;
        }
        if (r === 0) sign = Math.sign(a) || 1;
        pa += a; px += sx; py += sy;
      });
      pa *= sign; px *= sign; py *= sign;
      A += pa; cx += px; cy += py;
    }
    if (A > 0) out[String(g.id)] = [cx / (3 * A), cy / (3 * A)];
  }
  return out;
}

/** Great-circle distance in km between two [lon, lat] points. */
export function distanceKm([lon1, lat1], [lon2, lat2]) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const GRAVITY_DEFAULTS = {
  distanceExponent: 2, // classic gravity model: contact falls off with distance squared
  minDistanceKm: 100, // floor so very close centroids (e.g. DC and MD) don't dominate
};

/**
 * Gravity-model flow matrix: the weight from state i to state j is
 *   population_j / max(distance_ij, minDistanceKm) ^ distanceExponent,
 * then each row is normalized to sum to 1 (diagonal 0). Rows are ordered like `fips`.
 * centroids: { fips: [lon, lat] }, e.g. from centroidsFromTopology().
 */
export function makeGravityFlows(fips, population, centroids, options = {}) {
  const { distanceExponent, minDistanceKm } = { ...GRAVITY_DEFAULTS, ...options };
  for (const f of fips) {
    if (!centroids[f]) throw new Error(`no centroid for fips "${f}"`);
  }
  return fips.map((fi, i) => {
    const w = fips.map((fj, j) => {
      if (i === j) return 0;
      const d = Math.max(distanceKm(centroids[fi], centroids[fj]), minDistanceKm);
      return population[fj] / d ** distanceExponent;
    });
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / sum);
  });
}

// ---------------------------------------------------------------------------
// Loading the real data
// ---------------------------------------------------------------------------

// Data paths are relative to the repository root. The root is found from this
// file's own location (model/model.js), so loading works the same whether the
// page is index.html at the root or model/model-demo.html.
export const REPO_ROOT = new URL("../", import.meta.url);

export const DATA_PATHS = {
  population: "data/population.json", // { "06": 39512223, ... } (a [{fips, population}] list also works)
  populationFallback: "data/processed/population.json", // used if population.json is missing
  flows: "data/flows.json", // optional: { "fips": [...], "matrix": [[...]] }
  cases: "data/cases_daily.json", // optional: { "06": [cases per 100k, 7-day avg], ... }
  casesCsvFallback: "data/processed/cases.csv", // real cases if cases_daily.json is missing (does not set numDays)
  vaccination: "data/vaccinations_daily.json", // optional: { "06": [share fully vaccinated, by day], ... }
  topology: "data/rawData/states-10m.json", // used for gravity flows when flows.json is missing
};

async function fetchJsonOrNull(fetchJson, path) {
  try {
    return await fetchJson(path);
  } catch {
    return null;
  }
}

async function defaultFetchJson(path) {
  const r = await fetch(new URL(path, REPO_ROOT));
  if (!r.ok) throw new Error(`could not load ${path}: HTTP ${r.status}`);
  return r.json();
}

async function defaultFetchText(path) {
  const r = await fetch(new URL(path, REPO_ROOT));
  if (!r.ok) throw new Error(`could not load ${path}: HTTP ${r.status}`);
  return r.text();
}

/**
 * Real cases from the processed CSV (data/processed/cases.csv): one row per
 * state and date, with a rollingAverageCasesPer100k column. Returns
 * { fips: number[numDays] } starting at START_DATE; missing values are null.
 */
export function parseCasesCsv(text, fips, numDays = NUM_DAYS) {
  const lines = text.split(/\r?\n/);
  const head = lines[0].split(",");
  const [cDate, cFips, cAvg] = ["date", "fips", "rollingAverageCasesPer100k"].map((name) => head.indexOf(name));
  if (cDate < 0 || cFips < 0 || cAvg < 0) throw new Error("cases CSV needs date, fips and rollingAverageCasesPer100k columns");
  const out = Object.fromEntries(fips.map((f) => [f, new Array(numDays).fill(null)]));
  const start = Date.parse(START_DATE + "T00:00:00Z");
  for (let k = 1; k < lines.length; k++) {
    const r = lines[k].split(",");
    const series = out[r[cFips]];
    if (!series || r[cAvg] === "" || r[cAvg] === undefined) continue;
    const day = Math.round((Date.parse(r[cDate] + "T00:00:00Z") - start) / 864e5);
    if (day >= 0 && day < numDays) series[day] = Number(r[cAvg]);
  }
  return out;
}

/**
 * Load the model inputs from the data files.
 *
 * options: { paths?: partial DATA_PATHS, fetchJson?: (path) => Promise<json>,
 *            fetchText?: (path) => Promise<string>, realCases?: boolean }
 *   fetchJson/fetchText get a path relative to the repo root. They default to
 *   fetch() from REPO_ROOT; Node scripts pass file readers (see node-io.mjs).
 *   realCases: false skips loading the real case data.
 *
 * - population.json is required (falls back to data/processed/population.json).
 * - flows.json is used if present. Otherwise flows are built with
 *   makeGravityFlows() from state centroids in the TopoJSON file.
 * - cases_daily.json is optional. If present, it is returned as `realCases`
 *   and its length sets `numDays`, so the timeline follows the real data.
 *   Otherwise realCases comes from data/processed/cases.csv if that loads
 *   (numDays stays at NUM_DAYS), or is null.
 *
 * - vaccinations_daily.json is optional. If present, it is returned as
 *   `vaccination` (see prepareVaccination) and the model follows it.
 *
 * returns { fips, population, flows, flowsSource, numDays, realCases, realCasesSource,
 *           vaccination, vaccinationSource }
 */
export async function loadInputs(options = {}) {
  const paths = { ...DATA_PATHS, ...(options.paths || {}) };
  const fetchJson = options.fetchJson || defaultFetchJson;
  const fetchText = options.fetchText || defaultFetchText;
  const wantCases = options.realCases !== false;

  const [popMain, flowsFile, casesFile, vaxFile] = await Promise.all([
    fetchJsonOrNull(fetchJson, paths.population),
    fetchJsonOrNull(fetchJson, paths.flows),
    wantCases ? fetchJsonOrNull(fetchJson, paths.cases) : null,
    paths.vaccination ? fetchJsonOrNull(fetchJson, paths.vaccination) : null,
  ]);
  const popFile = popMain || (paths.populationFallback && (await fetchJsonOrNull(fetchJson, paths.populationFallback)));
  if (!popFile) throw new Error(`could not load population from ${paths.population} or ${paths.populationFallback}`);

  const population = {};
  if (Array.isArray(popFile)) popFile.forEach((r) => (population[r.fips] = r.population));
  else Object.assign(population, popFile);

  let fips, flows, flowsSource;
  if (flowsFile) {
    fips = flowsFile.fips;
    flows = flowsFile.matrix;
    flowsSource = paths.flows;
  } else {
    const topology = await fetchJson(paths.topology);
    const centroids = centroidsFromTopology(topology);
    fips = Object.keys(population).filter((f) => centroids[f]).sort();
    flows = makeGravityFlows(fips, population, centroids);
    flowsSource = "gravity model from " + paths.topology;
  }

  let numDays = NUM_DAYS;
  let realCases = null, realCasesSource = null;
  if (casesFile) {
    const lengths = new Set(fips.map((f) => (casesFile[f] ? casesFile[f].length : -1)));
    if (lengths.has(-1)) throw new Error(`${paths.cases} is missing some states`);
    if (lengths.size !== 1) throw new Error(`${paths.cases}: states have different numbers of days`);
    numDays = [...lengths][0];
    realCases = casesFile;
    realCasesSource = paths.cases;
  } else if (wantCases && paths.casesCsvFallback) {
    try {
      realCases = parseCasesCsv(await fetchText(paths.casesCsvFallback), fips, numDays);
      realCasesSource = paths.casesCsvFallback;
    } catch {
      realCases = null;
    }
  }

  let vaccination = null;
  if (vaxFile && fips.every((f) => Array.isArray(vaxFile[f]))) {
    vaccination = Object.fromEntries(fips.map((f) => [f, prepareVaccination(vaxFile[f], numDays)]));
  }

  const inputs = {
    fips, population, flows, flowsSource, numDays, realCases, realCasesSource,
    vaccination, vaccinationSource: vaccination ? paths.vaccination : null,
  };
  validateInputs(inputs);
  return inputs;
}

/**
 * One state's real vaccination curve (share fully vaccinated, by day), made
 * ready for the model: cut or padded to numDays, and with the rollout's first
 * weeks filled in. The CDC state series starts on 2021-03-05 (day 369) at
 * about 8%, but vaccination began 2020-12-14 (day 288), so the zeros between
 * are replaced by a straight ramp from 0 at day 288 to the first real value.
 */
export function prepareVaccination(series, numDays) {
  const out = new Array(numDays);
  for (let t = 0; t < numDays; t++) {
    const v = series[Math.min(t, series.length - 1)];
    out[t] = Number.isFinite(v) && v > 0 ? Math.min(v, 1) : 0;
  }
  const first = out.findIndex((v) => v > 0);
  if (first > REAL_VACCINATION_START_DAY) {
    for (let t = REAL_VACCINATION_START_DAY; t < first; t++) {
      out[t] = (out[first] * (t - REAL_VACCINATION_START_DAY)) / (first - REAL_VACCINATION_START_DAY);
    }
  }
  return out;
}

// Approximate 2019 Census population estimates, for makeFakeInputs() only.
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
 * Fake inputs for tests and offline work: 51 states (incl. DC), approximate
 * populations, and flows weighted by destination population only (no distance).
 */
export function makeFakeInputs() {
  const fips = Object.keys(FAKE_POPULATION).sort();
  const population = { ...FAKE_POPULATION };
  const flows = fips.map((fi, i) => {
    const w = fips.map((fj, j) => (i === j ? 0 : population[fj]));
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / sum);
  });
  return { fips, population, flows, numDays: NUM_DAYS };
}
