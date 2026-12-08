// calibrate.mjs: fit model parameters to the real national case curve.
//   node model/calibrate.mjs              all versions (about 15 minutes)
//   node model/calibrate.mjs --only E     only the two-year version; A-D are
//                                         kept from the previous results.json
//
// Year one (366 days, 2020-03-01 .. 2021-03-01), permanent immunity and the
// simple 90-day vaccine ramp. These compare model designs:
//   A  constant transmission:   fit r0, reportingRate, seedPerMillion
//   B  one intervention window: A + interventionStrength/StartDay/EndDay
//   C  behavior schedule:       r0 = 2.5 and reportingRate = 0.25 fixed, fit a
//                               monthly contact multiplier (transmissionSchedule),
//                               seedPerMillion (capped at 300) and baseCoupling
//   D  schedule + data seeds:   as C, but every state is seeded in proportion to
//                               its real reported cases in March 2020, with one
//                               fitted scale
//
// Both years (the full timeline of data/cases_daily.json, 731 days through
// 2022-03-01), with real vaccination data and fading immunity:
//   E  as D over both years, plus immunityDays (how long immunity lasts)
//
// Every version is fitted against the real 7-day average of reported cases per
// 100k for all states combined, by minimizing the RMSE.
// Writes model/calibration/results.json, fit.svg (year one) and fit-two-years.svg (E).
import fs from "node:fs";
import { runSimulation, loadInputs, dayToDate, NUM_DAYS } from "./model.js";
import { readRepoJsonAsync, readRepoText, readRepoJson, repoFileExists } from "./node-io.mjs";

const OUT_DIR = new URL("./calibration/", import.meta.url);
const ONLY_E = process.argv.includes("--only") && process.argv[process.argv.indexOf("--only") + 1] === "E";

// ---- Data -------------------------------------------------------------------

// Load everything, real cases included: the case data sets the full timeline
// length, and the vaccination curves are prepared for that length.
const loaded = await loadInputs({ fetchJson: readRepoJsonAsync });
const totalPop = loaded.fips.reduce((a, f) => a + loaded.population[f], 0);

/** The real curves for the first T days: { source, series (national), byState }. */
function realCurves(T) {
  // Prefer the model-ready file; fall back to the processed CSV.
  if (repoFileExists("data/cases_daily.json")) {
    const daily = readRepoJson("data/cases_daily.json");
    if (daily[loaded.fips[0]].length < T) throw new Error(`cases_daily.json has fewer than ${T} days`);
    return {
      source: "data/cases_daily.json",
      byState: Object.fromEntries(loaded.fips.map((f) => [f, daily[f].slice(0, T)])),
      series: Array.from({ length: T }, (_, t) =>
        loaded.fips.reduce((a, f) => a + daily[f][t] * loaded.population[f], 0) / totalPop),
    };
  }
  const lines = readRepoText("data/processed/cases.csv").split(/\r?\n/);
  const head = lines[0].split(",");
  const col = (name) => head.indexOf(name);
  const [cDate, cFips, cAvg] = [col("date"), col("fips"), col("rollingAverageCasesPer100k")];
  const wanted = new Set(loaded.fips);
  const sum = new Float64Array(T);
  const seen = new Uint16Array(T);
  const byState = Object.fromEntries(loaded.fips.map((f) => [f, new Array(T).fill(null)]));
  const start = dayToDate(0).getTime();
  for (let i = 1; i < lines.length; i++) {
    const r = lines[i].split(",");
    if (r.length < head.length || !wanted.has(r[cFips])) continue;
    const day = Math.round((Date.parse(r[cDate] + "T00:00:00Z") - start) / 864e5);
    if (day < 0 || day >= T) continue;
    sum[day] += Number(r[cAvg]) * loaded.population[r[cFips]];
    byState[r[cFips]][day] = Number(r[cAvg]);
    seen[day]++;
  }
  if (seen.some((n) => n !== loaded.fips.length)) throw new Error("cases.csv: some days are missing states");
  return { source: "data/processed/cases.csv", series: Array.from(sum, (v) => v / totalPop), byState };
}

// A fitting context: a timeline length, the inputs for it, and the real curves.
function context(T) {
  return { T, inputs: { ...loaded, numDays: T }, real: realCurves(T) };
}

const year1 = context(NUM_DAYS);
const full = context(loaded.numDays);

// ---- Fitting ----------------------------------------------------------------

