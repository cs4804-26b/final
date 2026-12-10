import m from "mithril"

export const store = {
  filters: { year: 2024 },
  view: {
    order: ["age", "education", "income", "employment"],
    where: {},
    sort: "label",
  },
  cache: new Map(),
}

export function load(url, params = {}) {
  const key = url + "?" + JSON.stringify(params)
  let entry = store.cache.get(key)
  if (!entry) {
    entry = { status: "loading", data: null, error: null }
    store.cache.set(key, entry)
    m.request({ url, params })
      .then(d => { entry.status = "ready"; entry.data = d })
      .catch(e => { entry.status = "error"; entry.error = String(e.message || e) })
  }
  return entry
}
