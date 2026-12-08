// calibrate.mjs: fit model parameters to the real national case curve.
// Run from anywhere: node model/calibrate.mjs   (takes a few minutes)
//
// Compares three versions of the model, all on the 366-day timeline
// (2020-03-01 .. 2021-03-01), against the real 7-day average of reported
// cases per 100k for all states combined:
//
//   A  constant transmission:   fit r0, reportingRate, seedPerMillion
//   B  one intervention window: A + interventionStrength/StartDay/EndDay
//   C  behavior schedule:       r0 = 2.5 and reportingRate = 0.25 fixed, fit a
//                               monthly contact multiplier (transmissionSchedule),
//                               seedPerMillion (capped at 300) and baseCoupling
//   D  schedule + data seeds:   as C, but every state is seeded in proportion to
//                               its real reported cases in the first 31 days
//                               (2020-03-01 .. 03-31), with one fitted scale
//
// Writes model/calibration/results.json and model/calibration/fit.svg.
import fs from "node:fs";
import { runSimulation, loadInputs, dayToDate, NUM_DAYS } from "./model.js";
import { readRepoJsonAsync, readRepoText, readRepoJson, repoFileExists } from "./node-io.mjs";

const T = NUM_DAYS;
const OUT_DIR = new URL("./calibration/", import.meta.url);

// ---- Data -------------------------------------------------------------------

const inputs = { ...(await loadInputs({ fetchJson: readRepoJsonAsync, realCases: false })), numDays: T };
const totalPop = inputs.fips.reduce((a, f) => a + inputs.population[f], 0);

function realNational() {
  // Prefer the model-ready file; fall back to the processed CSV.
  if (repoFileExists("data/cases_daily.json")) {
    const daily = readRepoJson("data/cases_daily.json");
    return {
      source: "data/cases_daily.json",
      byState: Object.fromEntries(inputs.fips.map((f) => [f, daily[f].slice(0, T)])),
      series: Array.from({ length: T }, (_, t) =>
        inputs.fips.reduce((a, f) => a + daily[f][t] * inputs.population[f], 0) / totalPop),
    };
  }
  const lines = readRepoText("data/processed/cases.csv").split(/\r?\n/);
  const head = lines[0].split(",");
  const col = (name) => head.indexOf(name);
  const [cDate, cFips, cAvg] = [col("date"), col("fips"), col("rollingAverageCasesPer100k")];
  const wanted = new Set(inputs.fips);
  const sum = new Float64Array(T);
  const seen = new Uint16Array(T);
  const byState = Object.fromEntries(inputs.fips.map((f) => [f, new Array(T).fill(null)]));
  const start = dayToDate(0).getTime();
  for (let i = 1; i < lines.length; i++) {
    const r = lines[i].split(",");
    if (r.length < head.length || !wanted.has(r[cFips])) continue;
    const day = Math.round((Date.parse(r[cDate] + "T00:00:00Z") - start) / 864e5);
    if (day < 0 || day >= T) continue;
    sum[day] += Number(r[cAvg]) * inputs.population[r[cFips]];
    byState[r[cFips]][day] = Number(r[cAvg]);
    seen[day]++;
  }
  if (seen.some((n) => n !== inputs.fips.length)) throw new Error("cases.csv: some days are missing states");
  return { source: "data/processed/cases.csv", series: Array.from(sum, (v) => v / totalPop), byState };
}

const real = realNational();

// ---- Fitting ----------------------------------------------------------------

function rmse(sim) {
  let s = 0;
  for (let t = 0; t < T; t++) s += (sim[t] - real.series[t]) ** 2;
  return Math.sqrt(s / T);
}

// Each fitted parameter: [name, lo, hi, scale]. The optimizer works on an
// unbounded value u, mapped into [lo, hi] with a logistic curve (on a log
// scale for "log" parameters), so bounds are always respected.
const toValue = ([, lo, hi, scale], u) => {
  const s = 1 / (1 + Math.exp(-u));
  return scale === "log" ? Math.exp(Math.log(lo) + s * (Math.log(hi) - Math.log(lo))) : lo + s * (hi - lo);
};
const toU = ([, lo, hi, scale], v) => {
  const s = scale === "log" ? (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) : (v - lo) / (hi - lo);
  const c = Math.min(1 - 1e-6, Math.max(1e-6, s));
  return Math.log(c / (1 - c));
};

