// Tests for model.js. Run with: node model.test.mjs
import assert from "node:assert";
import { readRepoJson, readRepoJsonAsync, readRepoText, readRepoTextAsync } from "./node-io.mjs";
import {
  runSimulation as runCalibrated, makeFakeInputs, clampParams, validateInputs, dayToDate,
  NUM_DAYS, SLIDERS, DEFAULTS, getSliders,
  centroidsFromTopology, makeGravityFlows, distanceKm, loadInputs, DATA_PATHS,
  UNCALIBRATED, CALIBRATION, contactMultipliers, parseCasesCsv, prepareVaccination,
} from "./model.js";

// Most tests check the SEIR mechanics, so they run the uncalibrated model
// (constant contact, seeds in NY/WA/CA). The calibrated defaults have their own tests.
const runSimulation = (params, inp) => runCalibrated({ ...UNCALIBRATED, ...params }, inp);

const inputs = makeFakeInputs();
const sum = (a) => a.reduce((x, y) => x + y, 0);
const single = { fips: ["36"], population: { "36": 1e7 }, flows: [[0]] };
let passed = 0;
async function atest(name, fn) {
  await fn();
  passed++;
  console.log("ok", name);
}
function test(name, fn) {
  fn();
  passed++;
  console.log("ok", name);
}

test("fake inputs: 51 states, valid flows", () => {
  assert.strictEqual(inputs.fips.length, 51);
  validateInputs(inputs);
});

test("output shape matches cases_daily.json", () => {
  const res = runSimulation({}, inputs);
  assert.deepStrictEqual(Object.keys(res.cases).sort(), [...inputs.fips].sort());
  for (const f of inputs.fips) {
    assert.strictEqual(res.cases[f].length, NUM_DAYS);
    assert(res.cases[f].every((v) => Number.isFinite(v) && v >= 0), "finite, non-negative " + f);
  }
  assert.strictEqual(res.national.length, NUM_DAYS);
});

test("day axis: day 0 = 2020-03-01, last day = 2021-03-01", () => {
  assert.strictEqual(dayToDate(0).toISOString().slice(0, 10), "2020-03-01");
  assert.strictEqual(dayToDate(NUM_DAYS - 1).toISOString().slice(0, 10), "2021-03-01");
});

test("conservation: S+E+I+R == N in every state", () => {
  const params = { r0: 3, vaccinationCoverage: 0.6, vaccinationStartDay: 50, interventionStrength: 0.3, interventionStartDay: 30 };
  const res = runSimulation(params, inputs);
  res.fips.forEach((f, i) => {
    const tot = res.final.S[i] + res.final.E[i] + res.final.I[i] + res.final.R[i];
    assert(Math.abs(tot - inputs.population[f]) / inputs.population[f] < 1e-9, "conservation " + f);
    assert(res.final.S[i] >= 0 && res.final.E[i] >= 0 && res.final.I[i] >= 0, "non-negative " + f);
  });
});

test("classic final size: R0 = 2.5 gives attack rate ~0.893", () => {
  const res = runSimulation(
    { r0: 2.5, numDays: 1500, reportingRate: 1, vaccinationCoverage: 0, seedStates: ["36"], seedPerMillion: 1, baseCoupling: 0 },
    single
  );
  const attack = sum(res.cases["36"]) / 1e5;
  assert(Math.abs(attack - 0.893) < 0.015, "final size " + attack);
  console.log("   attack rate", attack.toFixed(3));
});

test("R0 < 1: infections shrink and never take off", () => {
  const seedPerMillion = 50;
  const res = runSimulation({ r0: 0.8, vaccinationCoverage: 0, seedPerMillion }, inputs);
  const i = inputs.fips.indexOf("36");
  const seed = (seedPerMillion * inputs.population["36"]) / 1e6;
  assert(res.final.E[i] + res.final.I[i] < 0.01 * seed, "NY infections should die out");
  const cumInfected = (sum(res.cases["36"]) / 1e5 / DEFAULTS.reportingRate) * inputs.population["36"];
  // Total outbreak from a seed is about seed / (1 - R0) = 5x the seed when R0 = 0.8.
  assert(cumInfected < 6 * seed, "outbreak size " + cumInfected + " vs seed " + seed);
});

test("travel coupling spreads to unseeded states; full restriction does not", () => {
  const free = runSimulation({ r0: 2, travelRestriction: 0, numDays: 120 }, inputs);
  const shut = runSimulation({ r0: 2, travelRestriction: 1, numDays: 120 }, inputs);
  assert(free.cases["56"][60] > shut.cases["56"][60], "travel should seed WY earlier");
  assert(Math.max(...shut.cases["56"]) === 0, "no travel: unseeded state stays at zero");
});

