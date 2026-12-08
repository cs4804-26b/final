import m from 'mithril'

import charts from "./charts/index.js"
import { store, load } from "./store.js"

let nextId = 0

// exported components
export const Panel = {
  view({ attrs: { id, panel } }) {
    const render = charts[panel.chart] ?? charts.exampleBar
    const params = Object.fromEntries((panel.query ?? []).map(k => [k, store.filters[k]]))
    const entry = load(panel.url, params)

    return m("section", [
      m("h3", panel.title),
      entry.status === "error" ? m("p", "Failed to load: " + entry.error)
        : entry.status === "loading" ? m("p", "Loading...")
        : m(Chart, { render, data: entry.data, options: panel.options }),
    ])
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
    const { render, data, options } = vnode.attrs
    const { width, height } = vnode.dom.getBoundingClientRect()
    lastSize = { width, height }
    vnode.dom.replaceChildren()
    render(id, data, { width, height, options })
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
      return !(a.render === b.render && a.data === b.data && a.options === b.options)
    },
    onupdate: draw,
    onremove() { observer.disconnect() },
    view() { return m("div", { id, style: "height: 400px" }) },
  }
}
