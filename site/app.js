import m from "mithril"
import { Panel } from "./components.js"

m.route.prefix = "#"

const overview = {
  title: "Overview", chart: "bar",
  url: "data/map.json",
}

const panels = {
  overview: { title: "Overview - Data Sources", link: "NSDUH 2024 Data Explorer", chart: "bar", url: "data/map.json", options: {} },
  age:   { title: "Age",   chart: "bar", link: "Age", url: "data/overview.json", options: { x: "label", y: "value" } },
  trend: { title: "Trend", chart: "bar", link: "Trend", url: "data/overview.json", options: { x: "label", y: "value", seed: 7 } },
}
const home = "overview"

function Layout() {
  return {
    view: ({ attrs: { section } }) => {
      const id = Object.hasOwn(panels, section) ? section : home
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
            .map(([key, panel]) => m(m.route.Link, linkAttrs[key], panel.link))),
        m("div", { id: "sidebar" }),
        m("div", { id: "main" }, m(Panel, { key: id, id, panel: panels[id] })),
      ])
    }
  }
}

m.route(document.body, "/", { "/": Layout, "/:section": Layout })
