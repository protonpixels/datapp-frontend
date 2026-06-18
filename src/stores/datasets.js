import { defineStore } from 'pinia'
import { makeColumn } from '@/utils/columns'

function now() {
  return Date.now()
}

// Shape of a dataset:
// { id, name, createdAt, updatedAt, columns: Column[], rows: Row[] }
// Row: { id, values: { [columnId]: string } }

export const useDatasetsStore = defineStore('datasets', {
  state: () => ({
    datasets: [],
    activeId: null,
  }),

  getters: {
    activeDataset(state) {
      return state.datasets.find((d) => d.id === state.activeId) || null
    },
    sortedByUpdated(state) {
      return [...state.datasets].sort((a, b) => b.updatedAt - a.updatedAt)
    },
  },

  actions: {
    _touch(dataset) {
      dataset.updatedAt = now()
    },
    _find(id) {
      return this.datasets.find((d) => d.id === id) || null
    },

    // ── Datasets ──────────────────────────────────────────
    createDataset(name = 'Untitled dataset') {
      const ts = now()
      const dataset = {
        id: crypto.randomUUID(),
        name: name.trim() || 'Untitled dataset',
        createdAt: ts,
        updatedAt: ts,
        columns: [],
        rows: [],
      }
      this.datasets.push(dataset)
      return dataset.id
    },
    deleteDataset(id) {
      this.datasets = this.datasets.filter((d) => d.id !== id)
      if (this.activeId === id) this.activeId = null
    },
    renameDataset(id, name) {
      const d = this._find(id)
      if (!d) return
      d.name = name.trim() || d.name
      this._touch(d)
    },
    openDataset(id) {
      this.activeId = id
    },

    // ── Columns ───────────────────────────────────────────
    addColumn(name, type, config = {}) {
      const d = this.activeDataset
      if (!d) return
      const column = { ...makeColumn(name, type), ...config }
      d.columns.push(column)
      // Back-fill existing rows with an empty cell for the new column.
      for (const row of d.rows) row.values[column.id] = ''
      this._touch(d)
      return column.id
    },
    updateColumn(columnId, patch) {
      const d = this.activeDataset
      if (!d) return
      const col = d.columns.find((c) => c.id === columnId)
      if (!col) return
      Object.assign(col, patch)
      this._touch(d)
    },
    removeColumn(columnId) {
      const d = this.activeDataset
      if (!d) return
      d.columns = d.columns.filter((c) => c.id !== columnId)
      for (const row of d.rows) delete row.values[columnId]
      this._touch(d)
    },
    reorderColumns(fromIndex, toIndex) {
      const d = this.activeDataset
      if (!d) return
      const [moved] = d.columns.splice(fromIndex, 1)
      d.columns.splice(toIndex, 0, moved)
      this._touch(d)
    },

    // ── Rows ──────────────────────────────────────────────
    addRow(values) {
      const d = this.activeDataset
      if (!d) return
      d.rows.push({ id: crypto.randomUUID(), values: { ...values } })
      this._touch(d)
    },
    updateRow(rowId, values) {
      const d = this.activeDataset
      if (!d) return
      const row = d.rows.find((r) => r.id === rowId)
      if (!row) return
      row.values = { ...values }
      this._touch(d)
    },
    removeRow(rowId) {
      const d = this.activeDataset
      if (!d) return
      d.rows = d.rows.filter((r) => r.id !== rowId)
      this._touch(d)
    },
    clearRows() {
      const d = this.activeDataset
      if (!d) return
      d.rows = []
      this._touch(d)
    },
  },

  // Persisted to localStorage so work survives a refresh.
  persist: true,
})
