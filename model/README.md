# Model: geographic SEIRS

Everything for the simulation model lives in this folder:

| File | What it is |
|---|---|
| `model.js` | The model: an ES module, no dependencies, used by the site |
| `model.test.mjs` | Tests: `node model/model.test.mjs` (or `npm test` in this folder) |
| `calibrate.mjs` | Fits the model to the real data: `node model/calibrate.mjs` (about 15 minutes; `--only E` refits only the two-year version) |
| `calibration/results.json`, `fit.svg`, `fit-two-years.svg` | Calibration output: fitted values and comparison charts (year one; both years) |
| `model-demo.html` | Standalone page for checking model behavior (serve the repo root, open `/model/model-demo.html`) |
| `node-io.mjs` | File helpers for the Node scripts (not used in the browser) |

**The model is a "what-if" explorer, not a forecast.** It shows how disease and policy parameters change the shape of an epidemic. It is not fitted closely enough to predict real case counts, and the site must label it that way.

## 1. Structure

The model has one SEIRS compartment model for each of 51 states (50 plus DC), coupled through travel between states. SEIRS is SEIR plus fading immunity: recovered and vaccinated people slowly become susceptible again.

| Compartment | Meaning |
|---|---|
| S | Susceptible |
| E | Exposed: infected, not yet infectious |
| I | Infectious |
| R | Recovered, or immune through vaccination; returns to S after `immunityDays` on average |

For each state, S + E + I + R = N (population) at all times. The tests check this.

## 2. Equations

Rates derived from the sliders:

```
sigma = 1 / incubationDays          (E -> I)
gamma = 1 / infectiousDays          (I -> R)
omega = 1 / immunityDays            (R -> S, fading immunity; 0 if immunity is permanent)
beta  = R0 * gamma                  (transmission rate)
```

R0 is the slider and beta is derived from it. Changing the infectious period therefore stretches or shortens the epidemic without silently changing R0.

Force of infection on state i on day t:

```
lambda_i = beta_t * [ (1 - c) * I_i/N_i  +  c * sum_j flows[i][j] * I_j/N_j ]
c        = baseCoupling * (1 - travelRestriction)
beta_t   = beta * contact(t) * (1 - interventionStrength while an intervention is active)
```

`contact(t)` is the calibrated contact level (section 4), and is 1 in the uncalibrated model. `flows[i][j]` is the fraction of state i's out-of-state contacts that are with residents of state j. Rows sum to 1 and the diagonal is 0. `c` is the share of all contacts that cross state lines.

Integration uses forward Euler with `stepsPerDay = 4` (dt = 0.25 day):

```
newExposed    = min(lambda_i * S_i * dt, S_i)
newInfectious = sigma * E_i * dt             (counted as new symptomatic cases)
newRecovered  = gamma * I_i * dt
waned         = omega * R_i * dt
vaccinated    = min(dosesToday_i * dt, S_i - newExposed)

S += waned - newExposed - vaccinated
E += newExposed - newInfectious
I += newInfectious - newRecovered
R += newRecovered + vaccinated - waned
```

`dosesToday_i` comes from the real vaccination data (section 6): the day's increase in the share of state i that is fully vaccinated, times `vaccineEfficacy × N_i`. Without that data the model falls back to a linear ramp: `coverage × efficacy × N` people over 90 days from `vaccinationStartDay`.

The cross-state sum (the only O(n²) part) is computed once per day, from the prevalence at the start of the day. The local term is updated every substep. Cross-state contact is only a small share of the total (14% after calibration) and changes slowly from day to day, so this changes the results very little and makes a run about 4 times faster.

**Output.** For each state and day, the model reports `newInfectious * reportingRate / N * 100000`, which is reported new cases per 100k. The output has the same shape as `data/cases_daily.json`, so the map and charts draw simulated and real data with the same code. `national` is the same quantity for all states combined, weighted by population.

## 3. Travel flows (gravity model)

If `data/flows.json` exists, the model uses it. Otherwise `loadInputs()` builds the flows from the map file already in the repo (`data/rawData/states-10m.json`):

1. **State centroids.** `centroidsFromTopology()` decodes the TopoJSON and takes each state's area-weighted centroid. Holes are subtracted. Longitudes east of 0° are shifted by -360°, so Alaska's Aleutian Islands, which cross the 180th meridian, don't pull its centroid to the wrong side of the map.
2. **Distances.** `distanceKm()` measures the great-circle (haversine) distance between centroids.
3. **Gravity weights.** `makeGravityFlows()` weights contact from state i to state j as

   ```
   population_j / max(distance_ij, 100 km) ^ 2
   ```

   Each row is then normalized to sum to 1. The 100 km floor stops very close centroids, such as DC and Maryland, from dominating. Both constants are in `GRAVITY_DEFAULTS`.