test("vaccination reduces total cases", () => {
  const a = sum(runSimulation({ vaccinationCoverage: 0 }, inputs).cases["06"]);
  const b = sum(runSimulation({ vaccinationCoverage: 0.8, vaccinationStartDay: 100 }, inputs).cases["06"]);
  assert(b < a, "vaccination should reduce cases");
});

test("vaccination reaches coverage x efficacy and then stops", () => {
  const base = { seedPerMillion: 0, vaccinationCoverage: 0.5, vaccinationStartDay: 10 };
  const atEndOfRamp = runSimulation({ ...base, numDays: 10 + 90 }, single);
  const atEndOfYear = runSimulation({ ...base, numDays: 366 }, single);
  const target = 0.5 * 0.9 * 1e7;
  assert(Math.abs(atEndOfRamp.final.R[0] - target) < 1e-3, "reaches target: " + atEndOfRamp.final.R[0]);
  assert(Math.abs(atEndOfYear.final.R[0] - target) < 1e-3, "stops at target: " + atEndOfYear.final.R[0]);
});

test("late vaccination start only partly reaches coverage by Mar 2021", () => {
  const res = runSimulation({ seedPerMillion: 0, vaccinationCoverage: 0.5, vaccinationStartDay: 300 }, single);
  const expected = 0.5 * 0.9 * 1e7 * (66 / 90); // days 300..365 of a 90-day ramp
  assert(Math.abs(res.final.R[0] - expected) < 1e-3, "partial ramp: " + res.final.R[0]);
});

test("intervention lowers transmission while active", () => {
  const off = sum(runSimulation({ r0: 2.5 }, inputs).national);
  const on = sum(runSimulation({ r0: 2.5, interventionStrength: 0.5, interventionStartDay: 20 }, inputs).national);
  assert(on < off, "intervention should reduce cases");
});

test("seedStartDay delays the outbreak", () => {
  const res = runSimulation({ seedStartDay: 30 }, inputs);
  assert(res.cases["36"].slice(0, 30).every((v) => v === 0), "no cases before seeding");
  assert(res.cases["36"][40] > 0, "cases after seeding");
});

test("clampParams clamps slider keys only", () => {
  const c = clampParams({ r0: 9, incubationDays: 0, vaccinationCoverage: -1, immunityDays: 1e9, travelRestriction: "0.5", seedPerMillion: 1e6 });
  assert.strictEqual(c.r0, 4);
  assert.strictEqual(c.incubationDays, 2);
  assert.strictEqual(c.vaccinationCoverage, 0);
  assert.strictEqual(c.immunityDays, 1095);
  assert.strictEqual(c.travelRestriction, 0.5);
  assert.strictEqual(c.seedPerMillion, 1e6, "non-slider keys pass through");
  assert.strictEqual(clampParams({ r0: NaN }).r0, SLIDERS.find((s) => s.key === "r0").default);
  for (const s of SLIDERS) assert.strictEqual(s.default, DEFAULTS[s.key], "slider default matches DEFAULTS: " + s.key);
});

test("bad inputs throw clear errors", () => {
  const bad = (mutate, msg) => {
    const x = structuredClone(inputs);
    mutate(x);
    assert.throws(() => runSimulation({}, x), msg);
  };
  bad((x) => (x.flows[3][5] += 0.1), /sums to/);
  bad((x) => (x.flows[2][2] = 0.5), /diagonal|sums to/);
  bad((x) => x.flows.pop(), /rows but fips has/);
  bad((x) => (x.fips[0] = "72"), /population missing/);
  bad((x) => x.flows[0].pop(), /must have 51 entries/);
  bad((x) => (x.fips[1] = x.fips[0]), /duplicates/);
  assert.throws(() => runSimulation({ infectiousDays: 0 }, inputs), /infectiousDays/);
  assert.throws(() => runSimulation({ travelRestriction: 2 }, inputs), /travelRestriction/);
});

// ---- Timeline length -------------------------------------------------------

test("timeline length follows inputs.numDays; params.numDays wins", () => {
  const long = { ...inputs, numDays: 731 };
  const res = runSimulation({}, long);
  assert.strictEqual(res.numDays, 731);
  assert.strictEqual(res.cases["06"].length, 731);
  assert.strictEqual(res.national.length, 731);
  assert.strictEqual(runSimulation({ numDays: 100 }, long).cases["06"].length, 100);
  assert.strictEqual(dayToDate(730).toISOString().slice(0, 10), "2022-03-01");
});