function rmse(sim, target, from = 0, to = target.length) {
  let s = 0;
  for (let t = from; t < to; t++) s += (sim[t] - target[t]) ** 2;
  return Math.sqrt(s / (to - from));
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

// Every fit starts from a fixed base, not from DEFAULTS, so the results do not
// depend on whichever calibrated values DEFAULTS currently hold.
const BASE_YEAR1 = {
  r0: 1.5, reportingRate: 0.25, baseCoupling: 0.05,
  seedStates: ["36", "53", "06"], seedPerMillion: 50, seedPerMillionByState: null, seedStartDay: 0,
  interventionStrength: 0, interventionStartDay: 0, interventionEndDay: Infinity,
  transmissionSchedule: null,
  // as originally designed: permanent immunity, 10% vaccinated over a 90-day ramp
  immunityDays: Infinity, useHistoricalVaccinations: false, vaccinationCoverage: 0.1, vaccinationStartDay: 288,
};
const BASE_FULL = {
  ...BASE_YEAR1,
  useHistoricalVaccinations: true, vaccinationUptake: 1, vaccinationStartDay: 288,
};

/** Fit `spec` parameters (built into model params by `buildPartial`) from several starts. */
function fit(ctx, base, label, spec, buildPartial, starts, opts) {
  const build = (values) => ({ ...base, ...buildPartial(values) });
  const objective = (u) => {
    const values = spec.map((s, i) => toValue(s, u[i]));
    return rmse(runSimulation(build(values), ctx.inputs).national, ctx.real.series);
  };
  let best = null;
  const t0 = Date.now();
  starts.forEach((start, k) => {
    let r = nelderMead(objective, spec.map((s, i) => toU(s, start[i])), opts);
    r = nelderMead(objective, r.x, { ...opts, step: 0.2 }); // restart to escape a collapsed simplex
    if (!best || r.value < best.value) best = r;
    console.log(`  ${label}: start ${k + 1}/${starts.length}, rmse ${r.value.toFixed(2)} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  });
  const params = build(spec.map((s, i) => toValue(s, best.x[i])));
  const sim = runSimulation(params, ctx.inputs).national;
  return { label, params, rmse: best.value, sim, ctx };
}

function summary(series) {
  const peak = series.indexOf(Math.max(...series));
  return {
    peakPer100k: +series[peak].toFixed(1),
    peakDate: dayToDate(peak).toISOString().slice(0, 10),
    totalReportedPct: +((series.reduce((a, b) => a + b, 0) / 1e5) * 100).toFixed(2),
  };
}

function stateErrors({ params, ctx }) {
  const sim = runSimulation(params, ctx.inputs).cases;
  const errs = ctx.inputs.fips.map((f) => [f, rmse(sim[f], ctx.real.byState[f])]).sort((a, b) => a[1] - b[1]);
  const median = errs[Math.floor(errs.length / 2)][1];
  return { medianStateRmse: +median.toFixed(2), worstStates: errs.slice(-3).reverse().map(([f, e]) => `${f}: ${e.toFixed(1)}`) };
}

const describe = (v) => ({ label: v.label, rmse: +v.rmse.toFixed(3), ...summary(v.sim), ...stateErrors(v), params: v.params });

// Seeds in proportion to each state's real reported cases in March 2020.
const EARLY_DAYS = 31;
const earlyPer100k = Object.fromEntries(loaded.fips.map((f) => [f, year1.real.byState[f].slice(0, EARLY_DAYS).reduce((a, b) => a + (b || 0), 0)]));
const seedsFor = (scale) =>
  Object.fromEntries(loaded.fips.filter((f) => earlyPer100k[f] > 0).map((f) => [f, +(scale * earlyPer100k[f]).toFixed(3)]));
const knots = (T) => Array.from({ length: Math.floor((T - 1) / 30) + 1 }, (_, k) => k * 30); // 0, 30, ...
const FIXED = { r0: 2.5, reportingRate: 0.25 };

console.log(`Real data: ${full.real.source}; flows: ${loaded.flowsSource}; vaccination: ${loaded.vaccinationSource}`);

// ---- Year one: A-D ------------------------------------------------------------

let year1Results;
const previous = repoFileExists("model/calibration/results.json") ? readRepoJson("model/calibration/results.json") : null;
let year1Fits = null;

if (ONLY_E && previous?.yearOne) {
  year1Results = previous.yearOne;
  console.log("Keeping A-D from the previous results.json");
} else {
  const ctx = year1;
  console.log("Year one, real national curve:", summary(ctx.real.series));

  const specA = [["r0", 1, 4], ["reportingRate", 0.05, 1, "log"], ["seedPerMillion", 0.5, 2000, "log"]];
  const buildA = ([r0, reportingRate, seedPerMillion]) => ({ r0, reportingRate, seedPerMillion });
  const A = fit(ctx, BASE_YEAR1, "A constant", specA, buildA, [[1.3, 0.25, 50], [1.6, 0.1, 5], [2.5, 0.5, 1], [1.2, 0.8, 300]], { maxEvals: 1500 });

  const specB = [...specA, ["interventionStrength", 0, 0.95], ["interventionStartDay", 0, 90], ["interventionEndDay", 30, 365]];
  const buildB = ([r0, reportingRate, seedPerMillion, interventionStrength, interventionStartDay, interventionEndDay]) => ({
    r0, reportingRate, seedPerMillion, interventionStrength,
    interventionStartDay: Math.round(interventionStartDay),
    interventionEndDay: Math.round(Math.max(interventionStartDay + 1, interventionEndDay)),
  });
  const B = fit(ctx, BASE_YEAR1, "B intervention", specB, buildB,
    [[2.5, 0.25, 50, 0.6, 15, 120], [2, 0.15, 20, 0.5, 20, 250], [3, 0.4, 100, 0.7, 10, 90], [1.8, 0.25, 10, 0.4, 30, 200]],
    { maxEvals: 2500 });

  const K1 = knots(ctx.T);
  const specC = [["seedPerMillion", 0.5, 300, "log"], ["baseCoupling", 0.01, 0.5, "log"], ...K1.map((d) => [`contact@${d}`, 0.1, 1.5])];
  const buildC = ([seedPerMillion, baseCoupling, ...mult]) => ({
    ...FIXED, seedPerMillion, baseCoupling,
    transmissionSchedule: K1.map((d, k) => [d, +mult[k].toFixed(4)]),
  });
  const C = fit(ctx, BASE_YEAR1, "C schedule", specC, buildC,
    [[50, 0.05, ...K1.map(() => 0.5)], [10, 0.15, 1, 0.4, 0.4, 0.5, 0.5, 0.45, 0.45, 0.5, 0.55, 0.5, 0.45, 0.4, 0.4], [100, 0.3, ...K1.map(() => 0.45)]],
    { maxEvals: 6000 });

  const specD = [["seedScale", 0.1, 2000, "log"], ["baseCoupling", 0.01, 0.5, "log"], ...K1.map((d) => [`contact@${d}`, 0.1, 1.5])];
  const buildD = ([seedScale, baseCoupling, ...mult]) => ({
    ...FIXED, seedPerMillionByState: seedsFor(seedScale), baseCoupling,
    transmissionSchedule: K1.map((d, k) => [d, +mult[k].toFixed(4)]),
  });
  const D = fit(ctx, BASE_YEAR1, "D schedule + data seeds", specD, buildD,
    [[20, 0.05, ...K1.map(() => 0.5)], [100, 0.15, 1, 0.4, 0.4, 0.5, 0.5, 0.45, 0.45, 0.5, 0.55, 0.5, 0.45, 0.4, 0.4], [5, 0.02, ...C.params.transmissionSchedule.map(([, m]) => m)]],
    { maxEvals: 6000 });

  year1Fits = [A, B, C, D];
  year1Results = {
    timeline: `${dayToDate(0).toISOString().slice(0, 10)} .. ${dayToDate(ctx.T - 1).toISOString().slice(0, 10)} (${ctx.T} days)`,
    real: summary(ctx.real.series),
    variants: year1Fits.map(describe),
  };
}

// ---- Both years: E ------------------------------------------------------------

const ctxE = full;
console.log(`Both years (${ctxE.T} days), real national curve:`, summary(ctxE.real.series));
const KE = knots(ctxE.T);
const specE = [
  ["seedScale", 0.1, 2000, "log"],
  ["baseCoupling", 0.01, 0.5, "log"],
  ["immunityDays", 90, 2000, "log"],
  ...KE.map((d) => [`contact@${d}`, 0.1, 2]),
];
const buildE = ([seedScale, baseCoupling, immunityDays, ...mult]) => ({
  ...FIXED,
  seedPerMillionByState: seedsFor(seedScale),
  baseCoupling,
  immunityDays: Math.round(immunityDays),
  transmissionSchedule: KE.map((d, k) => [d, +mult[k].toFixed(4)]),
});
// Start year one from the year-one fit (D), and year two flat.
const dParams = (year1Fits ? year1Fits[3].params : year1Results.variants[3].params);
const dScale = dParams.seedPerMillionByState["36"] / earlyPer100k["36"];
const dKnots = dParams.transmissionSchedule.map(([, m]) => m);
const startE = (immunity, later) => [dScale, dParams.baseCoupling, immunity, ...KE.map((d, k) => (k < dKnots.length ? dKnots[k] : later))];
const E = fit(ctxE, BASE_FULL, "E both years", specE, buildE, [startE(365, 0.6), startE(200, 0.8)], { maxEvals: 9000 });
const eResult = {
  ...describe(E),
  rmseYearOne: +rmse(E.sim, ctxE.real.series, 0, NUM_DAYS).toFixed(3),
  rmseYearTwo: ctxE.T > NUM_DAYS ? +rmse(E.sim, ctxE.real.series, NUM_DAYS, ctxE.T).toFixed(3) : null,
};

// ---- Output -----------------------------------------------------------------

const results = {
  createdBy: "model/calibrate.mjs",
  realData: full.real.source,
  flows: loaded.flowsSource,
  vaccination: loaded.vaccinationSource,
  objective: "RMSE between simulated and real national reported cases per 100k per day (7-day average)",
  yearOne: year1Results,
  bothYears: {
    timeline: `${dayToDate(0).toISOString().slice(0, 10)} .. ${dayToDate(ctxE.T - 1).toISOString().slice(0, 10)} (${ctxE.T} days)`,
    real: summary(ctxE.real.series),
    variants: [eResult],
  },
};
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(new URL("results.json", OUT_DIR), JSON.stringify(results, null, 2) + "\n");
if (year1Fits) fs.writeFileSync(new URL("fit.svg", OUT_DIR), svgChart("Year one: national reported cases per 100k per day", year1.real.series, year1Fits));
fs.writeFileSync(new URL("fit-two-years.svg", OUT_DIR), svgChart("Both years: national reported cases per 100k per day", ctxE.real.series, [E]));
const { params, ...shown } = eResult;
console.log("\nE:", JSON.stringify(shown, null, 1));
console.log("wrote model/calibration/results.json and the charts");

/** A plain SVG line chart: real curve plus each fitted version. */
function svgChart(title, realSeries, fits) {
  const T = realSeries.length;
  const W = 960, H = 420, m = { t: 40, r: 250, b: 40, l: 55 };
  const ymax = Math.ceil(Math.max(...realSeries, ...fits.flatMap((f) => f.sim)) / 10) * 10;
  const X = (t) => m.l + (t / (T - 1)) * (W - m.l - m.r);
  const Y = (v) => H - m.b - (v / ymax) * (H - m.t - m.b);
  const path = (s) => s.map((v, t) => `${t ? "L" : "M"}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  const colors = ["#e69f00", "#0072b2", "#009e73", "#cc79a7"];
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="system-ui, sans-serif" font-size="12">`,
    `<rect width="${W}" height="${H}" fill="white"/>`,
    `<text x="${m.l}" y="22" font-size="14" font-weight="600">${title}</text>`];
  for (let k = 0; k <= 5; k++) {
    const v = (ymax / 5) * k;
    out.push(`<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eee"/>`,
      `<text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" fill="#555">${+v.toFixed(0)}</text>`);
  }
  const every = T > 400 ? 3 : 2;
  for (let t = 0; t < T; t++) {
    const d = dayToDate(t);
    if (d.getUTCDate() === 1 && d.getUTCMonth() % every === 0) {
      out.push(`<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle" fill="#555">${d.toLocaleString("en-US", { month: "short", timeZone: "UTC" })} ${d.getUTCFullYear()}</text>`);
    }
  }
  out.push(`<line x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#999"/>`);
  out.push(`<path d="${path(realSeries)}" fill="none" stroke="#222" stroke-width="2.5"/>`);
  fits.forEach((f, i) => out.push(`<path d="${path(f.sim)}" fill="none" stroke="${colors[fits.length === 1 ? 3 : i]}" stroke-width="2"/>`));
  const legend = [["Real (7-day avg)", "#222"], ...fits.map((f, i) => [`${f.label} (RMSE ${f.rmse.toFixed(1)})`, colors[fits.length === 1 ? 3 : i]])];
  legend.forEach(([label, c], i) => {
    const y = m.t + 10 + i * 20;
    out.push(`<line x1="${W - m.r + 15}" x2="${W - m.r + 35}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2.5"/>`,
      `<text x="${W - m.r + 40}" y="${y + 4}">${label}</text>`);
  });
  out.push("</svg>");
  return out.join("\n") + "\n";
}
