// main.js: the Contagion Map page. Draws the state map, the spread arcs, the
// controls and the simulated-vs-reported chart, and reruns the model when an
// assumption changes. The model itself is in model/model.js.
import {
  loadInputs,
  runSimulation,
  clampParams,
  getSliders,
  dayToDate,
  UNCALIBRATED,
  REPO_ROOT,
  REAL_VACCINATION_START_DAY,
} from "./model/model.js";

const TOPOLOGY_PATH = "data/rawData/states-10m.json";
const MAP_W = 960;
const MAX_RADIUS = 75; // largest map circle, in map units (the map is 960 wide)
const MAP_H = 600;
const ARCS_PER_DAY = 40; // most flows drawn on one day (the largest ones)
const ARC_MIN_SHARE = 0.004; // skip flows under 0.4% of the run's largest flow
const PLAY_MS = 70; // milliseconds per simulated day while playing, at 1x speed

// Short slider labels (the model's own labels are longer).
const SLIDER_LABELS = {
  r0: "R₀ (transmissibility)",
  incubationDays: "Incubation",
  infectiousDays: "Infectious period",
  vaccinationCoverage: "Vaccinated",
  vaccinationStartDay: "Vaccines start",
  immunityDays: "Immunity lasts",
  travelRestriction: "Travel cut",
};

// Variant waves labeled on the chart: each bubble sits on the highest point of
// the plotted lines inside its window (days from 2020-03-01). The window is
// when that variant was dominant in the US and its wave peaked. The original
// virus is labeled at its largest wave, winter 2020-21.
//
// `dominantFrom` is the day each one became the main strain in the US
// (roughly, from CDC variant tracking); the map's strain badge switches then.
const VARIANTS = [
  { name: "Original virus", from: 275, to: 340, dominantFrom: 0, original: true }, // winter wave 2020-12-01 .. 2021-02-04
  { name: "Alpha", from: 379, to: 440, dominantFrom: 396 }, // wave 2021-03-15 .. 05-15; dominant from 2021-04-01
  { name: "Delta", from: 501, to: 593, dominantFrom: 487 }, // wave 2021-07-15 .. 10-15; dominant from 2021-07-01
  { name: "Omicron", from: 654, to: 716, dominantFrom: 659 }, // wave 2021-12-15 .. 2022-02-15; dominant from 2021-12-20
];

/** The strain that was dominant in the US on `day`. */
const dominantStrain = (day) => VARIANTS.filter((v) => v.dominantFrom <= day).pop();

// State

const state = {
  inputs: null,
  sliders: [],
  params: {},
  scenario: "calibrated",
  speed: 1, // playback speed multiplier
  showSpread: true,
  sim: null,
  day: 0,
  selected: null, // fips of the charted state, or null for the whole country
  playing: false,
  timer: null,
  scales: null,
  useHistoricalVaccinations: true, // the "Use historical vaccination data" checkbox
};

let names = {}; // fips -> state name
let realCoverage = null; // real share fully vaccinated by the timeline's end (set on load)
let centroids = {}; // fips -> [x, y] on the map
let realNational = null; // population-weighted real curve
let totalPop = 0;

const fmt1 = d3.format(",.1f");
const fmtInt = d3.format(",.0f");
const fmtDate = (day, style = "long") =>
  dayToDate(day).toLocaleDateString("en-US", { month: style, day: "numeric", year: "numeric", timeZone: "UTC" });

// Elements

const $ = (id) => document.getElementById(id);
const mapSvg = d3.select("#usMap");
const tooltip = d3.select("#tooltip");
const chartSvg = d3.select("#chart");
const chartTip = d3.select("#chartTip");

// Simulation

function runModel() {
  const base = state.scenario === "calibrated" ? {} : UNCALIBRATED;
  const params = clampParams(state.params, state.inputs.numDays);
  state.sim = runSimulation({ ...base, ...params, ...vaccinationParams(params), numDays: state.inputs.numDays, trackSpread: true }, state.inputs);
  state.scales = makeScales();
  drawSizeLegend();
  drawChart();
  renderDay();
}

