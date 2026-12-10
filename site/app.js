import m from "mithril"
import { Filters, Panel } from "./components.js"
import { partitionTree } from "./filter.js"

m.route.prefix = "#"

const panels = {
  overview: {
    title: "Respondent Overview",
    link: "NSDUH Data Explorer",
    chart: "partition",
    url: "data/demographics.json",
    labels: "data/labels.json",
    transform: partitionTree,   // nests the (already filtered) data for the chart
    options: { order: ["age", "education", "income", "employment"], sort: "label" },
  },
  age:   { title: "Age",   chart: "exampleBar", link: "Age", filterable: false, url: "data/overview.json", options: { x: "label", y: "value" } },
  trend: { title: "Trend", chart: "exampleBar", link: "Trend", filterable: false, url: "data/overview.json", options: { x: "label", y: "value", seed: 7 } },
  q3: {
    title: "Treatments in the past year for those with Drug and/or Alcohol Use Disorders", 
    link: "Treatments for those with disorders", 
    chart: "q3Bar", 
    url: "data/q3.json", 
    labels: "data/q3.json",
  },
  q4: {
    title: "Barriers to treatments", 
    link: "Barriers to treatments", 
    chart: "q4Bar", 
    url: "data/q4.json", 
    labels: "data/q4.json",
  },
}
const home = "overview"

function Layout() {
  return {
    view: ({ attrs: { section } }) => {
      const id = Object.hasOwn(panels, section) ? section : home
      const panel = panels[id]
      const linkAttrs = Object.fromEntries(Object.keys(panels).map(k => {
        const attrs = { id: k, href: `/${k}` }
        if (k === id) {
          return [k, { ...attrs, disabled: true }]
        }
        return [k, attrs]
      }))

      return m("div", { id: "layout" }, [
        m("div", { id: "nav" },
          m(m.route.Link, linkAttrs[home], panels[home].link),
          Object.entries(panels)
            .filter(([key]) => key !== home)
            .map(([key, p]) => m(m.route.Link, linkAttrs[key], p.link))),
        m("div", { id: "primary"},
          m("div", { id: "sidebar" }, [
            // The same filters for every chart; a panel opts out with filterable: false
            panel.filterable !== false ? m(Filters, { source: panel }) : null,
            // Optional controls that belong to one chart only
            panel.sidebar ? m(panel.sidebar, { panel }) : null,
          ]),
          m("div", { id: "main" }, m(Panel, { key: id, id, panel })),
        )])
    }
  }
}

m.route(document.body, "/", { "/": Layout, "/:section": Layout })
