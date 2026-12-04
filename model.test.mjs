// Tests for model.js. Run with: node model.test.mjs
import assert from "node:assert";
import {
  runSimulation, makeFakeInputs, clampParams, validateInputs, dayToDate,
  NUM_DAYS, SLIDERS, DEFAULTS,
} from "./model.js";

const inputs = makeFakeInputs();
const sum = (a) => a.reduce((x, y) => x + y, 0);
const single = { fips: ["36"], population: { "36": 1e7 }, flows: [[0]] };
let passed = 0;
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
  const c = clampParams({ r0: 9, incubationDays: 0, vaccinationCoverage: -1, travelRestriction: "0.5", seedPerMillion: 1e6 });
  assert.strictEqual(c.r0, 4);
  assert.strictEqual(c.incubationDays, 2);
  assert.strictEqual(c.vaccinationCoverage, 0);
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
