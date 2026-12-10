import m from 'mithril'

import charts from "./charts/index.js"
import { store, load } from "./store.js"
import { applyFilters, matchedCount, resolveLabels } from "./filter.js"

let nextId = 0

// The variables to filter on, and what their codes mean. Fixed for every panel:
// these are the only variables the sidebar ever filters on.
const FILTER_LABELS = "data/labels.json"

// sidebar filters
export const Filters = {
  view({ attrs: { source } }) {
    const data = load(source.url)
    const labelsEntry = load(FILTER_LABELS)
    const failed = [data, labelsEntry].find(e => e.status === "error")
    if (failed) return m("p", "Filters unavailable: " + failed.error)
    if (data.status !== "ready" || labelsEntry.status !== "ready") return m("p", "Loading filters...")

    let labels, matched
    try {
      labels = resolveLabels(data.data, labelsEntry.data)   // the labels file's variables
      matched = matchedCount(applyFilters(data.data, store.where))
    } catch (e) { return m("p", "Filters unavailable: " + e.message) }

    return m("form", { onsubmit: e => e.preventDefault() }, [
      m("p", `${matched.toLocaleString()} of ${data.data.included.toLocaleString()} respondents shown`),
      Object.keys(labels).map(key => {
        const allCodes = labels[key].categories.map(c => c.code)
        const selected = store.where[key] ?? allCodes
        return m("fieldset", { key }, [
          m("legend", "Include: " + labels[key].title),
          labels[key].categories.map(({ code, label }) =>
            m("label", { style: "display:block" }, [
              m("input", {
                type: "checkbox",
                checked: selected.includes(code),
                onchange: () => toggle(key, code, allCodes),
              }),
              " " + label,
            ])),
        ])
      }),
      m("button", { type: "button", onclick: () => { store.where = {} } }, "Reset filters"),
    ])
  },
}

// exported components
//
// Panel keys:
//   url, labels   the data file, and an optional file of label text
//   filterable    false for a chart whose data is not the cross-tab (default true)
//   transform     optional (data, labels, options) => data for the chart. It gets the
//                 data ALREADY filtered, plus the panel's own `options`, nothing else.
//   options       settings for this chart (row order, colours, ...), handed to the
//                 transform and to the chart
//
// Data flow:  load  ->  applyFilters(store.where)  ->  transform  ->  chart
const transformed = new WeakMap()

function prepare(panel, data, labels) {
  if (!panel.transform) return data
  const hit = transformed.get(panel)
  if (hit && hit.data === data && hit.labels === labels && hit.options === panel.options) return hit.result
  const result = panel.transform(data, labels, panel.options ?? {})
  transformed.set(panel, { data, labels, options: panel.options, result })
  return result
}

export const Panel = {
  view({ attrs: { panel } }) {
    const render = charts[panel.chart]
    if (!render) return m("section", m("p", `Unknown chart type "${panel.chart}"`))

    const params = Object.fromEntries((panel.query ?? []).map(k => [k, store.filters[k]]))
    const entry = load(panel.url, params)
    // Optional second file with the label text for the data's codes
    const labelsEntry = panel.labels ? load(panel.labels) : null

    const entries = [entry, labelsEntry].filter(Boolean)
    const failed = entries.find(e => e.status === "error")
    const loading = entries.some(e => e.status === "loading")

    let title = typeof panel.title === "function" ? "" : panel.title
    let body
    if (failed) body = m("p", "Failed to load: " + failed.error)
    else if (loading) body = m("p", "Loading...")
    else {
      try {
        const labels = labelsEntry?.data
        if (typeof panel.title === "function") title = panel.title(panel.options ?? {}, labels)
        const data = panel.filterable === false ? entry.data : applyFilters(entry.data, store.where)
        body = m(Chart, { render, data: prepare(panel, data, labels), labels, options: panel.options })
      } catch (e) {
        body = m("p", "Could not build this chart: " + e.message)
      }
    }
    return m("section", [m("h3", title), body])
  },
}

// inner components
function Chart() {
  const id = "chart-" + nextId++
  let observer
  let current
  let lastSize = {}

  function draw(vnode) {
    current = vnode
    const { render, data, labels, options } = vnode.attrs
    const { width, height } = vnode.dom.getBoundingClientRect()
    lastSize = { width, height }
    vnode.dom.replaceChildren()
    render(id, data, { width, height, options: options ?? {}, labels })
  }

  function onResize() {
    const { width, height } = current.dom.getBoundingClientRect()
    if (width !== lastSize.width || height !== lastSize.height) draw(current)
  }

  return {
    oncreate(vnode) {
      draw(vnode)
      observer = new ResizeObserver(onResize)
      observer.observe(vnode.dom)
    },
    onbeforeupdate(vnode, old) {
      const a = vnode.attrs, b = old.attrs
      return !(a.render === b.render && a.data === b.data && a.labels === b.labels && a.options === b.options)
    },
    onupdate: draw,
    onremove() { observer.disconnect() },
    view() { return m("div", { id, style: "height: 600px" }) },
  }
}

// helpers

function toggle(key, code, allCodes) {
  const current = store.where[key] ?? allCodes
  const next = current.includes(code) ? current.filter(c => c !== code) : [...current, code]
  const where = { ...store.where }
  if (next.length === allCodes.length) delete where[key]
  else where[key] = next
  store.where = where
}
