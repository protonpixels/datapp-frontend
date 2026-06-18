# Data Entry Tool

A configurable data-entry app built with **Vite + Vue 3 + Sass + Pinia + Vue Router**. Define your own columns, type entries through a guided panel, and export to **CSV** or **TSV**.

## Run it

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## What's here

**Two views (Vue Router, hash history):**

- **Datasets** (`/`) — create, search, open, rename (inline), and delete datasets. Delete asks for confirmation.
- **Data entry** (`/dataset/:id`) — the three-pane workspace:
  - **Left aside (collapsible):** the column manager — add / edit / remove columns. Removing a column shows an "are you sure?" dialog.
  - **Center:** a table of every entry, with type-colored headers; edit or delete any row.
  - **Right aside (collapsible + expandable):** the data-entry form — one input per column, live validation, **Add entry** (or **Save changes** when editing a row).

**Column types** (defined in `src/utils/columns.js`):

| Type | Options | Input |
| --- | --- | --- |
| Integer | optional min / max | number field |
| Float | optional min / max | number field |
| Text | optional min / max length | textarea with live counter |
| Category | items, required flag, optional default | dropdown |

**Category default vs. "sticky":** if a category column has a default, the field resets to that default after each entry; if it has no default, your last selection stays for the next entry. (Integer / float / text fields clear after each entry — tweak `postSubmitValueFor` in `src/utils/columns.js` to change this.)

## Persistence

State lives in a Pinia store (`src/stores/datasets.js`) and is persisted with `pinia-plugin-persistedstate`, so your datasets, columns, and entries survive a page refresh and browser restart.

### About SQLite

You asked for SQLite if possible. Worth being upfront: a pure front-end Vite app has no direct access to a native SQLite file — the browser sandbox doesn't allow it. There are two real paths:

1. **`sql.js` (SQLite compiled to WebAssembly)** — runs an actual SQLite database fully in the browser. You'd keep the Pinia store as the working state and use sql.js to read/write a `.sqlite` file for import/export. This is the closest to "real SQLite" without a server.
2. **A backend** (Node + `better-sqlite3`, or a small API) — the app talks to a server that owns the `.sqlite` file. This gives you true on-disk SQLite but adds a server to run.

This build ships with localStorage persistence (reliable, zero-config, no WASM to load) plus CSV/TSV export, which covers the save-and-export need. The store is deliberately a thin data layer, so swapping in a sql.js adapter later is a contained change. Tell me which path you want and I'll wire it in.

## Project layout

```
src/
├── main.js                  # app bootstrap (Pinia + persistence + router)
├── router/index.js          # routes
├── stores/datasets.js       # all dataset/column/row state + actions
├── utils/
│   ├── columns.js           # type definitions + validation + reset rules
│   └── export.js            # CSV/TSV serialization + download
├── components/
│   ├── ColumnManager.vue    # left aside
│   ├── ColumnForm.vue       # add/edit a column
│   ├── DataTable.vue        # center table
│   ├── DataEntryForm.vue    # right aside
│   └── ConfirmDialog.vue    # reusable confirm modal
├── views/
│   ├── DatasetsView.vue
│   └── DataEntryView.vue
└── styles/                  # _variables, _mixins, main.scss
```
"# datapp-frontend" 
