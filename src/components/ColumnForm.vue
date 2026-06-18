<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { COLUMN_TYPES } from '@/utils/columns'

const props = defineProps({
  // Pass an existing column to edit; omit to add a new one.
  column: { type: Object, default: null },
})
const emit = defineEmits(['submit', 'cancel'])

const isEdit = computed(() => !!props.column)

// Local working copy so we don't mutate the store until "save".
const form = reactive({
  name: '',
  type: 'text',
  min: null,
  max: null,
  minLength: null,
  maxLength: null,
  options: [],
  required: false,
  default: null,
})

function load(col) {
  form.name = col?.name ?? ''
  form.type = col?.type ?? 'text'
  form.min = col?.min ?? null
  form.max = col?.max ?? null
  form.minLength = col?.minLength ?? null
  form.maxLength = col?.maxLength ?? null
  form.options = col?.options ? [...col.options] : []
  form.required = col?.required ?? false
  form.default = col?.default ?? null
}
load(props.column)
watch(() => props.column, load)

// When the type changes on a NEW column, reset type-specific config.
watch(
  () => form.type,
  () => {
    if (isEdit.value) return
    form.min = form.max = form.minLength = form.maxLength = null
    form.options = []
    form.required = false
    form.default = null
  },
)

// ── Category options editor ─────────────────────────────
const newOption = ref('')
function addOption() {
  const v = newOption.value.trim()
  if (!v || form.options.includes(v)) {
    newOption.value = ''
    return
  }
  form.options.push(v)
  newOption.value = ''
}
function removeOption(opt) {
  form.options = form.options.filter((o) => o !== opt)
  if (form.default === opt) form.default = null
}

// ── Validation of the column definition itself ──────────
const nameError = computed(() => (form.name.trim() ? '' : 'Name is required'))
const canSubmit = computed(() => !nameError.value)

function num(v) {
  return v === '' || v == null ? null : Number(v)
}

function submit() {
  if (!canSubmit.value) return
  const base = { name: form.name.trim(), type: form.type }
  let config = {}
  if (form.type === 'integer' || form.type === 'float') {
    config = { min: num(form.min), max: num(form.max) }
  } else if (form.type === 'text') {
    config = { minLength: num(form.minLength), maxLength: num(form.maxLength) }
  } else if (form.type === 'category') {
    config = {
      options: [...form.options],
      required: form.required,
      default: form.default || null,
    }
  }
  emit('submit', { ...base, ...config })
}
</script>

<template>
  <form class="cform" @submit.prevent="submit">
    <div class="field">
      <label class="field__label">Column name</label>
      <input
        v-model="form.name"
        class="input"
        :class="{ 'is-invalid': nameError && form.name !== '' }"
        placeholder="e.g. Age, Notes, Status"
        autofocus
      />
    </div>

    <div class="field">
      <label class="field__label">Type</label>
      <select v-model="form.type" class="select">
        <option v-for="t in COLUMN_TYPES" :key="t.value" :value="t.value">{{ t.label }}</option>
      </select>
    </div>

    <!-- Integer / Float: optional min & max -->
    <div v-if="form.type === 'integer' || form.type === 'float'" class="row2">
      <div class="field">
        <label class="field__label">Min (optional)</label>
        <input v-model="form.min" type="number" :step="form.type === 'integer' ? 1 : 'any'" class="input input--data" />
      </div>
      <div class="field">
        <label class="field__label">Max (optional)</label>
        <input v-model="form.max" type="number" :step="form.type === 'integer' ? 1 : 'any'" class="input input--data" />
      </div>
    </div>

    <!-- Text: optional min & max length -->
    <div v-if="form.type === 'text'" class="row2">
      <div class="field">
        <label class="field__label">Min length</label>
        <input v-model="form.minLength" type="number" min="0" class="input input--data" />
      </div>
      <div class="field">
        <label class="field__label">Max length</label>
        <input v-model="form.maxLength" type="number" min="0" class="input input--data" />
      </div>
    </div>

    <!-- Category: items, required, default -->
    <template v-if="form.type === 'category'">
      <div class="field">
        <label class="field__label">Categories</label>
        <div class="opt-add">
          <input
            v-model="newOption"
            class="input"
            placeholder="Add a category…"
            @keydown.enter.prevent="addOption"
          />
          <button type="button" class="btn btn--ghost btn--sm" @click="addOption">Add</button>
        </div>
        <ul v-if="form.options.length" class="opt-list">
          <li v-for="opt in form.options" :key="opt" class="opt">
            <span class="opt__name">{{ opt }}</span>
            <button type="button" class="opt__rm" title="Remove" @click="removeOption(opt)">×</button>
          </li>
        </ul>
        <p v-else class="field__hint">No categories yet — add at least one.</p>
      </div>

      <label class="checkbox">
        <input v-model="form.required" type="checkbox" />
        Required (an entry must pick a category)
      </label>

      <div class="field">
        <label class="field__label">Default category (optional)</label>
        <select v-model="form.default" class="select">
          <option :value="null">— none (value sticks between entries) —</option>
          <option v-for="opt in form.options" :key="opt" :value="opt">{{ opt }}</option>
        </select>
        <p class="field__hint">
          With a default, the field resets to it after each entry. Without one, your last pick stays.
        </p>
      </div>
    </template>

    <div class="cform__actions">
      <button type="button" class="btn btn--ghost" @click="emit('cancel')">Cancel</button>
      <button type="submit" class="btn btn--primary" :disabled="!canSubmit">
        {{ isEdit ? 'Save column' : 'Add column' }}
      </button>
    </div>
  </form>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.cform { display: flex; flex-direction: column; gap: $sp-4; }
.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: $sp-3; }

.opt-add { display: flex; gap: $sp-2; }
.opt-list {
  list-style: none;
  margin: $sp-2 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: $sp-2;
}
.opt {
  display: inline-flex;
  align-items: center;
  gap: $sp-1;
  background: $accent-soft;
  color: $accent-dark;
  border-radius: 99px;
  padding: 3px 4px 3px 10px;
  font-size: $fs-sm;
  font-weight: 600;
  &__rm {
    border: none;
    background: rgba($accent-dark, 0.18);
    color: $accent-dark;
    width: 18px; height: 18px;
    border-radius: 50%;
    line-height: 1;
    font-size: 14px;
    display: grid;
    place-items: center;
  }
}
.cform__actions { display: flex; justify-content: flex-end; gap: $sp-2; }
</style>