// How the model vaccinates.
// - Historical data on: the real rollout exactly as it happened.
// - Off: the same real rollout (its timing and its differences between
//   states), scaled so the country reaches the "Vaccinated" share and shifted
//   to start on "Vaccines start". The sliders start at the real values, so
//   unticking the box alone changes nothing; moving a slider does.
// - No vaccination data loaded: the model's simple 90-day ramp.
function vaccinationParams(params) {
  if (!realCoverage) return { useHistoricalVaccinations: false };
  if (state.useHistoricalVaccinations) {
    return { useHistoricalVaccinations: true, vaccinationUptake: 1, vaccinationStartDay: REAL_VACCINATION_START_DAY };
  }
  return { useHistoricalVaccinations: true, vaccinationUptake: params.vaccinationCoverage / realCoverage };
}

// Scales are fixed across the whole run (not per day), so circle sizes can be
// compared between dates. The domain covers both the simulation and the real
// data, so the default view and the real numbers share one scale.
function makeScales() {
  const { sim, inputs } = state;
  let maxRate = 1;
  for (const f of inputs.fips) {
    maxRate = Math.max(maxRate, d3.max(sim.cases[f]));
    if (inputs.realCases) maxRate = Math.max(maxRate, d3.max(inputs.realCases[f]) || 0);
  }
  let maxEdge = 0;
  for (const v of sim.spread) if (v > maxEdge) maxEdge = v;

  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return {
    maxRate,
    // Big top size, so the 2020 waves still read clearly next to Omicron's
    // spike. Square root keeps circle area proportional to the rate.
    radius: d3.scaleSqrt().domain([0, maxRate]).range([1.5, MAX_RADIUS]).clamp(true),
    // Five-stop ramp on a strong power curve (exponent 0.35): most state-days
    // are far below the peak, so the low end is stretched to spread them
    // across the whole ramp instead of leaving them all pale.
    color: d3.scaleSequentialPow(d3.piecewise(d3.interpolateLab, ["--ramp-1", "--ramp-2", "--ramp-3", "--ramp-4", "--ramp-5"].map(cssVar)))
      .exponent(0.35).domain([0, maxRate]).clamp(true),
    // Arrow width grows linearly with the flow, so a few big flows stand out
    // and the many small ones stay hairline-thin and faint.
    arcWidth: d3.scaleLinear().domain([0, maxEdge || 1]).range([0.9, 11]),
    arcOpacity: d3.scalePow().exponent(0.5).domain([0, maxEdge || 1]).range([0.45, 1]),
    maxEdge,
  };
}

// Map

function drawMap(topology) {
  const keep = new Set(state.inputs.fips);
  const statesObject = {
    ...topology.objects.states,
    geometries: topology.objects.states.geometries.filter((g) => keep.has(String(g.id).padStart(2, "0"))),
  };
  const features = topojson.feature(topology, statesObject).features;
  const projection = d3.geoAlbersUsa().fitExtent([[10, 10], [MAP_W - 10, MAP_H - 10]], { type: "FeatureCollection", features });
  const path = d3.geoPath(projection);

  for (const f of features) {
    const id = String(f.id).padStart(2, "0");
    names[id] = f.properties.name;
    centroids[id] = path.centroid(f);
  }

  mapSvg.attr("viewBox", `0 0 ${MAP_W} ${MAP_H}`).attr("preserveAspectRatio", "xMidYMid meet");
  mapSvg.selectAll("*").remove();

  mapSvg.append("defs").append("marker")
    .attr("id", "arrow")
    .attr("viewBox", "0 0 10 10")
    .attr("refX", 8).attr("refY", 5)
    .attr("markerWidth", 2.6).attr("markerHeight", 2.6) // in stroke widths: heads grow with the line
    .attr("orient", "auto-start-reverse")
    .append("path").attr("class", "arrowhead").attr("d", "M0,0 L10,5 L0,10 z");

  mapSvg.append("g").attr("class", "land")
    .selectAll("path").data(features).join("path")
    .attr("class", "state-shape")
    .attr("d", path)
    .on("pointerenter", (event, d) => showStateTip(event, String(d.id).padStart(2, "0")))
    .on("pointermove", moveTip)
    .on("pointerleave", hideTip)
    .on("click", (event, d) => selectState(String(d.id).padStart(2, "0")));

  const markers = state.inputs.fips.filter((f) => centroids[f] && Number.isFinite(centroids[f][0]));
  mapSvg.append("g").attr("class", "markers")
    .selectAll("circle").data(markers, (d) => d).join("circle")
    .attr("class", "state-marker")
    .attr("cx", (f) => centroids[f][0])
    .attr("cy", (f) => centroids[f][1])
    .attr("tabindex", 0)
    .attr("role", "button")
    .attr("aria-label", (f) => `${names[f]}: chart this state`)
    .on("pointerenter", (event, f) => showStateTip(event, f))
    .on("pointermove", moveTip)
    .on("pointerleave", hideTip)
    .on("click", (event, f) => selectState(f))
    .on("keydown", (event, f) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectState(f);
      }
    });

  // Arrows above the circles, so big circles never hide them.
  mapSvg.append("g").attr("class", "arcs");
}