test("intervention lasts the whole timeline by default", () => {
  const long = { ...inputs, numDays: 731 };
  const on = runSimulation({ r0: 2, interventionStrength: 1, seedPerMillion: 50 }, long);
  // beta = 0 for all 731 days: cases only come from the initial seeds, then die out.
  assert(on.national[700] < 1e-6, "no transmission late in a long timeline");
});

test("getSliders / clampParams adapt the day slider to the timeline", () => {
  assert.strictEqual(getSliders().find((s) => s.key === "vaccinationStartDay").max, 365);
  assert.strictEqual(getSliders(731).find((s) => s.key === "vaccinationStartDay").max, 730);
  assert.strictEqual(clampParams({ vaccinationStartDay: 700 }).vaccinationStartDay, 365);
  assert.strictEqual(clampParams({ vaccinationStartDay: 700 }, 731).vaccinationStartDay, 700);
});

// ---- Geography -------------------------------------------------------------

test("centroidsFromTopology: plain, quantized, reversed arcs, holes", () => {
  const square = [[-10, 0], [-8, 0], [-8, 2], [-10, 2], [-10, 0]];
  const plain = { type: "Topology", arcs: [square], objects: { states: { type: "GeometryCollection", geometries: [{ type: "Polygon", id: "01", arcs: [[0]] }] } } };
  assert.deepStrictEqual(centroidsFromTopology(plain)["01"].map((v) => +v.toFixed(9)), [-9, 1]);

  const quantized = {
    type: "Topology",
    transform: { scale: [1, 1], translate: [-10, 0] },
    arcs: [[[0, 0], [2, 0], [0, 2], [-2, 0], [0, -2]]],
    objects: { states: { type: "GeometryCollection", geometries: [
      { type: "Polygon", id: "01", arcs: [[0]] },
      { type: "MultiPolygon", id: "02", arcs: [[[~0]]] }, // same ring, reversed
    ] } },
  };
  const q = centroidsFromTopology(quantized);
  assert.deepStrictEqual(q["01"].map((v) => +v.toFixed(9)), [-9, 1]);
  assert.deepStrictEqual(q["02"].map((v) => +v.toFixed(9)), [-9, 1]);

  // Square with a hole (opposite orientation): centroid moves away from the hole.
  const hole = [[-9.75, 0.25], [-9.75, 0.75], [-9.25, 0.75], [-9.25, 0.25], [-9.75, 0.25]];
  const holed = { type: "Topology", arcs: [square, hole], objects: { states: { type: "GeometryCollection", geometries: [{ type: "Polygon", id: "01", arcs: [[0], [1]] }] } } };
  const [hx, hy] = centroidsFromTopology(holed)["01"];
  assert(Math.abs(hx - (4 * -9 - 0.25 * -9.5) / 3.75) < 1e-9 && Math.abs(hy - (4 * 1 - 0.25 * 0.5) / 3.75) < 1e-9, "hole");
});

test("centroids from the real map file are plausible", () => {
  const topo = readRepoJson(DATA_PATHS.topology);
  const c = centroidsFromTopology(topo);
  for (const f of inputs.fips) assert(c[f], "centroid for " + f);
  assert(distanceKm(c["20"], [-98.4, 38.5]) < 50, "Kansas centroid near the middle of Kansas");
  assert(c["02"][0] < -140 && c["02"][1] > 55, "Alaska centroid in Alaska, not pulled across 180");
  assert(c["15"][0] < -150 && c["15"][1] < 25, "Hawaii centroid in Hawaii");
});

test("distanceKm: about 3,940 km from New York City to Los Angeles", () => {
  const d = distanceKm([-74.006, 40.713], [-118.244, 34.052]);
  assert(Math.abs(d - 3936) < 20, "distance " + d);
});

test("makeGravityFlows: rows sum to 1, diagonal 0, nearer states get more", () => {
  const fips = ["01", "02", "03"];
  const pop = { "01": 1e6, "02": 1e6, "03": 1e6 };
  const cen = { "01": [-100, 40], "02": [-98, 40], "03": [-88, 40] }; // 02 is near 01, 03 is far
  const F = makeGravityFlows(fips, pop, cen);
  validateInputs({ fips, population: pop, flows: F });
  assert(F[0][1] > 10 * F[0][2], "nearer state dominates");
  // Bigger destination populations get more weight at equal distance.
  const F2 = makeGravityFlows(fips, { ...pop, "03": 1e8 }, { ...cen, "03": [-102, 40] });
  assert(F2[0][2] > F2[0][1], "bigger state gets more");
  assert.throws(() => makeGravityFlows(["01", "99"], pop, cen), /no centroid/);
});

