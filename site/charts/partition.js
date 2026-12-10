// charts/partition.js
// creates an icicle chart, for the overview of respondent info
// one full-width horizontal bar per variable. The top bar is
// split by the first variable; each segment is split again in the row below
// by the next variable, and so on. A segment's width is its respondent count.
//
// `tree` comes from partitionTree() in filter.js. Hovering a segment dims
// everything except its path and its sub-segments, and shows the numbers.
//
// Panel options:
//   gap   pixels of space between rows (default 3)
import * as d3 from "d3"

const fmt = d3.format(",")
const pct = x => (x * 100).toFixed(x < 0.001 && x > 0 ? 2 : 1) + "%"

export default function partition(elemId, tree, { width, height, options = {} }) {
  const { gap = 3 } = options
  const host = d3.select("#" + elemId).style("position", "relative")
  const svg = host.append("svg").attr("width", width).attr("height", height)

  if (!tree.children?.length) {
    svg.append("text").attr("x", width / 2).attr("y", height / 2)
      .attr("text-anchor", "middle").attr("fill", "currentColor")
      .text("No respondents match the current filters")
    return
  }

  const root = d3.hierarchy(tree).sum(d => (d.children ? 0 : d.count))
  const levels = root.height
  const margin = { top: 6, right: 10, bottom: 6, left: 140 }
  const rowH = (height - margin.top - margin.bottom) / levels

  d3.partition().size([width - margin.left - margin.right, levels + 1])(root)
  const nodes = root.descendants().filter(d => d.depth > 0)

  // One hue per row; neighbours alternate in lightness so edges stay visible
  const hue = d => d3.schemeTableau10[(d.depth - 1) % 10]
  const fill = d => {
    const index = d.parent.children.indexOf(d)
    return d3.color(hue(d)).brighter(index % 2 ? 0.45 : 0).formatHex()
  }

  const x = d => margin.left + d.x0
  const w = d => Math.max(0, d.x1 - d.x0)
  const y = d => margin.top + (d.depth - 1) * rowH

  // Row titles on the left
  const titles = []
  for (const d of nodes) if (!titles[d.depth - 1]) titles[d.depth - 1] = d.data.title
  svg.selectAll("text.row-title").data(titles).join("text")
    .attr("class", "row-title")
    .attr("x", margin.left - 8).attr("y", (_, i) => margin.top + i * rowH + (rowH - gap) / 2)
    .attr("text-anchor", "end").attr("dominant-baseline", "middle")
    .attr("fill", "currentColor").style("font-size", "12px").style("font-weight", "600")
    .text(t => t)

  const cell = svg.selectAll("g.cell").data(nodes).join("g").attr("class", "cell")
  cell.append("rect")
    .attr("x", x).attr("y", y).attr("width", w).attr("height", rowH - gap)
    .attr("fill", fill).attr("stroke", "#fff").attr("stroke-width", 1)
  cell.append("text")
    .attr("x", d => x(d) + 5).attr("y", d => y(d) + (rowH - gap) / 2)
    .attr("dominant-baseline", "middle").attr("fill", "#fff")
    .style("font-size", "11px").style("pointer-events", "none")
    .text(d => {
      const fit = Math.floor((w(d) - 10) / 6.2)   // rough characters that fit
      if (fit < 2) return ""
      return d.data.label.length <= fit ? d.data.label : d.data.label.slice(0, fit - 1) + "…"
    })

  // Hover tooltip
  const tip = host.append("div")
    .style("position", "absolute").style("pointer-events", "none").style("display", "none")
    .style("background", "#222").style("color", "#fff").style("padding", "8px 10px")
    .style("border-radius", "4px").style("font-size", "12px").style("line-height", "1.5")
    .style("white-space", "nowrap").style("z-index", 10)

  function show(event, d) {
    const path = d.ancestors().reverse().slice(1)
    const parent = d.parent
    const share = parent.depth === 0
      ? ""
      : `<div>${pct(d.value / parent.value)} of ${parent.data.title}: ${parent.data.label}</div>`
    tip.html(
      path.map(p => `<div><span style="opacity:.7">${p.data.title}:</span> ${p.data.label}</div>`).join("") +
      `<div style="margin-top:4px;font-weight:600">${fmt(d.value)} respondents</div>` +
      `<div>${pct(d.value / root.value)} of ${fmt(root.value)} shown</div>` + share +
      (d.children ? `<div style="opacity:.7">split into ${d.children.length} groups below</div>` : "")
    ).style("display", "block")

    const lit = new Set([...d.ancestors(), ...d.descendants()])
    cell.select("rect").attr("opacity", n => (lit.has(n) ? 1 : 0.3))
    move(event)
  }

  function move(event) {
    const [px, py] = d3.pointer(event, host.node())
    const box = tip.node().getBoundingClientRect()
    // Keep the tooltip inside the chart: flip to the left / above near the edges
    const left = px + 14 + box.width > width ? px - 14 - box.width : px + 14
    const top = py + 14 + box.height > height ? py - 14 - box.height : py + 14
    tip.style("left", Math.max(0, left) + "px").style("top", Math.max(0, top) + "px")
  }

  cell.on("mouseenter", show).on("mousemove", move).on("mouseleave", () => {
    tip.style("display", "none")
    cell.select("rect").attr("opacity", 1)
  })
}