/** The day's largest flows between states: [{ from, to, value }]. */
function topFlows(day) {
  const { sim, inputs } = state;
  const n = inputs.fips.length;
  const base = day * n * n;
  const min = state.scales.maxEdge * ARC_MIN_SHARE;
  const edges = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const v = sim.spread[base + i * n + j];
      if (v > min) edges.push({ to: inputs.fips[i], from: inputs.fips[j], value: v });
    }
  }
  edges.sort((a, b) => b.value - a.value);
  return edges
    .slice(0, ARCS_PER_DAY)
    .filter((e) => centroids[e.from] && centroids[e.to])
    .reverse(); // smallest first, so the big arrows are drawn on top
}

/**
 * A gentle curve from one state to another, bending to the left of travel.
 * It stops at the edge of the destination circle so the arrowhead stays visible.
 */
function arcPath({ from, to }) {
  const [x1, y1] = centroids[from];
  const [x2, y2] = centroids[to];
  const dx = x2 - x1, dy = y2 - y1;
  const bend = 0.2;
  const cx = (x1 + x2) / 2 - dy * bend;
  const cy = (y1 + y2) / 2 + dx * bend;
  const rTo = state.scales.radius(state.sim.cases[to][state.day]) + 1;
  const ex = x2 - cx, ey = y2 - cy;
  const len = Math.hypot(ex, ey) || 1;
  return `M${x1},${y1} Q${cx},${cy} ${x2 - (ex / len) * rTo},${y2 - (ey / len) * rTo}`;
}

function renderMap() {
  const { sim, day, scales } = state;
  const rate = (f) => sim.cases[f][day];

  mapSvg.select(".markers").selectAll("circle")
    .attr("r", (f) => scales.radius(rate(f)))
    .attr("fill", (f) => scales.color(rate(f)))
    .classed("is-selected", (f) => f === state.selected)
    .sort((a, b) => rate(b) - rate(a)); // small circles on top of big ones

  const edges = state.showSpread ? topFlows(day) : [];
  mapSvg.select(".arcs").selectAll("path")
    .data(edges, (e) => `${e.from}>${e.to}`)
    .join("path")
    .attr("class", "spread-arc")
    .attr("marker-end", "url(#arrow)")
    .attr("d", arcPath)
    .attr("stroke-width", (e) => scales.arcWidth(e.value))
    .attr("stroke-opacity", (e) => scales.arcOpacity(e.value))
    .order();
}

// Nested circles for a few round values, sharing a bottom edge, each labeled
// to the right at its top. Compact even when the biggest circle is large.
function drawSizeLegend() {
  const { radius, color, maxRate } = state.scales;
  const top = d3.ticks(0, maxRate, 4).filter((v) => v > 0).pop() || maxRate;
  const values = [top, top / 4, top / 20].map((v) => +d3.format(".2~r")(v));
  // Match the map's on-screen scale, so legend circles are the same size as
  // the map's circles for the same value.
  const k = mapSvg.node().getBoundingClientRect().width / MAP_W || 1;
  const rMax = radius(top) * k;
  const cx = rMax + 2, base = 2 * rMax + 4;
  const w = 2 * rMax + 70, h = base + 4;
  const svg = d3.select("#sizeLegend").attr("width", w).attr("height", h).attr("viewBox", `0 0 ${w} ${h}`);
  svg.selectAll("*").remove();
  values.forEach((v) => {
    const r = Math.max(radius(v) * k, 2);
    const ty = base - 2 * r;
    svg.append("circle").attr("cx", cx).attr("cy", base - r).attr("r", r)
      .attr("fill", color(v)).attr("fill-opacity", 0.5).attr("stroke", color(v));
    svg.append("line").attr("x1", cx).attr("x2", 2 * rMax + 10).attr("y1", ty).attr("y2", ty)
      .attr("stroke", "var(--ink-2)").attr("stroke-width", 0.75).attr("stroke-dasharray", "2 2");
    svg.append("text").attr("x", 2 * rMax + 14).attr("y", ty + 4)
      .attr("fill", "var(--ink-2)").attr("font-size", 11).text(fmtInt(v));
  });
  svg.append("text").attr("x", 2 * rMax + 14).attr("y", base).attr("fill", "var(--ink-2)").attr("font-size", 11).text("per 100k");
}

