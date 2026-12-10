import m from 'mithril'

import charts from "./charts/index.js"
import { store, load } from "./store.js"
import { matchedCount } from "./filter.js"

let nextId = 0

// filters.js
// Sidebar controls for the demographics chart. They edit store.view; the
// panel's transform reads it, so the chart is built from filtered data.
export const Filters = {
  view({ attrs: { panel } }) {
    const data = load(panel.url)
    const labelsEntry = load(panel.labels)
    if (data.status !== "ready" || labelsEntry.status !== "ready") return m("p", "Loading filters...")

    const labels = labelsEntry.data
    let matched
    try { matched = matchedCount(data.data, store.view.where) }
    catch (e) { return m("p", "Filters unavailable: " + e.message) }

    return m("form", { onsubmit: e => e.preventDefault() }, [
      m("p", `${matched.toLocaleString()} of ${data.data.included.toLocaleString()} respondents shown`),
      Object.keys(labels).map(key => {
        const allCodes = labels[key].categories.map(c => c.code)
        const selected = store.view.where[key] ?? allCodes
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
      m("button", { type: "button", onclick: () => { store.view.where = {} } }, "Reset filters"),
    ])
  },
}

// exported components

// A panel with a `transform` gives its chart the transform's result, not the raw file.
// The result is remembered, so the chart only redraws when its inputs really changed
// (the same data and labels objects, and the same filter / order settings).
const transformed = new WeakMap()

function prepare(panel, data, labels) {
  if (!panel.transform) return data
  const viewKey = JSON.stringify(store.view)
  const hit = transformed.get(panel)
  if (hit && hit.data === data && hit.labels === labels && hit.viewKey === viewKey) return hit.result
  const result = panel.transform(data, labels, store.view)
  transformed.set(panel, { data, labels, viewKey, result })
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
        // A title can be a function of the current view, e.g. to name the row order
        if (typeof panel.title === "function") title = panel.title(store.view, labels)
        body = m(Chart, { render, data: prepare(panel, entry.data, labels), labels, options: panel.options })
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
    render(id, data, { width, height, options, labels })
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
    view() { return m("div", { id, style: "height: 400px" }) },
  }
}

// helpers

function toggle(key, code, allCodes) {
  const current = store.view.where[key] ?? allCodes
  const next = current.includes(code) ? current.filter(c => c !== code) : [...current, code]
  // Everything ticked is the same as no filter
  if (next.length === allCodes.length) delete store.view.where[key]
  else store.view.where[key] = next
}

// Swap a variable with its neighbour in the row order
function move(index, step) {
  const order = [...store.view.order]
  const to = index + step
  if (to < 0 || to >= order.length) return
  ;[order[index], order[to]] = [order[to], order[index]]
  store.view.order = order
}