// ---- Loading ---------------------------------------------------------------

const fileFetch = readRepoJsonAsync; // throws if missing
const memFetch = (files) => async (path) => {
  if (!(path in files)) throw new Error("missing " + path);
  return structuredClone(files[path]);
};

await atest("loadInputs with the real repo data", async () => {
  const real = await loadInputs({ fetchJson: fileFetch, fetchText: readRepoTextAsync });
  assert(real.realCases, "real cases load (cases_daily.json or the processed CSV)");
  assert.strictEqual(real.realCases["36"].length, real.numDays);
  assert(real.realCases["36"][45] > 10, "NY had a large spring wave in the real data");
  assert.strictEqual(real.fips.length, 51);
  assert.deepStrictEqual([...real.fips].sort(), [...inputs.fips].sort(), "same 51 FIPS codes as the fake inputs");
  const expectDays = real.realCases ? real.realCases[real.fips[0]].length : NUM_DAYS;
  assert.strictEqual(real.numDays, expectDays);
  const res = runSimulation({}, real);
  assert.strictEqual(res.cases["36"].length, expectDays);
  console.log(`   flows: ${real.flowsSource}; ${real.numDays} days`);
});

await atest("loadInputs: population map, gravity flows, cases set the timeline", async () => {
  const topo = readRepoJson(DATA_PATHS.topology);
  const cases = Object.fromEntries(inputs.fips.map((f) => [f, new Array(731).fill(1)]));
  const res = await loadInputs({ fetchJson: memFetch({
    [DATA_PATHS.population]: inputs.population,
    [DATA_PATHS.cases]: cases,
    [DATA_PATHS.topology]: topo,
  }) });
  assert.strictEqual(res.numDays, 731);
  assert.match(res.flowsSource, /gravity/);
  assert.strictEqual(runSimulation({}, res).national.length, 731);
});

await atest("loadInputs: flows.json is used when present", async () => {
  const res = await loadInputs({ fetchJson: memFetch({
    [DATA_PATHS.populationFallback]: inputs.fips.map((f) => ({ fips: f, state: "x", population: inputs.population[f] })),
    [DATA_PATHS.flows]: { fips: inputs.fips, matrix: inputs.flows },
  }) });
  assert.strictEqual(res.flowsSource, DATA_PATHS.flows);
  assert.deepStrictEqual(res.flows, inputs.flows);
  assert.strictEqual(res.numDays, NUM_DAYS);
});

await atest("loadInputs: clear errors for missing or uneven data", async () => {
  await assert.rejects(loadInputs({ fetchJson: memFetch({}) }), /could not load population/);
  const base = { [DATA_PATHS.population]: inputs.population, [DATA_PATHS.flows]: { fips: inputs.fips, matrix: inputs.flows } };
  const partial = Object.fromEntries(inputs.fips.slice(1).map((f) => [f, [1, 2, 3]]));
  await assert.rejects(loadInputs({ fetchJson: memFetch({ ...base, [DATA_PATHS.cases]: partial }) }), /missing some states/);
  const uneven = Object.fromEntries(inputs.fips.map((f, i) => [f, new Array(i === 0 ? 5 : 6).fill(0)]));
  await assert.rejects(loadInputs({ fetchJson: memFetch({ ...base, [DATA_PATHS.cases]: uneven }) }), /different numbers of days/);
});

// ---- Calibration -------------------------------------------------------------

test("contactMultipliers interpolates between knots and holds the ends", () => {
  const m = contactMultipliers([[10, 2], [20, 0.5]], 30);
  assert.strictEqual(m[0], 2);
  assert.strictEqual(m[10], 2);
  assert(Math.abs(m[15] - 1.25) < 1e-12);
  assert.strictEqual(m[20], 0.5);
  assert.strictEqual(m[29], 0.5);
  assert(contactMultipliers(null, 5).every((v) => v === 1));
  assert.throws(() => runCalibrated({ transmissionSchedule: [[5, 1], [5, 2]] }, inputs), /transmissionSchedule/);
  assert.throws(() => runCalibrated({ transmissionSchedule: [[0, -1]] }, inputs), /transmissionSchedule/);
});

