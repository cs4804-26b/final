function assertCrosstab(data) {
  if (!data || !Array.isArray(data.rows) || typeof data.included !== "number") {
    const found = data && typeof data === "object" ? Object.keys(data).join(", ") : typeof data
    throw new Error(`expected a cross-tab { total, included, rows: [...] } but the file has: ${found}`)
  }
}

// check that data is labeled
function assertLabeled(rows, labels, keys) {
  for (const key of keys) {
    const known = new Set(labels[key].categories.map(c => c.code))
    const bad = rows.find(r => !known.has(r[key]))
    if (bad) throw new Error(`"${key}" has code ${bad[key]} in the data but not in the labels file`)
  }
}

// The variables in the data: every column except the respondent count
export function variablesOf(data) {
  assertCrosstab(data)
  return Object.keys(data.rows[0] ?? {}).filter(key => key !== "count")
}

// Labels are optional. For each variable, use the labels file when it has one
// and otherwise fall back to the data
export function resolveLabels(data, labels, keys) {
  const columns = variablesOf(data)
  keys ??= labels ? Object.keys(labels).filter(key => columns.includes(key)) : columns

  const resolved = {}
  for (const key of keys) {
    if (!columns.includes(key) && data.rows.length) {
      throw new Error(`no variable "${key}" in the data (it has: ${columns.join(", ")})`)
    }
    const given = labels?.[key]
    resolved[key] = {
      title: given?.title ?? key,
      categories: given?.categories ?? distinctCodes(data.rows, key).map(code => ({ code, label: String(code) })),
    }
  }
  return resolved
}

function distinctCodes(rows, key) {
  return [...new Set(rows.map(r => r[key]))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

// where filtering happens
const filtered = new WeakMap()

export function applyFilters(data, where) {
  assertCrosstab(data)
  const tests = Object.entries(where ?? {}).map(([key, codes]) => [key, new Set(codes)])
  if (!tests.length) return data

  const key = JSON.stringify(where)
  const hit = filtered.get(data)
  if (hit?.key === key) return hit.result

  const result = { ...data, rows: data.rows.filter(row => tests.every(([k, codes]) => codes.has(row[k]))) }
  filtered.set(data, { key, result })
  return result
}

// Total respondents in a (usually filtered) cross-tab
export function matchedCount(data) {
  assertCrosstab(data)
  return data.rows.reduce((sum, row) => sum + row.count, 0)
}

// data transform functions

// Counts for ONE variable. view: { by }
export function summarize(data, labels, view) {
  assertCrosstab(data)
  const { by } = view
  const spec = resolveLabels(data, labels, [by])[by]

  const counts = new Map()
  let matched = 0
  for (const row of data.rows) {
    counts.set(row[by], (counts.get(row[by]) ?? 0) + row.count)
    matched += row.count
  }

  // The labels file sets the order, and an empty category stays as a zero bar.
  const rows = spec.categories.map(({ code, label }) => {
    const count = counts.get(code) ?? 0
    return { code, label, count, pct: matched ? Math.round((count / matched) * 10000) / 100 : 0 }
  })
  return { rows, matched }
}

// returns tree of data for icicle chart
//   { count, children: [{ key, title, code, label, count, children: [...] }, ...] }
// sections with no respondents are dropped
export function partitionTree(data, labels, view) {
  const { order, sort = "label" } = view
  assertCrosstab(data)
  const resolved = resolveLabels(data, labels, order)
  assertLabeled(data.rows, resolved, order)

  function split(rows, depth) {
    if (depth === order.length) return undefined
    const key = order[depth]
    const groups = new Map()
    for (const row of rows) {
      if (!groups.has(row[key])) groups.set(row[key], [])
      groups.get(row[key]).push(row)
    }
    const nodes = resolved[key].categories
      .map(({ code, label }) => {
        const group = groups.get(code) ?? []
        return {
          key, title: resolved[key].title, code, label,
          count: group.reduce((sum, r) => sum + r.count, 0),
          group,
        }
      })
      .filter(node => node.count > 0)
    if (sort === "size") nodes.sort((a, b) => b.count - a.count)
    for (const node of nodes) {
      node.children = split(node.group, depth + 1)
      delete node.group
    }
    return nodes
  }

  const children = split(data.rows, 0)
  return { count: children.reduce((sum, n) => sum + n.count, 0), children }
}
