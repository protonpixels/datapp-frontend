// Central definition of the four column types and their validation rules.
// Keeping this in one place means the manager, the table, and the entry
// form all agree on what each type means.

export const COLUMN_TYPES = [
  { value: 'integer', label: 'Integer' },
  { value: 'float', label: 'Float' },
  { value: 'text', label: 'Text' },
  { value: 'category', label: 'Category' },
]

export const TYPE_LABELS = Object.fromEntries(
  COLUMN_TYPES.map((t) => [t.value, t.label]),
)

// A fresh column of the given type, with type-specific config slots.
export function makeColumn(name, type) {
  const base = { id: crypto.randomUUID(), name: name.trim(), type }
  switch (type) {
    case 'integer':
    case 'float':
      return { ...base, min: null, max: null }
    case 'text':
      return { ...base, minLength: null, maxLength: null }
    case 'category':
      return { ...base, options: [], required: false, default: null }
    default:
      return base
  }
}

// The value a freshly-started entry should hold for a column.
// Category honours its default; everything else starts blank.
export function initialValueFor(column) {
  if (column.type === 'category') return column.default ?? ''
  return ''
}

// What a column's field should become AFTER an entry is added.
// Category resets to its default if one is set, otherwise the last value
// "sticks". All other types clear so you can type the next value fresh.
export function postSubmitValueFor(column, currentValue) {
  if (column.type === 'category') {
    return column.default != null && column.default !== '' ? column.default : currentValue
  }
  return ''
}

// Validate a single value against its column. Returns an error string or null.
export function validateValue(column, rawValue) {
  const value = rawValue == null ? '' : String(rawValue).trim()

  if (column.type === 'integer' || column.type === 'float') {
    if (value === '') return null // numbers are optional unless you add your own rule
    const num = Number(value)
    if (Number.isNaN(num)) return 'Must be a number'
    if (column.type === 'integer' && !Number.isInteger(num)) return 'Must be a whole number'
    if (column.min != null && num < column.min) return `Must be ≥ ${column.min}`
    if (column.max != null && num > column.max) return `Must be ≤ ${column.max}`
    return null
  }

  if (column.type === 'text') {
    if (column.minLength != null && value.length < column.minLength)
      return `At least ${column.minLength} characters`
    if (column.maxLength != null && value.length > column.maxLength)
      return `At most ${column.maxLength} characters`
    return null
  }

  if (column.type === 'category') {
    if (column.required && value === '') return 'Required'
    if (value !== '' && column.options.length && !column.options.includes(value))
      return 'Not an allowed option'
    return null
  }

  return null
}

// Validate a whole draft row. Returns a map of columnId -> error (only errors).
export function validateRow(columns, draft) {
  const errors = {}
  for (const col of columns) {
    const err = validateValue(col, draft[col.id])
    if (err) errors[col.id] = err
  }
  return errors
}
