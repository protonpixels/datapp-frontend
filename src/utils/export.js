// Serialize a dataset's columns + rows to delimited text and trigger a download.

// Quote a CSV field when it contains the delimiter, quotes, or newlines.
function csvCell(value, delimiter) {
  const s = value == null ? '' : String(value)
  if (s.includes('"') || s.includes('\n') || s.includes('\r') || s.includes(delimiter)) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}

// TSV: tabs can't appear inside a field, so strip/replace them and newlines.
function tsvCell(value) {
  const s = value == null ? '' : String(value)
  return s.replace(/\t/g, '    ').replace(/\r?\n/g, ' ')
}

export function serialize(dataset, format) {
  const { columns, rows } = dataset
  const isTsv = format === 'tsv'
  const delimiter = isTsv ? '\t' : ','
  const cell = isTsv ? tsvCell : (v) => csvCell(v, delimiter)

  const header = columns.map((c) => cell(c.name)).join(delimiter)
  const body = rows.map((row) =>
    columns.map((c) => cell(row.values[c.id])).join(delimiter),
  )
  return [header, ...body].join('\r\n')
}

export function exportDataset(dataset, format) {
  const text = serialize(dataset, format)
  const mime = format === 'tsv' ? 'text/tab-separated-values' : 'text/csv'
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)

  const safeName = (dataset.name || 'dataset').replace(/[^\w.-]+/g, '_')
  const a = document.createElement('a')
  a.href = url
  a.download = `${safeName}.${format}`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