// Tooltip

// The hovered state's tooltip is rebuilt whenever the day changes, so it
// keeps up with playback and the timeline.
let hovered = null;

function showStateTip(event, f) {
  hovered = f;
  tooltip.style("display", "block");
  fillStateTip(f);
  moveTip(event);
}

function fillStateTip(f) {
  const { sim, day, inputs } = state;
  const rate = sim.cases[f][day];
  const real = inputs.realCases?.[f]?.[day];
  // Real share fully vaccinated (before 2021-03-05, the model's estimated ramp
  // from the rollout's start on 2020-12-14 to the first CDC value).
  const vaccinationCoverage = inputs.vaccination?.[f]?.[day];
  const n = inputs.fips.length;
  const i = inputs.fips.indexOf(f);
  const sources = inputs.fips
    .map((g, j) => ({ g, v: sim.spread[day * n * n + i * n + j] }))
    .filter((s) => s.v >= 1)
    .sort((a, b) => b.v - a.v)
    .slice(0, 3);
  tooltip.html(`
    <strong>${names[f]}</strong>
    <span class="muted">${fmtDate(day, "short")}</span><br>
    ${fmt1(rate)} simulated cases per 100k<br>
    <span class="muted">${real != null ? `${fmt1(real)} reported that day` : "No reported data for this day"}</span>
    ${vaccinationCoverage ? `<br>${(vaccinationCoverage * 100).toFixed(1)}% historically vaccinated (primary series)` : ""}
    ${sources.length ? `<br><span class="muted">Infections from other states today:</span>
      <ul>${sources.map((s) => `<li>${names[s.g]}: ${fmtInt(s.v)}</li>`).join("")}</ul>` : ""}
    <br><span class="muted">Click to chart this state</span>`);
}

function moveTip(event) {
  const box = $("mapWrap").getBoundingClientRect();
  const tip = tooltip.node();
  let x = event.clientX - box.left + 14;
  let y = event.clientY - box.top + 14;
  if (x + tip.offsetWidth > box.width) x = event.clientX - box.left - tip.offsetWidth - 14;
  if (y + tip.offsetHeight > box.height) y = event.clientY - box.top - tip.offsetHeight - 14;
  tooltip.style("left", `${x}px`).style("top", `${y}px`);
}

function hideTip() {
  hovered = null;
  tooltip.style("display", "none");
}

// Readout

function renderReadout() {
  const { sim, day, inputs } = state;
  const national = sim.national[day];
  $("dateDisplay").textContent = fmtDate(day);
  $("nationalRate").textContent = `${fmt1(national)} per 100k`;
  $("nationalReal").textContent = realNational ? `reported ${fmt1(realNational[day])}` : "";
  $("nationalCases").textContent = fmtInt((national * totalPop) / 1e5);
  const top = d3.greatest(inputs.fips, (f) => sim.cases[f][day]);
  $("topState").textContent = names[top] ?? "—";
  $("topStateRate").textContent = `${fmt1(sim.cases[top][day])} per 100k`;
  $("dayCount").textContent = `Day ${day + 1} of ${sim.numDays}`;
  $("daySlider").value = day;
}

function renderDay() {
  renderMap();
  renderStrainBadge();
  renderReadout();
  moveChartMarker();
  if (hovered) fillStateTip(hovered);
}

// Strain badge (top left of the map)