test("transmissionSchedule scales transmission", () => {
  const half = runSimulation({ r0: 3, transmissionSchedule: [[0, 0.5]] }, inputs);
  const same = runSimulation({ r0: 1.5 }, inputs);
  assert.deepStrictEqual(half.national, same.national, "r0 3 at half contact == r0 1.5");
});

test("seedPerMillionByState seeds only the listed states", () => {
  const res = runSimulation({ seedPerMillionByState: { "48": 100 }, travelRestriction: 1, numDays: 60 }, inputs);
  assert(res.cases["48"][30] > 0, "TX seeded");
  assert.strictEqual(Math.max(...res.cases["36"]), 0, "NY not seeded");
  assert.throws(() => runCalibrated({ seedPerMillionByState: { "48": -1 } }, inputs), /seedPerMillionByState/);
});

test("calibrated values cover all 51 states", () => {
  assert.deepStrictEqual(Object.keys(CALIBRATION.seedPerMillionByState).sort(), [...inputs.fips].sort());
  assert.strictEqual(DEFAULTS.transmissionSchedule, CALIBRATION.transmissionSchedule);
  assert.strictEqual(SLIDERS.find((s) => s.key === "r0").default, CALIBRATION.r0);
});

await atest("calibrated defaults track the real national curve, both years", async () => {
  const real = await loadInputs({ fetchJson: readRepoJsonAsync });
  const T = real.numDays;
  const sim = runCalibrated({}, real).national;
  const totalPop = real.fips.reduce((a, f) => a + real.population[f], 0);
  const target = Array.from({ length: T }, (_, t) => real.fips.reduce((a, f) => a + real.realCases[f][t] * real.population[f], 0) / totalPop);
  const rmse = (from, to) => Math.sqrt(sim.slice(from, to).reduce((a, v, k) => a + (v - target[from + k]) ** 2, 0) / (to - from));
  const [all, one, two] = [rmse(0, T), rmse(0, NUM_DAYS), rmse(NUM_DAYS, T)];
  console.log(`   ${T} days; national RMSE vs real: ${all.toFixed(2)} (year one ${one.toFixed(2)}, year two ${two.toFixed(2)})`);
  assert(one < 6, "year one should fit (RMSE " + one + ")");
  if (T > NUM_DAYS) assert(two < 25, "year two should fit (RMSE " + two + ")");
});

// ---- Fading immunity and real vaccination ----------------------------------------

test("fading immunity: R returns to S at rate 1/immunityDays; conservation holds", () => {
  // No infection: start everyone in R via vaccination, then watch it fade.
  const base = { seedPerMillion: 0, vaccinationCoverage: 1, vaccineEfficacy: 1, vaccRampDays: 1, vaccinationStartDay: 0, numDays: 101 };
  const permanent = runSimulation({ ...base, immunityDays: Infinity }, single);
  const fading = runSimulation({ ...base, immunityDays: 100 }, single);
  assert(Math.abs(permanent.final.R[0] - 1e7) < 1e-3, "permanent immunity keeps R");
  const share = fading.final.R[0] / 1e7;
  assert(share > 0.3 && share < 0.45, "about e^-1 left after 100 days: " + share);
  const tot = fading.final.S[0] + fading.final.E[0] + fading.final.I[0] + fading.final.R[0];
  assert(Math.abs(tot - 1e7) < 1e-3, "conservation");
});

test("fading immunity brings later waves", () => {
  const p = { r0: 2.5, numDays: 731 };
  const once = runSimulation({ ...p, immunityDays: Infinity }, inputs).national;
  const again = runSimulation({ ...p, immunityDays: 180 }, inputs).national;
  assert(sum(again.slice(400)) > 10 * sum(once.slice(400)) + 1, "more infections in year two with fading immunity");
});

test("prepareVaccination fills the rollout's first weeks and pads to numDays", () => {
  const series = [...new Array(369).fill(0), 0.08, 0.1];
  const v = prepareVaccination(series, 400);
  assert.strictEqual(v.length, 400);
  assert.strictEqual(v[287], 0);
  assert.strictEqual(v[288], 0);
  assert(Math.abs(v[328] - 0.08 * (40 / 81)) < 1e-12, "straight ramp from day 288 to day 369: " + v[328]);
  assert.strictEqual(v[369], 0.08);
  assert.strictEqual(v[399], 0.1, "padded with the last value");
});

