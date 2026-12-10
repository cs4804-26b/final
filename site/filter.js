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

function keepRow(tests) {
  return row => tests.every(([key, codes]) => codes.has(row[key]))
}

const toTests = where => Object.entries(where ?? {}).map(([key, codes]) => [key, new Set(codes)])

// Total respondents matching the filters
export function matchedCount(data, where) {
  assertCrosstab(data)
  const keep = keepRow(toTests(where))
  return data.rows.reduce((sum, row) => sum + (keep(row) ? row.count : 0), 0)
}

// Counts for ONE variable (used for a plain bar chart, and by the tests)
export function summarize(data, labels, view) {
  assertCrosstab(data)
  const { by, where = {} } = view
  const spec = labels[by]
  if (!spec) throw new Error(`summarize: no labels for "${by}"`)

  const keep = keepRow(toTests(where))
  const counts = new Map()
  let matched = 0
  for (const row of data.rows) {
    if (!keep(row)) continue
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
  const { order, where = {}, sort = "label" } = view
  for (const key of order) {
    if (!labels[key]) throw new Error(`partitionTree: no labels for "${key}"`)
  }
  assertCrosstab(data)
  assertLabeled(data.rows, labels, order)
  const rows = data.rows.filter(keepRow(toTests(where)))

  function split(rows, depth) {
    if (depth === order.length) return undefined
    const key = order[depth]
    const groups = new Map()
    for (const row of rows) {
      if (!groups.has(row[key])) groups.set(row[key], [])
      groups.get(row[key]).push(row)
    }
    const nodes = labels[key].categories
      .map(({ code, label }) => {
        const group = groups.get(code) ?? []
        return {
          key, title: labels[key].title, code, label,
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

  const children = split(rows, 0)
  return { count: children.reduce((sum, n) => sum + n.count, 0), children }
}