function nelderMead(f, x0, { step = 0.6, maxEvals = 3000, tol = 1e-7 } = {}) {
  const n = x0.length;
  let pts = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + step : v)))];
  let vals = pts.map(f);
  let evals = n + 1;
  while (evals < maxEvals) {
    const order = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b]);
    pts = order.map((i) => pts[i]);
    vals = order.map((i) => vals[i]);
    if (Math.abs(vals[n] - vals[0]) < tol * (1 + Math.abs(vals[0]))) break;
    const cen = x0.map((_, j) => pts.slice(0, n).reduce((a, p) => a + p[j], 0) / n);
    const along = (t) => cen.map((c, j) => c + t * (pts[n][j] - c));
    const xr = along(-1), fr = f(xr); evals++;
    if (fr < vals[0]) {
      const xe = along(-2), fe = f(xe); evals++;
      [pts[n], vals[n]] = fe < fr ? [xe, fe] : [xr, fr];
    } else if (fr < vals[n - 1]) {
      [pts[n], vals[n]] = [xr, fr];
    } else {
      const xc = fr < vals[n] ? along(-0.5) : along(0.5), fc = f(xc); evals++;
      if (fc < Math.min(fr, vals[n])) [pts[n], vals[n]] = [xc, fc];
      else {
        for (let i = 1; i <= n; i++) {
          pts[i] = pts[i].map((v, j) => pts[0][j] + 0.5 * (v - pts[0][j]));
          vals[i] = f(pts[i]); evals++;
        }
      }
    }
  }
  const best = vals.indexOf(Math.min(...vals));
  return { x: pts[best], value: vals[best], evals };
}

// Every fit starts from this fixed base, not from DEFAULTS, so the results do
// not depend on whichever calibrated values DEFAULTS currently hold.
const BASE = {
  r0: 1.5, reportingRate: 0.25, baseCoupling: 0.05,
  seedStates: ["36", "53", "06"], seedPerMillion: 50, seedPerMillionByState: null, seedStartDay: 0,
  interventionStrength: 0, interventionStartDay: 0, interventionEndDay: Infinity,
  transmissionSchedule: null,
};