The result is plausible. New York's largest flows go to PA (25%), NJ (16%), MA (12%) and CT (8%). Washington's go to CA (28%) and OR (26%).

**Limitation:** a centroid is the geographic center, not the population center. Upstate New York pulls NY's centroid about 300 km from New York City. Gravity models are also a rough stand-in for real travel. If mobility data is added later, writing it as `data/flows.json` replaces the gravity flows without any code change.

## 4. Calibration

`calibrate.mjs` fits the model to the real national curve: the population-weighted 7-day average of reported cases per 100k. That curve comes from `data/cases_daily.json` if it exists, otherwise from `data/processed/cases.csv`. The script minimizes the root-mean-square error (RMSE) between the simulated and real curves using Nelder–Mead with several starting points. Bounds are enforced by fitting on a logistic scale.

### Year one (2020-03-01 to 2021-03-01): comparing designs

Versions A–D use permanent immunity and the simple 90-day vaccine ramp, as the model was first designed:

| Version | What is fitted | National RMSE | Median state RMSE |
|---|---|---|---|
| A constant transmission | `r0`, `reportingRate`, `seedPerMillion` | 8.15 | 18.0 |
| B one intervention window | A + intervention strength, start, end | 4.59 | 16.1 |
| C behavior schedule | Monthly contact multiplier, seeds in NY/WA/CA, `baseCoupling` | 2.97 | 18.8 |
| D schedule + data seeds | As C, but every state is seeded from its real March 2020 cases | 2.98 | 13.9 |

RMSE is in reported cases per 100k per day. The real national peak was 78 on 2021-01-08.

![Calibration fit](calibration/fit.svg)

What the comparison shows (useful for the process book):

- **A single wave can't match the real year.** With constant transmission (A), the best fit skips the spring and summer waves entirely and puts one wave in the winter.
- **One lockdown window isn't enough either.** B replaces the spring and summer waves with a straight ramp.
- **A time-varying contact level matches the national curve closely** (C and D). The fitted contact level is a readable story in itself: about 1.5× normal in early March, down to about 0.35 during the April–May lockdowns, up to about 0.7 in late June (the summer wave), then about 0.55 through the fall, and about 0.37 by late February. With R0 = 2.5, that means effective R stayed close to 1 for most of the year.
- **Where the seeds go matters for the states.** C and D fit the nation equally well, but C seeds only NY, WA and CA, giving CA and WA a spring outbreak they didn't have. D seeds each state in proportion to its real March cases and has the best state-level fit. An earlier attempt used only cases up to March 15. That over-seeded Washington, which was testing far more than New York in early March.
- **The worst-fitting states** are ND and SD, which had a regional fall surge that one national contact level can't produce, and HI, which stayed low because of its isolation and travel rules.

### Both years (2020-03-01 to 2022-03-01): version E (used)

Version D, run past March 2021, dies out: about a third of the country is immune after year one, real vaccination covers most of the rest, and with permanent immunity nobody is left for Delta and Omicron (year-two RMSE 66). Version E is D over all 731 days with two changes: real per-state vaccination (`data/vaccinations_daily.json`) and fading immunity, with `immunityDays` fitted alongside 25 monthly contact knots, the seed scale and `baseCoupling`.

| Version | National RMSE | Year one | Year two | Median state RMSE |
|---|---|---|---|---|
| **E both years (used)** | **5.89** | **3.04** | **7.75** | **23.4** |

The real national peak over both years was 241 on 2022-01-16 (Omicron); E peaks at 226 on 2022-01-17.

![Two-year calibration fit](calibration/fit-two-years.svg)

- **Immunity has to fade.** The fit puts the average length of immunity at 248 days (about 8 months), in line with how quickly protection against infection waned in reality. With immunity lasting 2 years instead, year two has almost no cases.
- **Year-two contact is not behavior alone.** The contact level jumps to about 1.5 in August 2021 (Delta) and about 2 in December 2021 (Omicron). Those jumps stand for more transmissible variants as much as for changes in behavior; the model has no variants, so the fit puts them here.
- **The state fit is weaker over two years** (median 23.4, worst RI, ME and AK), because one national contact curve can't follow states whose waves came at different times.
- An earlier run of E fitted immunity of about 3 years, with RMSE 5.93. It was wrong: the vaccination curves were cut off at 366 days, so vaccination stopped in March 2021, and the fit didn't need fading immunity. Loading the data at its full length fixed it.