// One bubble per strain, stacked in the same spot; the day's dominant strain
// is shown and the others are faded out, so changing strain cross-fades.
// Colors match the chart's bubbles: ink for the original virus, indigo for variants.
const VIRUS_ICON = `<svg class="strain-icon" viewBox="-12 -12 24 24" aria-hidden="true">
  <circle r="5.5"/>${d3.range(8).map((k) => {
    const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
    return `<line x1="${(5.5 * c).toFixed(2)}" y1="${(5.5 * s).toFixed(2)}" x2="${(9 * c).toFixed(2)}" y2="${(9 * s).toFixed(2)}"/><circle cx="${(9.6 * c).toFixed(2)}" cy="${(9.6 * s).toFixed(2)}" r="1.6"/>`;
  }).join("")}
</svg>`;

function setupStrainBadge() {
  const badge = d3.select("#mapWrap").append("div").attr("class", "strain").attr("aria-live", "polite");
  badge.append("span").attr("class", "strain-caption").text("Dominant strain");
  const stack = badge.append("div").attr("class", "strain-stack");
  stack.selectAll(".strain-bubble").data(VARIANTS).join("span")
    .attr("class", (v) => `strain-bubble${v.original ? "" : " is-variant"}`)
    .html((v) => `${VIRUS_ICON}<span>${v.name}</span>`);
}

function renderStrainBadge() {
  const current = dominantStrain(state.day);
  d3.selectAll(".strain-bubble")
    .classed("is-shown", (v) => v === current)
    .attr("aria-hidden", (v) => (v === current ? null : "true"));
}

// Chart

// The top margin leaves room for the "Vaccines start" label when the highest
// gridline is right at the top of the plot.
const CH = { w: 1000, h: 285, m: { top: 17, right: 34, bottom: 28, left: 44 } };
const chartX = d3.scaleUtc().range([CH.m.left, CH.w - CH.m.right]);
const chartY = d3.scaleLinear().range([CH.h - CH.m.bottom, CH.m.top]);

function chartSeries() {
  const { sim, selected, inputs } = state;
  if (!selected) return { sim: sim.national, real: realNational };
  return { sim: sim.cases[selected], real: inputs.realCases?.[selected] ?? null };
}

function setupChart() {
  chartSvg.attr("viewBox", `0 0 ${CH.w} ${CH.h}`);
  chartSvg.append("g").attr("class", "grid");
  chartSvg.append("g").attr("class", "axis x-axis").attr("transform", `translate(0,${CH.h - CH.m.bottom})`);
  chartSvg.append("g").attr("class", "axis y-axis").attr("transform", `translate(${CH.m.left},0)`);
  const vax = chartSvg.append("g").attr("class", "vax-mark");
  vax.append("line");
  vax.append("text").text("Vaccines start");
  chartSvg.append("path").attr("class", "line-real");
  chartSvg.append("path").attr("class", "line-sim");
  chartSvg.append("line").attr("class", "day-line");
  chartSvg.append("line").attr("class", "hover-line").style("display", "none");
  chartSvg.append("circle").attr("class", "dot-real").attr("r", 4).style("display", "none");
  chartSvg.append("circle").attr("class", "dot-sim").attr("r", 4).style("display", "none");
  chartSvg.append("g").attr("class", "variant-tags");
  chartSvg.append("rect").attr("class", "hit")
    .attr("x", CH.m.left).attr("y", CH.m.top)
    .attr("width", CH.w - CH.m.left - CH.m.right).attr("height", CH.h - CH.m.top - CH.m.bottom)
    .attr("fill", "transparent")
    .on("pointermove", chartHover)
    .on("pointerleave", chartLeave)
    .on("click", (event) => {
      stopPlayback();
      state.day = chartDayAt(event);
      renderDay();
    });
}

