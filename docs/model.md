# Model documentation: geographic SEIR

Owner: Person B (model). Code: `model.js`; tests: `model.test.mjs` (run `node model.test.mjs`); behavior demo: `model-demo.html`.

**The model is a "what-if" explorer, not a forecast.** It shows how disease and policy parameters change the shape of an epidemic. It is not fitted closely enough to predict real case counts, and the site must label it that way.

## 1. Structure

The model has one SEIR compartment model for each of 51 states (50 plus DC), coupled through travel between states.

| Compartment | Meaning |
|---|---|
| S | Susceptible |
| E | Exposed: infected, not yet infectious |
| I | Infectious |
| R | Recovered, or immune through vaccination |

For each state, S + E + I + R = N (population) at all times. The tests check this.

## 2. Equations

Rates derived from the sliders:

```
sigma = 1 / incubationDays          (E -> I)
gamma = 1 / infectiousDays          (I -> R)
beta  = R0 * gamma                  (transmission rate)
```

R0 is the slider and beta is derived from it. Changing the infectious period therefore stretches or shortens the epidemic without silently changing R0.

Force of infection on state i:

```
lambda_i = beta_t * [ (1 - c) * I_i/N_i  +  c * sum_j flows[i][j] * I_j/N_j ]
c        = baseCoupling * (1 - travelRestriction)
beta_t   = beta * (1 - interventionStrength)   while an intervention is active, else beta
```

`flows[i][j]` is the fraction of state i's out-of-state contacts that are with residents of state j. Rows sum to 1 and the diagonal is 0. `c` is the share of all contacts that cross state lines.

Integration uses forward Euler with `stepsPerDay = 4` (dt = 0.25 day):

```
newExposed    = min(lambda_i * S_i * dt, S_i)
newInfectious = sigma * E_i * dt             (counted as new symptomatic cases)
newRecovered  = gamma * I_i * dt
vaccinated    = min(rampRate_i * dt, target_i - doneSoFar_i, S_i - newExposed)

S -= newExposed + vaccinated
E += newExposed - newInfectious
I += newInfectious - newRecovered
R += newRecovered + vaccinated
```

The cross-state sum (the only O(n²) part) is computed once per day, from the prevalence at the start of the day. The local term is updated every substep. Cross-state contact is only a small share of the total (5% by default) and changes slowly from day to day, so this changes the results very little and makes a run about 4 times faster.

**Output.** For each state and day, the model reports `newInfectious * reportingRate / N * 100000`, which is reported new cases per 100k. The output has the same shape as `data/cases_daily.json`, so the map and charts draw simulated and real data with the same code. `national` is the same quantity for all states combined, weighted by population.

## 3. Parameters

### User-facing sliders (`SLIDERS` in `model.js`)

| Key | Range | Default | Notes |
|---|---|---|---|
| `r0` | 1.0 to 4.0 | 1.5 | Placeholder until calibration |
| `incubationDays` | 2 to 10 | 5 | |
| `infectiousDays` | 3 to 14 | 7 | |
| `vaccinationCoverage` | 0 to 0.9 | 0.10 | Fraction of the population vaccinated |
| `vaccinationStartDay` | 0 to 365 | 288 | Day 288 = 2020-12-14, start of the real US rollout |
| `travelRestriction` | 0 to 1 | 0 | 1 = no contact between states |

`clampParams()` clamps slider values to these ranges. `runSimulation()` uses values as given, so tests and calibration can go outside the slider ranges. It throws a clear error on values that make no sense, such as negative durations or fractions outside [0, 1].

### Optional parameters (defaults turn them off)

| Key | Default | Meaning |
|---|---|---|
| `seedStates` | `["36","53","06"]` | NY, WA, CA: the real early hotspots |
| `seedPerMillion` | 50 | Infectious people seeded per million residents |
| `seedStartDay` | 0 | Day the seeds are introduced |
| `interventionStrength` | 0 | Fraction cut from beta while active |
| `interventionStartDay` / `interventionEndDay` | 0 / 366 | Active window (end day not included) |

### Fixed assumptions (A may calibrate these)

| Key | Value | Why |
|---|---|---|
| `baseCoupling` (c0) | 0.05 | Share of contacts across state lines; placeholder |
| `reportingRate` | 0.25 | In 2020 most infections were never reported as cases |
| `vaccineEfficacy` | 0.9 | Roughly the efficacy of the 2020-21 mRNA vaccines against symptomatic disease |
| `vaccRampDays` | 90 | Coverage is reached linearly over 90 days |
| `stepsPerDay` | 4 | Euler substeps |