E's values are copied into `CALIBRATION` in `model.js` and used by `DEFAULTS` (`immunityDays` rounded to 255, the slider step; with the rounded values, RMSE is 6.17 overall, 3.04 in year one and 8.18 in year two). During every fit, `r0` = 2.5 (the original strain's commonly cited R0) and `reportingRate` = 0.25 (CDC estimates put it at roughly 1 in 4 infections) were held fixed, because the national curve can't separate them from the contact level. To recalibrate after the data changes, run `node model/calibrate.mjs --only E` and copy version E's values from `calibration/results.json` (`bothYears`) into `CALIBRATION`.

`UNCALIBRATED` turns the calibration off: constant contact, seeds only in NY/WA/CA, `baseCoupling` 0.05 and permanent immunity (the site's sliders still set `immunityDays`). Use it as `runSimulation({ ...UNCALIBRATED, r0: 1.5 }, inputs)`, or with the checkbox in the demo.

## 5. Parameters

### User-facing sliders (`SLIDERS` and `getSliders(numDays)` in `model.js`)

| Key | Range | Default | Notes |
|---|---|---|---|
| `r0` | 1.0 to 4.0 | 2.5 | The virus's transmissibility, before behavior change |
| `incubationDays` | 2 to 10 | 5 | |
| `infectiousDays` | 3 to 14 | 7 | |
| `vaccinationCoverage` | 0 to 0.9 | 0.10 | Hypothetical rollout: share of the population vaccinated over 90 days |
| `vaccinationStartDay` | 0 to numDays − 1 | 288 | Hypothetical rollout's start. Day 288 = 2020-12-14, when the real one began |
| `immunityDays` | 60 to 1095 | Calibrated | Average time before immunity from infection or vaccination fades |
| `travelRestriction` | 0 to 1 | 0 | 1 = no contact between states |

`clampParams(params, numDays)` clamps slider values to these ranges. `runSimulation()` uses values as given, so tests and calibration can go outside the slider ranges. It throws a clear error on values that make no sense, such as negative durations or fractions outside [0, 1].

How the sliders behave with the calibrated defaults (real populations, gravity flows, 731 days):

| Setting | Year-one peak (reported per 100k/day) | Year-two peak | Total reported (per 100k) |
|---|---|---|---|
| Defaults | 68 (2020-12-31) | 220 (2022-01-17) | 22,690 |
| R0 = 2 | 3 (2020-04-13) | 167 (2022-01-26) | 6,903 |
| R0 = 3 | 129 (2020-07-19) | 290 (2022-01-09) | 33,376 |
| Immunity lasts 2 years | 57 (2020-12-30) | 13 (2021-04-01) | 8,666 |
| Immunity lasts 4 months | 85 (2021-01-01) | 338 (2022-01-15) | 41,371 |
| No vaccines | 70 (2021-01-02) | 349 (2021-08-03) | 30,882 |
| Vaccines start Sep 1 2020 | 38 (2020-12-13) | 301 (2022-01-09) | 24,569 |
| Travel restriction 100% | 58 (2021-01-05) | 180 (2022-01-19) | 21,096 |

R0 is very sensitive because effective R stayed near 1 most of the time. That is itself a finding: small changes in transmissibility or behavior decide whether an epidemic grows or fades. Travel restriction has only a small effect, because every state is seeded from its own real March cases. It mostly matters for the uncalibrated model, where all spread starts in NY, WA and CA.

### Seeding, behavior and interventions

| Key | Default | Meaning |
|---|---|---|
| `seedPerMillionByState` | Calibrated | `{ fips: infectious per million }` on `seedStartDay`; replaces the two below |
| `seedStates` | `["36","53","06"]` | NY, WA, CA; used only when `seedPerMillionByState` is null |
| `seedPerMillion` | 50 | Infectious per million in each of `seedStates` |
| `seedStartDay` | 0 | Day the seeds are introduced |
| `transmissionSchedule` | Calibrated | `[[day, multiplier], ...]` contact level, linear between knots and held flat past the ends; null = 1 |
| `interventionStrength` | 0 | Extra fraction cut from beta while active |
| `interventionStartDay` / `interventionEndDay` | 0 / never | Active window (end day not included) |

### Fixed assumptions

| Key | Value | Why |
|---|---|---|
| `baseCoupling` (c0) | 0.144 | Share of contacts across state lines; fitted |
| `reportingRate` | 0.25 | About 1 in 4 infections were reported (CDC estimate) |
| `vaccineEfficacy` | 0.9 | Roughly the efficacy of the 2020-21 mRNA vaccines against symptomatic disease |
| `vaccRampDays` | 90 | Fallback ramp only: coverage is reached linearly over 90 days |
| `useHistoricalVaccinations` | true | Follow `inputs.vaccination` when loaded; false = a hypothetical 90-day ramp to `vaccinationCoverage` from `vaccinationStartDay`. The site's "Use historical vaccination data" checkbox; while it is on, the site locks the two vaccination sliders |
| `vaccinationUptake` | 1 | Historical mode only, not a site slider: scales the real curves (0 = none, each state capped at 95%). In historical mode `vaccinationStartDay` also shifts the real curves; the site keeps it at 288 |
| `stepsPerDay` | 4 | Euler substeps |
| `distanceExponent`, `minDistanceKm` | 2, 100 km | Gravity flows (section 3) |

## 6. Design decisions

- **Derive beta from R0.** Users think in R0, and deriving beta keeps the sliders independent.
- **Calibrate behavior, and let the sliders ask "what if".** The real year had three waves driven by changes in behavior, which no single R0 can produce. The calibrated contact schedule reproduces what people actually did. The sliders then ask what would have changed, given that behavior, if the virus or the policies had been different.
- **Couple states through a flow matrix.** This is the simplest way to make geography matter, and the travel-restriction slider has a visible effect.
- **Build gravity flows from the map file when no flow data exists.** Distance makes neighboring states matter more than distant ones, with no extra data source.
- **Fading immunity (SEIRS).** With permanent immunity, about a third of the country is immune after year one and most of the rest is vaccinated during year two, so no contact level can produce the Delta and Omicron waves. Letting immunity fade, at one fitted rate, is the smallest change that makes the second year possible. It also stands in for immune escape by new variants, which the model does not represent separately.
- **Real vaccination, per state.** `data/vaccinations_daily.json` gives each state's share fully vaccinated by day. The CDC series starts on 2021-03-05 at about 8%, although vaccination began on 2020-12-14, so `prepareVaccination()` fills the gap with a straight ramp from 0. Each day's increase, times `vaccineEfficacy`, moves people from S to R. Day-to-day dips from data corrections are ignored. On the site, the "Use historical vaccination data" checkbox (on by default) uses this data as it happened and locks the vaccination sliders. Turning it off unlocks them, and they then adjust the real rollout, keeping its timing and its differences between states: "Vaccinated" scales it so the country reaches that share (through `vaccinationUptake`), and "Vaccines start" shifts it in time. The sliders start at the real values (65%, 2020-12-14), so unticking the box alone does not change the results. Without the file, the model uses the simple 90-day ramp to `vaccinationCoverage`.
- **The timeline follows the data.** Day 0 is always 2020-03-01. When `cases_daily.json` is loaded, its length sets the number of days (366 through 2021-03-01, or 731 through 2022-03-01). The default calibration (version E) covers all 731 days. On a longer timeline the contact level stays at its last value.
- **Same output shape as the real data**, so the visuals need only one drawing path.
- **Performance.** A run takes about 5 ms for 366 days and 10 ms for 731 days in Node, fast enough to rerun live on every slider move (debounced by 30 ms). A precomputed-scenario cache was not needed.

## 7. Data contracts

Time axis: day 0 = 2020-03-01. `dayToDate(day)` converts a day index to a date. All paths are relative to the repository root. `model.js` finds the root from its own location, so loading works from any page.

| File | Format | Required? |
|---|---|---|
| `data/population.json` | `{ "06": 39512223, ... }`, keyed by 2-digit state FIPS. A `[{fips, population}]` list also works, and `data/processed/population.json` is used if this file is missing | Yes |
| `data/flows.json` | `{ "fips": ["01", ...], "matrix": [[...], ...] }`, with rows and columns in `fips` order | No (gravity flows otherwise) |
| `data/cases_daily.json` | `{ "06": [numbers], ... }`: reported cases per 100k, 7-day average, one value per day from 2020-03-01; every state the same length | No (366 days otherwise; real cases then come from `data/processed/cases.csv`) |
| `data/vaccinations_daily.json` | `{ "06": [numbers], ... }`: share of the state fully vaccinated (0 to 1), one value per day from 2020-03-01 | No (the model then uses the 90-day ramp) |
| `data/rawData/states-10m.json` | us-atlas TopoJSON | Needed if there is no `flows.json` |
| Model output | `{ "06": [numDays numbers], ... }`, same as `cases_daily.json` | |

`loadInputs()` and `runSimulation()` check that every FIPS code has a population, that the matrix is n × n with a zero diagonal, that each row sums to 1, and that all states in `cases_daily.json` have the same number of days. If any check fails, they throw an error that names the problem.

`makeFakeInputs()` (approximate 2019 populations, flows weighted by population only) remains for tests and for working without the data files.

## 8. Using the model from the site

```js
import { runSimulation, loadInputs, clampParams, getSliders, dayToDate } from "./model/model.js";

const inputs = await loadInputs();             // inputs.numDays, inputs.realCases, inputs.flowsSource
const sliders = getSliders(inputs.numDays);    // key, label, min, max, step, default
let timer;
function onSliderChange() {
  clearTimeout(timer);
  timer = setTimeout(() => {                   // debounce ~30 ms
    const params = clampParams(Object.fromEntries(
      sliders.map((s) => [s.key, +document.getElementById(s.key).value])), inputs.numDays);
    const sim = runSimulation(params, inputs); // sim.cases = { fips: [numDays values] }, sim.national = [numDays]
    updateMap(sim.cases);
    updateChart(sim.cases, inputs.realCases);
  }, 30);
}
sliders.forEach((s) => document.getElementById(s.key).addEventListener("input", onSliderChange));
```

The controls can be generated from `getSliders()`, as `model-demo.html` does. ES modules don't load from `file://`, so serve the repo root locally, for example with `python -m http.server` or `npx serve`. GitHub Pages works as is. In the browser, missing optional files show up as 404s in the console; that is expected.

### Spread between states (`trackSpread`)

With `trackSpread: true`, `runSimulation()` also returns `spread`, a `Float32Array` of `numDays × n × n` values. `spread[day * n * n + i * n + j]` is the number of new infections in state `fips[i]` that day caused by contact with infectious residents of `fips[j]`, estimated as `beta_t × c × flows[i][j] × I_j/N_j × S_i` from start-of-day values. The site draws the largest of these each day as animated arcs. They are **modeled** infections passed along the flow matrix (the gravity model unless `flows.json` exists), not travel records or contact tracing. Tracking adds about 3 ms to a run.

## 9. Limitations (for the process book)

- **The behavior change is fitted, not explained.** The contact schedule is a single national curve fitted to the case data. It captures the combined effect of lockdowns, distancing and seasonality, but can't say which one caused what, and it is the same for every state.
- **States share one behavior curve**, so regional waves don't appear. Examples are the Upper Midwest's fall 2020 surge (ND and SD fit worst) and Hawaii staying low.
- **No variants.** Delta and Omicron spread more easily and escaped immunity. The model has no variants, so the fitted contact level and fading immunity absorb both. In year two, the contact schedule is "whatever makes the curve fit", not a measure of behavior, and the fit there is partly the model tracing the data rather than explaining it.
- **One immunity duration** for infection and vaccination, everywhere, all the time. In reality protection against infection faded faster than protection against severe disease, and boosters reset it.
- **No changes in testing or reporting.** `reportingRate` is constant, but real reporting improved greatly after spring 2020. The model also can't produce the dip in reported cases around the holidays at the end of December 2020.
- **Each state is well mixed.** There are no differences between cities and rural areas, or between age groups, inside a state.
- **Travel comes from a gravity model, not measured mobility** (section 3).
- **Vaccination only reaches susceptible people.** In reality, recovered people were vaccinated too. Moving vaccinated people only out of S slightly overstates vaccination's effect, and if S runs out, some doses are skipped.
- **Boosters are not modeled.** The vaccination data is the share fully vaccinated (the primary series).
- **Deterministic.** There is no chance element, so small seeds never fizzle out the way real early outbreaks sometimes did.

For comparison, the uncalibrated model (constant contact, seeds in NY/WA/CA, real populations, gravity flows) gives a single wave far larger than reality:

| R0 | National peak (reported per 100k/day) | Peak date | Infected by Mar 2021 |
|---|---|---|---|
| 1.5 | 114 | 2020-12-17 | ~52% |
| 2.5 | 413 | 2020-07-09 | ~89% |
| 3.5 | 648 | 2020-05-31 | ~97% |