function drawChart() {
  const { sim, real } = chartSeries();
  const T = state.sim.numDays;
  chartX.domain([dayToDate(0), dayToDate(T - 1)]);
  chartY.domain([0, Math.max(1, d3.max(sim), real ? d3.max(real) : 0)]).nice();

  chartSvg.select(".grid")
    .call(d3.axisLeft(chartY).ticks(5).tickSize(-(CH.w - CH.m.left - CH.m.right)).tickFormat(""))
    .attr("transform", `translate(${CH.m.left},0)`);
  chartSvg.select(".x-axis").call(d3.axisBottom(chartX).ticks(d3.utcMonth.every(T > 400 ? 3 : 2)).tickFormat(d3.utcFormat("%b %Y")).tickSizeOuter(0));
  chartSvg.select(".y-axis").call(d3.axisLeft(chartY).ticks(5).tickSizeOuter(0));

  const line = d3.line()
    .defined((v) => v != null && Number.isFinite(v))
    .x((v, t) => chartX(dayToDate(t)))
    .y((v) => chartY(v));
  chartSvg.select(".line-sim").attr("d", line(sim));
  chartSvg.select(".line-real").attr("d", real ? line(real) : null);

  drawVaccineMark(T);
  drawVariantTags(sim, real, T);

  $("chartTitle").textContent = state.selected ? names[state.selected] : "United States";
  $("nationalButton").hidden = !state.selected;
  drawTable(sim, real);
  moveChartMarker();
}

// A small bubble above each variant's spike, naming the variant.
function drawVariantTags(sim, real, T) {
  const tags = VARIANTS.filter((v) => v.to < T).map((v) => {
    let day = v.from, top = -Infinity;
    for (let t = v.from; t <= v.to; t++) {
      const y = Math.max(sim[t] ?? 0, real?.[t] ?? 0);
      if (y > top) [day, top] = [t, y];
    }
    return { ...v, x: chartX(dayToDate(day)), y: Math.max(CH.m.top + 24, chartY(top) - 8) };
  });
  const g = chartSvg.select(".variant-tags").selectAll("g.tag").data(tags, (d) => d.name)
    .join((enter) => {
      const t = enter.append("g").attr("class", (d) => (d.original ? "tag" : "tag is-variant"));
      t.append("rect").attr("rx", 9).attr("height", 18).attr("y", -22);
      t.append("path").attr("d", "M-4,-4.5L0,0L4,-4.5Z");
      t.append("text").attr("y", -9.5).attr("text-anchor", "middle").text((d) => d.name);
      return t;
    });
  g.attr("transform", (d) => `translate(${d.x},${d.y})`);
  g.each(function () {
    const w = this.querySelector("text").getComputedTextLength() + 16;
    d3.select(this).select("rect").attr("x", -w / 2).attr("width", w);
  });
}

// Dashed line on the day vaccination starts (the slider's value); hidden when
// the vaccine slider is at 0% or the start is off the timeline.
function drawVaccineMark(T) {
  const historical = state.useHistoricalVaccinations;
  const day = historical ? REAL_VACCINATION_START_DAY : Math.round(state.params.vaccinationStartDay);
  const on = (historical || state.params.vaccinationCoverage > 0) && day >= 0 && day < T;
  const g = chartSvg.select(".vax-mark").style("display", on ? null : "none");
  $("vaxLegend").hidden = !on;
  if (!on) return;
  const x = chartX(dayToDate(day));
  // The label sits just above the highest gridline (which can be below the
  // plot's top edge), and the dashed line reaches up to the label's top.
  const gridTop = chartY(chartY.ticks(5).pop());
  const baseline = gridTop - 3;
  g.select("line").attr("x1", x).attr("x2", x).attr("y1", baseline - 10).attr("y2", CH.h - CH.m.bottom);
  // Label to the right of the line, or to the left near the right edge.
  const right = x < CH.w - CH.m.right - 90;
  g.select("text").attr("x", right ? x + 5 : x - 5).attr("y", baseline).attr("text-anchor", right ? "start" : "end");
}

function moveChartMarker() {
  const x = chartX(dayToDate(state.day));
  chartSvg.select(".day-line").attr("x1", x).attr("x2", x).attr("y1", CH.m.top).attr("y2", CH.h - CH.m.bottom);
}

function chartDayAt(event) {
  const [mx] = d3.pointer(event, chartSvg.node());
  const t = Math.round((chartX.invert(mx) - dayToDate(0)) / 864e5);
  return Math.max(0, Math.min(state.sim.numDays - 1, t));
}

