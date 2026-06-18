<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { useDatasetsStore } from '@/stores/datasets'
import {
  TYPE_LABELS,
  initialValueFor,
  postSubmitValueFor,
  validateValue,
  validateRow,
} from '@/utils/columns'

const props = defineProps({
  editingRowId: { type: String, default: null },
})
const emit = defineEmits(['done-editing'])

const store = useDatasetsStore()
const columns = computed(() => store.activeDataset?.columns ?? [])
const isEditing = computed(() => !!props.editingRowId)

// draft: { [columnId]: value }  /  touched: which fields the user changed
const draft = reactive({})
const touched = reactive({})

function resetDraftToInitial() {
  for (const key of Object.keys(draft)) delete draft[key]
  for (const key of Object.keys(touched)) delete touched[key]
  for (const col of columns.value) draft[col.id] = initialValueFor(col)
}

function loadRowIntoDraft(rowId) {
  const row = store.activeDataset?.rows.find((r) => r.id === rowId)
  if (!row) return
  for (const key of Object.keys(draft)) delete draft[key]
  for (const key of Object.keys(touched)) delete touched[key]
  for (const col of columns.value) draft[col.id] = row.values[col.id] ?? initialValueFor(col)
}

// Keep the draft in sync as columns are added/removed.
watch(
  columns,
  (cols) => {
    for (const col of cols) {
      if (!(col.id in draft)) draft[col.id] = initialValueFor(col)
    }
    for (const key of Object.keys(draft)) {
      if (!cols.some((c) => c.id === key)) delete draft[key]
    }
  },
  { immediate: true, deep: true },
)

// React to entering / leaving edit mode.
watch(
  () => props.editingRowId,
  (id) => (id ? loadRowIntoDraft(id) : resetDraftToInitial()),
)

// Per-field error shown only after the field is touched.
const errors = computed(() => {
  const out = {}
  for (const col of columns.value) {
    if (!touched[col.id]) continue
    const err = validateValue(col, draft[col.id])
    if (err) out[col.id] = err
  }
  return out
})

const allErrors = computed(() => validateRow(columns.value, draft))
const canSubmit = computed(() => columns.value.length > 0 && Object.keys(allErrors.value).length === 0)

function markTouched(id) {
  touched[id] = true
}

function submit() {
  // Touch everything so errors surface, then bail if invalid.
  for (const col of columns.value) touched[col.id] = true
  if (Object.keys(allErrors.value).length) return

  const values = {}
  for (const col of columns.value) values[col.id] = draft[col.id]

  if (isEditing.value) {
    store.updateRow(props.editingRowId, values)
    emit('done-editing')
    return
  }

  store.addRow(values)

  // Apply the post-submit rule per column (category sticks or resets).
  for (const col of columns.value) {
    draft[col.id] = postSubmitValueFor(col, draft[col.id])
    touched[col.id] = false
  }
}

function cancelEdit() {
  emit('done-editing')
}
</script>

<template>
  <div class="entry">
    <header class="entry__head">
      <h2 class="entry__title">{{ isEditing ? 'Edit entry' : 'New entry' }}</h2>
      <span v-if="isEditing" class="entry__pill">editing</span>
    </header>

    <div v-if="columns.length" class="entry__body">
      <div v-for="col in columns" :key="col.id" class="field entry__field">
        <label class="field__label entry__label">
          {{ col.name }}
          <span class="type-badge" :class="`type-badge--${col.type}`">{{ TYPE_LABELS[col.type] }}</span>
        </label>

        <!-- Integer / Float -->
        <input
          v-if="col.type === 'integer' || col.type === 'float'"
          v-model="draft[col.id]"
          type="number"
          :step="col.type === 'integer' ? 1 : 'any'"
          :min="col.min ?? undefined"
          :max="col.max ?? undefined"
          class="input input--data"
          :class="{ 'is-invalid': errors[col.id] }"
          :placeholder="col.type === 'integer' ? '0' : '0.0'"
          @input="markTouched(col.id)"
        />

        <!-- Text -->
        <textarea
          v-else-if="col.type === 'text'"
          v-model="draft[col.id]"
          class="textarea"
          :class="{ 'is-invalid': errors[col.id] }"
          :maxlength="col.maxLength ?? undefined"
          placeholder="Type or paste text…"
          @input="markTouched(col.id)"
        />

        <!-- Category -->
        <select
          v-else-if="col.type === 'category'"
          v-model="draft[col.id]"
          class="select"
          :class="{ 'is-invalid': errors[col.id] }"
          @change="markTouched(col.id)"
        >
          <option value="">{{ col.required ? '— select —' : '— none —' }}</option>
          <option v-for="opt in col.options" :key="opt" :value="opt">{{ opt }}</option>
        </select>

        <p v-if="errors[col.id]" class="field__error">{{ errors[col.id] }}</p>
        <p
          v-else-if="col.type === 'text' && col.maxLength != null"
          class="field__hint entry__counter"
        >
          {{ (draft[col.id] || '').length }} / {{ col.maxLength }}
        </p>
      </div>
    </div>

    <div v-else class="empty">
      <p class="empty__title">Nothing to enter yet</p>
      <p class="empty__hint">Add a column from the left panel and its input will appear here.</p>
    </div>

    <footer v-if="columns.length" class="entry__foot">
      <button v-if="isEditing" class="btn btn--ghost" @click="cancelEdit">Cancel</button>
      <button class="btn btn--primary btn--block" :disabled="!canSubmit" @click="submit">
        {{ isEditing ? 'Save changes' : 'Add entry' }}
      </button>
    </footer>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;
@use '@/styles/mixins' as *;

.entry { display: flex; flex-direction: column; height: 100%; }

.entry__head {
  display: flex;
  align-items: center;
  gap: $sp-2;
  padding: $sp-4;
  border-bottom: 1px solid $line;
}
.entry__title { font-size: $fs-md; }
.entry__pill {
  font-family: $font-data;
  font-size: $fs-xs;
  font-weight: 600;
  color: $accent-dark;
  background: $accent-soft;
  border-radius: 99px;
  padding: 2px 8px;
}

.entry__body {
  flex: 1;
  overflow-y: auto;
  padding: $sp-4;
  display: flex;
  flex-direction: column;
  gap: $sp-4;
  @include scroll;
}

.entry__label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $sp-2;
  text-transform: none;
  font-size: $fs-sm;
  letter-spacing: 0;
  color: $text;
}
.entry__counter { text-align: right; font-family: $font-data; }

.entry__foot {
  display: flex;
  gap: $sp-2;
  padding: $sp-4;
  border-top: 1px solid $line;
  background: $panel;
}
</style>