## 4. Design decisions

- **Derive beta from R0.** Users think in R0, and deriving beta keeps the sliders independent.
- **Couple states through a flow matrix.** This is the simplest way to make geography matter. The map can show the epidemic spreading out from the seeded states, and the travel-restriction slider has a visible effect.
- **Vaccination as a linear S-to-R ramp.** Starting on `vaccinationStartDay`, `coverage × efficacy × N` people move from S to R at a constant rate over 90 days, then vaccination stops. If the start is late, the ramp is still running when the timeline ends on 2021-03-01, so full coverage is never reached. This is intended. (Fixed during development: the first version kept vaccinating after the ramp ended.)
- **Same output shape as the real data**, so the visuals need only one drawing path.
- **Performance.** A full year for 51 states takes about 5 to 12 ms in Node, fast enough to rerun live on every slider move (debounced by 30 ms). A precomputed-scenario cache was not needed.

## 5. Data contracts

Time axis: day 0 = 2020-03-01, 366 daily points through 2021-03-01. `dayToDate(day)` converts a day index to a date.

| File | Format |
|---|---|
| `data/population.json` | `{ "06": 39512223, ... }`, keyed by 2-digit state FIPS |
| `data/flows.json` | `{ "fips": ["01", ...], "matrix": [[...], ...] }`, with rows and columns in `fips` order |
| `data/cases_daily.json` | `{ "06": [366 numbers], ... }`: reported cases per 100k, 7-day average |
| Model output | `{ "06": [366 numbers], ... }`, same as above |

In `flows.json`, the `fips` list is stored with the matrix so its row and column order can't silently mismatch. `loadInputs()` and `runSimulation()` check that every FIPS code has a population, that the matrix is n × n with a zero diagonal, and that each row sums to 1. If any check fails, they throw an error that names the offending row.

Until A's files exist, `makeFakeInputs()` supplies approximate 2019 Census populations and gravity-style flows, in which contact with another state is proportional to that state's population.

## 6. Using the model from the site (for C)

```js
import { runSimulation, loadInputs, makeFakeInputs, clampParams, SLIDERS, dayToDate } from "./model.js";

const inputs = await loadInputs();            // or makeFakeInputs() before A's data exists
let timer;
function onSliderChange() {
  clearTimeout(timer);
  timer = setTimeout(() => {                  // debounce ~30 ms
    const params = clampParams(Object.fromEntries(
      SLIDERS.map((s) => [s.key, +document.getElementById(s.key).value])));
    const sim = runSimulation(params, inputs); // sim.cases = { fips: [366 values] }, sim.national = [366]
    updateMap(sim.cases);
    updateChart(sim.cases);
  }, 30);
}
SLIDERS.forEach((s) => document.getElementById(s.key).addEventListener("input", onSliderChange));
```

`SLIDERS` holds each slider's key, label, min, max, step and default, so the controls can be generated from it, as in `model-demo.html`. ES modules don't load from `file://`, so serve the folder locally, for example with `python -m http.server` or `npx serve`. GitHub Pages works as is.

## 7. Limitations (for the process book)

- **No behavior change.** R0 is constant unless an intervention is turned on. With fake inputs and the default seeds, a plain run looks like this:

  | R0 | National peak (reported per 100k/day) | Peak date | Infected by Mar 2021 |
  |---|---|---|---|
  | 1.5 | 128 | 2020-11-29 | ~55% |
  | 2.5 | 477 | 2020-06-30 | ~89% |
  | 3.5 | 750 | 2020-05-24 | ~97% |

  The real US peak was about 75 reported cases per 100k per day in January 2021, and about 9% of the population had been reported as cases by March 2021. A single-wave SEIR model cannot reproduce the real multi-wave year. Calibration therefore needs either a lower effective R0 or the intervention parameters.
- **No variants**, and immunity never wanes during the one-year window.
- **No changes in testing or reporting.** `reportingRate` is constant, but real reporting improved greatly after spring 2020.
- **Each state is well mixed.** There are no differences between cities and rural areas, or between age groups, inside a state.
- **Vaccination only reaches susceptible people.** In reality, recovered people were vaccinated too. Moving vaccinated people only out of S slightly overstates vaccination's effect, and if S runs out, coverage falls short of the target.
- **Vaccination affects only the last ~3 months** of the timeline at the default start day.
- **Deterministic.** There is no chance element, so small seeds never fizzle out the way real early outbreaks sometimes did.
