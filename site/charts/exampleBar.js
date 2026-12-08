// charts/bar.js
import * as d3 from "d3"

// helpers for data, not relevant for example
function randomRows(n, seed) {
  const rand = d3.randomUniform.source(d3.randomLcg(seed))(10, 100)
  return d3.range(n).map(i => ({
    label: "Group " + (i + 1),
    value: Math.round(rand()),
  }))
}

// example of chart funciton format
export default function exampleBar(elemId, _data, { width, height, options }) {
  const { x = "label", y = "value", n = 8, seed = 42 } = options
  const rows = randomRows(n, seed)

  const xs = d3.scaleBand().domain(rows.map(d => d[x])).range([40, width - 10]).padding(0.1)
  const ys = d3.scaleLinear().domain([0, d3.max(rows, d => d[y])]).nice().range([height - 30, 10])

  const svg = d3.select("#" + elemId).append("svg").attr("width", width).attr("height", height)
  svg.selectAll("rect").data(rows).join("rect")
    .attr("x", d => xs(d[x])).attr("y", d => ys(d[y]))
    .attr("width", xs.bandwidth()).attr("height", d => ys(0) - ys(d[y]))
    .attr("fill", "steelblue")
  svg.append("g").attr("transform", `translate(0,${height - 30})`).call(d3.axisBottom(xs))
  svg.append("g").attr("transform", "translate(40,0)").call(d3.axisLeft(ys))
}