function chartHover(event) {
  const t = chartDayAt(event);
  const { sim, real } = chartSeries();
  const x = chartX(dayToDate(t));
  chartSvg.select(".hover-line").style("display", null)
    .attr("x1", x).attr("x2", x).attr("y1", CH.m.top).attr("y2", CH.h - CH.m.bottom);
  chartSvg.select(".dot-sim").style("display", null).attr("cx", x).attr("cy", chartY(sim[t]));
  const rv = real?.[t];
  chartSvg.select(".dot-real").style("display", rv != null ? null : "none").attr("cx", x).attr("cy", rv != null ? chartY(rv) : 0);

  chartTip.style("display", "block").html(`
    <strong>${fmtDate(t, "short")}</strong>
    Simulated: ${fmt1(sim[t])} per 100k<br>
    Reported: ${rv != null ? `${fmt1(rv)} per 100k` : "no data"}`);
  const wrap = document.querySelector(".chart-wrap").getBoundingClientRect();
  const tip = chartTip.node();
  const px = (x / CH.w) * wrap.width;
  const left = px + 14 + tip.offsetWidth > wrap.width ? px - tip.offsetWidth - 14 : px + 14;
  chartTip.style("left", `${left}px`).style("top", "8px");
}

function chartLeave() {
  chartSvg.selectAll(".hover-line, .dot-sim, .dot-real").style("display", "none");
  chartTip.style("display", "none");
}

function drawTable(sim, real) {
  const rows = [];
  for (let t = 0; t < sim.length; t++) {
    if (dayToDate(t).getUTCDate() !== 1) continue;
    rows.push(`<tr><td>${fmtDate(t, "short")}</td><td>${fmt1(sim[t])}</td><td>${real?.[t] != null ? fmt1(real[t]) : "—"}</td></tr>`);
  }
  $("tableBody").innerHTML = rows.join("");
}

function selectState(f) {
  state.selected = state.selected === f ? null : f;
  drawChart();
  renderMap();
}

// Controls

function formatSlider(key, v) {
  switch (key) {
    case "r0": return v.toFixed(1);
    case "incubationDays":
    case "infectiousDays": return `${v} days`;
    case "immunityDays": return v >= 365 ? `${+(v / 365).toFixed(1)} yr` : `${Math.round(v / 30.4)} mo`;
    case "vaccinationCoverage": return `${Math.round(v * 100)}%`;
    case "travelRestriction": return `${Math.round(v * 100)}%`;
    case "vaccinationStartDay": return fmtDate(v, "short");
    default: return String(v);
  }
}

function buildControls() {
  const container = d3.select("#sliders");
  const items = container.selectAll(".slider").data(state.sliders).join("div").attr("class", "slider");
  const head = items.append("div").attr("class", "slider-head");
  head.append("label").attr("for", (s) => s.key).text((s) => SLIDER_LABELS[s.key] ?? s.label);
  head.append("output").attr("id", (s) => `${s.key}Value`).attr("for", (s) => s.key);
  items.append("input")
    .attr("type", "range")
    .attr("id", (s) => s.key)
    .attr("min", (s) => s.min).attr("max", (s) => s.max).attr("step", (s) => s.step)
    .property("value", (s) => s.default)
    .on("input", (event, s) => {
      state.params[s.key] = Number(event.target.value);
      updateOutputs();
      scheduleRun();
    });
  updateOutputs();

  d3.selectAll("input[name=scenario]").on("change", (event) => {
    state.scenario = event.target.value;
    runModel();
  });
  d3.select("#spreadToggle").on("change", (event) => {
    state.showSpread = event.target.checked;
    renderMap();
  });
  d3.select("#resetButton").on("click", () => {
    for (const s of state.sliders) {
      state.params[s.key] = s.default;
      $(s.key).value = s.default;
    }
    updateOutputs();
    runModel();
  });
  d3.select("#nationalButton").on("click", () => selectState(state.selected));
  d3.select("#historicalVaccinations").on("change", (event) => {
    state.useHistoricalVaccinations = event.target.checked;
    updateVaccinationControls();
    runModel();
  });
  updateVaccinationControls();
}

// With historical data on, the real rollout is used as it happened, so the
// two vaccination sliders are locked and read "Real data". Off, they set a
// hypothetical rollout.
const VACCINE_SLIDERS = ["vaccinationCoverage", "vaccinationStartDay"];
function updateVaccinationControls() {
  for (const key of VACCINE_SLIDERS) $(key).disabled = state.useHistoricalVaccinations;
  updateOutputs();
}