test("real vaccination: follows the data; uptake and start day act on it", () => {
  const cov = new Array(366).fill(0).map((_, t) => (t < 288 ? 0 : Math.min(0.6, (t - 288) * 0.01)));
  const inp = { ...single, vaccination: { "36": cov } };
  const base = { seedPerMillion: 0, immunityDays: Infinity, vaccineEfficacy: 1 };
  const real = runSimulation(base, inp);
  assert(Math.abs(real.final.R[0] / 1e7 - 0.6) < 1e-6, "reaches the real coverage: " + real.final.R[0]);
  const half = runSimulation({ ...base, vaccinationUptake: 0.5 }, inp);
  assert(Math.abs(half.final.R[0] / 1e7 - 0.3) < 1e-6, "half uptake");
  const late = runSimulation({ ...base, vaccinationStartDay: 300 }, inp);
  assert(Math.abs(late.final.R[0] / 1e7 - 0.6) < 1e-6 && late.final.R[0] > 0, "shifted still ends at 60% here");
  const later = runSimulation({ ...base, vaccinationStartDay: 330 }, inp);
  assert(Math.abs(later.final.R[0] / 1e7 - 0.35) < 1e-6, "shifted by 42 days: " + later.final.R[0] / 1e7);
  const off = runSimulation({ ...base, useHistoricalVaccinations: false, vaccinationCoverage: 0 }, inp);
  assert.strictEqual(off.final.R[0], 0, "useHistoricalVaccinations false ignores the data");
});

await atest("loadInputs reads the real vaccination data", async () => {
  const real = await loadInputs({ fetchJson: readRepoJsonAsync });
  assert.strictEqual(real.vaccinationSource, DATA_PATHS.vaccination);
  for (const f of real.fips) assert.strictEqual(real.vaccination[f].length, real.numDays);
  assert(real.vaccination["06"][300] > 0, "the rollout's first weeks are filled in");
});

// ---- Spread between states ------------------------------------------------------

test("trackSpread: off by default; on, it matches the cross-state infections", () => {
  assert.strictEqual(runSimulation({}, inputs).spread, null);
  const n = inputs.fips.length;
  const params = { r0: 2.5, trackSpread: true, numDays: 80 };
  const res = runSimulation(params, inputs);
  assert.strictEqual(res.spread.length, 80 * n * n);
  const day = 40, i = inputs.fips.indexOf("56"); // into WY, unseeded
  let fromOthers = 0;
  for (let j = 0; j < n; j++) {
    const v = res.spread[day * n * n + i * n + j];
    assert(v >= 0, "non-negative");
    if (j === i) assert.strictEqual(v, 0, "no spread from a state to itself");
    fromOthers += v;
  }
  assert(fromOthers > 0, "WY receives infections from other states");
  const ny = inputs.fips.indexOf("36");
  const fromNY = res.spread[day * n * n + i * n + ny];
  const fromVT = res.spread[day * n * n + i * n + inputs.fips.indexOf("50")];
  assert(fromNY > fromVT, "a seeded, large state exports more than an unseeded small one");
  const shut = runSimulation({ ...params, travelRestriction: 1 }, inputs);
  assert(shut.spread.every((v) => v === 0), "no travel, no spread between states");
});

test("parseCasesCsv reads the processed CSV format", () => {
  const csv = "date,state,fips,rollingAverageCasesPer100k\n2020-02-29,X,36,9\n2020-03-01,X,36,1.5\n2020-03-03,X,36,\n2020-03-03,X,06,2\n2021-03-02,X,36,7\n";
  const out = parseCasesCsv(csv, ["36", "06"], 3);
  assert.deepStrictEqual(out["36"], [1.5, null, null]);
  assert.deepStrictEqual(out["06"], [null, null, 2]);
  assert.throws(() => parseCasesCsv("a,b\n1,2", ["36"]), /columns/);
});

// ---- Speed (last) ------------------------------------------------------------

test("speed: fast enough for live sliders", () => {
  for (let k = 0; k < 5; k++) runSimulation({}, inputs); // warm up the JIT
  const times = [];
  for (let k = 0; k < 20; k++) {
    const t0 = performance.now();
    runSimulation({ r0: 1 + k * 0.1 }, inputs);
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  const median = times[10];
  console.log(`   run time: median ${median.toFixed(1)} ms, max ${times[19].toFixed(1)} ms (stepsPerDay=${DEFAULTS.stepsPerDay})`);
  assert(median < 30, "too slow for live sliders");
});

console.log(`all ${passed} tests passed`);