/** Fit `spec` parameters (built into model params by `build`) from several starts. */
function fit(label, spec, buildPartial, starts, opts) {
  const build = (values) => ({ ...BASE, ...buildPartial(values) });
  const objective = (u) => {
    const values = spec.map((s, i) => toValue(s, u[i]));
    return rmse(runSimulation(build(values), inputs).national);
  };
  let best = null;
  const t0 = Date.now();
  for (const start of starts) {
    let r = nelderMead(objective, spec.map((s, i) => toU(s, start[i])), opts);
    r = nelderMead(objective, r.x, { ...opts, step: 0.2 }); // restart to escape a collapsed simplex
    if (!best || r.value < best.value) best = r;
    process.stdout.write(`  ${label}: start ${starts.indexOf(start) + 1}/${starts.length}, rmse ${r.value.toFixed(2)}\n`);
  }
  const values = spec.map((s, i) => toValue(s, best.x[i]));
  const params = build(values);
  const sim = runSimulation(params, inputs).national;
  console.log(`  ${label}: best rmse ${best.value.toFixed(2)} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  return { label, params, rmse: best.value, sim };
}

const summary = (series) => {
  const peak = series.indexOf(Math.max(...series));
  return {
    peakPer100k: +series[peak].toFixed(1),
    peakDate: dayToDate(peak).toISOString().slice(0, 10),
    totalReportedPct: +((series.reduce((a, b) => a + b, 0) / 1e5) * 100).toFixed(2),
  };
};

console.log(`Real data: ${real.source}; flows: ${inputs.flowsSource}`);
console.log("Real national curve:", summary(real.series));

// A: constant transmission
const specA = [["r0", 1, 4], ["reportingRate", 0.05, 1, "log"], ["seedPerMillion", 0.5, 2000, "log"]];
const buildA = ([r0, reportingRate, seedPerMillion]) => ({ r0, reportingRate, seedPerMillion });
const A = fit("A constant", specA, buildA, [[1.3, 0.25, 50], [1.6, 0.1, 5], [2.5, 0.5, 1], [1.2, 0.8, 300]], { maxEvals: 1500 });

// B: one intervention window
const specB = [...specA, ["interventionStrength", 0, 0.95], ["interventionStartDay", 0, 90], ["interventionEndDay", 30, 365]];
const buildB = ([r0, reportingRate, seedPerMillion, interventionStrength, interventionStartDay, interventionEndDay]) => ({
  r0, reportingRate, seedPerMillion, interventionStrength,
  interventionStartDay: Math.round(interventionStartDay),
  interventionEndDay: Math.round(Math.max(interventionStartDay + 1, interventionEndDay)),
});
const B = fit("B intervention", specB, buildB,
  [[2.5, 0.25, 50, 0.6, 15, 120], [2, 0.15, 20, 0.5, 20, 250], [3, 0.4, 100, 0.7, 10, 90], [1.8, 0.25, 10, 0.4, 30, 200]],
  { maxEvals: 2500 });

// C: monthly behavior schedule with fixed r0 and reportingRate
const KNOT_DAYS = Array.from({ length: 13 }, (_, k) => Math.min(k * 30, T - 1)); // 0, 30, ..., 360
const FIXED_C = { r0: 2.5, reportingRate: 0.25 };
const specC = [["seedPerMillion", 0.5, 300, "log"], ["baseCoupling", 0.01, 0.5, "log"], ...KNOT_DAYS.map((d) => [`contact@${d}`, 0.1, 1.5])];
const buildC = ([seedPerMillion, baseCoupling, ...mult]) => ({
  ...FIXED_C,
  seedPerMillion,
  baseCoupling,
  transmissionSchedule: KNOT_DAYS.map((d, k) => [d, +mult[k].toFixed(4)]),
});
const C = fit("C schedule", specC, buildC,
  [[50, 0.05, ...KNOT_DAYS.map(() => 0.5)], [10, 0.15, 1, 0.4, 0.4, 0.5, 0.5, 0.45, 0.45, 0.5, 0.55, 0.5, 0.45, 0.4, 0.4], [100, 0.3, ...KNOT_DAYS.map(() => 0.45)]],
  { maxEvals: 6000 });

// D: as C, but seeds follow the real early case distribution
const EARLY_DAYS = 31;
const earlyPer100k = Object.fromEntries(inputs.fips.map((f) => [f, real.byState[f].slice(0, EARLY_DAYS).reduce((a, b) => a + (b || 0), 0)]));
const specD = [["seedScale", 0.1, 2000, "log"], ["baseCoupling", 0.01, 0.5, "log"], ...KNOT_DAYS.map((d) => [`contact@${d}`, 0.1, 1.5])];
const buildD = ([seedScale, baseCoupling, ...mult]) => ({
  ...FIXED_C,
  seedPerMillionByState: Object.fromEntries(inputs.fips.filter((f) => earlyPer100k[f] > 0).map((f) => [f, +(seedScale * earlyPer100k[f]).toFixed(3)])),
  baseCoupling,
  transmissionSchedule: KNOT_DAYS.map((d, k) => [d, +mult[k].toFixed(4)]),
});
const D = fit("D schedule + data seeds", specD, buildD,
  [[20, 0.05, ...KNOT_DAYS.map(() => 0.5)], [100, 0.15, 1, 0.4, 0.4, 0.5, 0.5, 0.45, 0.45, 0.5, 0.55, 0.5, 0.45, 0.4, 0.4], [5, 0.02, ...C.params.transmissionSchedule.map(([, m]) => m)]],
  { maxEvals: 6000 });

// ---- Output -----------------------------------------------------------------

function stateErrors(params) {
  const sim = runSimulation(params, inputs).cases;
  const errs = inputs.fips.map((f) => {
    let s = 0;
    for (let t = 0; t < T; t++) s += (sim[f][t] - real.byState[f][t]) ** 2;
    return [f, Math.sqrt(s / T)];
  }).sort((a, b) => a[1] - b[1]);
  const median = errs[Math.floor(errs.length / 2)][1];
  return { medianStateRmse: +median.toFixed(2), worstStates: errs.slice(-3).reverse().map(([f, e]) => `${f}: ${e.toFixed(1)}`) };
}

const variants = [A, B, C, D].map((v) => ({ label: v.label, rmse: +v.rmse.toFixed(3), ...summary(v.sim), ...stateErrors(v.params), params: v.params }));
const results = {
  createdBy: "model/calibrate.mjs",
  realData: real.source,
  flows: inputs.flowsSource,
  timeline: `${dayToDate(0).toISOString().slice(0, 10)} .. ${dayToDate(T - 1).toISOString().slice(0, 10)} (${T} days)`,
  objective: "RMSE between simulated and real national reported cases per 100k per day (7-day average)",
  real: summary(real.series),
  variants,
};
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(new URL("results.json", OUT_DIR), JSON.stringify(results, null, 2) + "\n");
fs.writeFileSync(new URL("fit.svg", OUT_DIR), svgChart(real.series, [A, B, C, D]));
console.log("\n" + JSON.stringify(variants.map(({ params, ...rest }) => rest), null, 1));
console.log("wrote model/calibration/results.json and model/calibration/fit.svg");

/** A plain SVG line chart: real curve plus each fitted variant. */
function svgChart(realSeries, fits) {
  const W = 960, H = 420, m = { t: 40, r: 250, b: 40, l: 55 };
  const ymax = Math.ceil(Math.max(...realSeries, ...fits.flatMap((f) => f.sim)) / 10) * 10;
  const X = (t) => m.l + (t / (T - 1)) * (W - m.l - m.r);
  const Y = (v) => H - m.b - (v / ymax) * (H - m.t - m.b);
  const path = (s) => s.map((v, t) => `${t ? "L" : "M"}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  const colors = ["#e69f00", "#0072b2", "#009e73", "#cc79a7"];
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="system-ui, sans-serif" font-size="12">`,
    `<rect width="${W}" height="${H}" fill="white"/>`,
    `<text x="${m.l}" y="22" font-size="14" font-weight="600">Model calibration: national reported cases per 100k per day</text>`];
  for (let v = 0; v <= ymax; v += ymax / 5) {
    out.push(`<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eee"/>`,
      `<text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" fill="#555">${v}</text>`);
  }
  for (let t = 0; t < T; t++) {
    const d = dayToDate(t);
    if (d.getUTCDate() === 1 && d.getUTCMonth() % 2 === 0) {
      out.push(`<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle" fill="#555">${d.toLocaleString("en-US", { month: "short", timeZone: "UTC" })} ${d.getUTCFullYear()}</text>`);
    }
  }
  out.push(`<line x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#999"/>`);
  out.push(`<path d="${path(realSeries)}" fill="none" stroke="#222" stroke-width="2.5"/>`);
  fits.forEach((f, i) => out.push(`<path d="${path(f.sim)}" fill="none" stroke="${colors[i]}" stroke-width="2"/>`));
  const legend = [["Real (7-day avg)", "#222"], ...fits.map((f, i) => [`${f.label} (RMSE ${f.rmse.toFixed(1)})`, colors[i]])];
  legend.forEach(([label, c], i) => {
    const y = m.t + 10 + i * 20;
    out.push(`<line x1="${W - m.r + 15}" x2="${W - m.r + 35}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2.5"/>`,
      `<text x="${W - m.r + 40}" y="${y + 4}">${label}</text>`);
  });
  out.push("</svg>");
  return out.join("\n") + "\n";
}