function updateOutputs() {
  for (const s of state.sliders) {
    const locked = state.useHistoricalVaccinations && VACCINE_SLIDERS.includes(s.key);
    $(`${s.key}Value`).textContent = locked ? "Real data" : formatSlider(s.key, state.params[s.key]);
  }
}

// Rerun at most once per animation frame while a slider is dragged.
let runQueued = false;
function scheduleRun() {
  if (runQueued) return;
  runQueued = true;
  requestAnimationFrame(() => {
    runQueued = false;
    runModel();
  });
}

// Timeline

function stopPlayback() {
  state.playing = false;
  clearInterval(state.timer);
  state.timer = null;
  $("playButton").textContent = "Play";
  $("playButton").setAttribute("aria-pressed", "false");
}

function startPlayback() {
  if (state.day >= state.sim.numDays - 1) state.day = 0;
  state.playing = true;
  $("playButton").textContent = "Pause";
  $("playButton").setAttribute("aria-pressed", "true");
  state.timer = setInterval(() => {
    if (state.day >= state.sim.numDays - 1) {
      stopPlayback();
      return;
    }
    state.day += 1;
    renderDay();
  }, PLAY_MS / state.speed);
}

// Speed switch: 1x, 1.5x, 2x. Takes effect right away if playing.
function connectSpeed() {
  d3.selectAll("input[name=speed]").on("change", (event) => {
    state.speed = Number(event.target.value);
    if (state.playing) {
      clearInterval(state.timer);
      startPlayback();
    }
  });
}

function connectTimeline() {
  const T = state.inputs.numDays;
  $("daySlider").max = T - 1;
  $("startLabel").textContent = fmtDate(0, "short");
  $("endLabel").textContent = fmtDate(T - 1, "short");
  $("daySlider").addEventListener("input", (event) => {
    stopPlayback();
    state.day = Number(event.target.value);
    renderDay();
  });
  $("playButton").addEventListener("click", () => (state.playing ? stopPlayback() : startPlayback()));
}

// Link to a view: #day=120&state=36&scenario=simple

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  const day = Number(h.get("day"));
  if (Number.isInteger(day) && day >= 0 && day < state.inputs.numDays) state.day = day;
  if (state.inputs.fips.includes(h.get("state"))) state.selected = h.get("state");
  if (h.get("scenario") === "simple") {
    state.scenario = "simple";
    document.querySelector("input[name=scenario][value=simple]").checked = true;
  }
}

// Start

// Keep the size legend matched to the map's on-screen scale.
window.addEventListener("resize", () => { if (state.scales) drawSizeLegend(); });

async function initialize() {
  try {
    const [inputs, topology] = await Promise.all([
      loadInputs(),
      d3.json(new URL(TOPOLOGY_PATH, REPO_ROOT).href),
    ]);
    state.inputs = inputs;
    state.sliders = getSliders(inputs.numDays);
    // The "Vaccinated" slider defaults to the real share of the country fully
    // vaccinated by the end of the timeline (rounded to the slider's step), so
    // its default reproduces the real rollout.
    if (inputs.vaccination) {
      const last = inputs.numDays - 1;
      const pop = d3.sum(inputs.fips, (f) => inputs.population[f]);
      const real = d3.sum(inputs.fips, (f) => inputs.vaccination[f][last] * inputs.population[f]) / pop;
      realCoverage = Math.round(real * 100) / 100;
      state.sliders.find((s) => s.key === "vaccinationCoverage").default = realCoverage;
    }
    state.params = Object.fromEntries(state.sliders.map((s) => [s.key, s.default]));
    totalPop = d3.sum(inputs.fips, (f) => inputs.population[f]);
    if (inputs.realCases) {
      realNational = d3.range(inputs.numDays).map((t) => {
        let sum = 0, pop = 0;
        for (const f of inputs.fips) {
          const v = inputs.realCases[f][t];
          if (v != null) { sum += v * inputs.population[f]; pop += inputs.population[f]; }
        }
        return pop ? sum / pop : null;
      });
    }

    drawMap(topology);
    setupChart();
    setupStrainBadge();
    buildControls();
    connectTimeline();
    connectSpeed();
    readHash();
    runModel();
    $("status").hidden = true;
  } catch (error) {
    console.error(error);
    $("status").textContent =
      "The map data didn't load. Serve this folder with a local web server (for example: python -m http.server) and reload the page.";
  }
}

initialize();
