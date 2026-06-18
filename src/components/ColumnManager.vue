<script setup>
import { ref, computed } from "vue";
import { useDatasetsStore } from "@/stores/datasets";
import { TYPE_LABELS } from "@/utils/columns";
import ColumnForm from "./ColumnForm.vue";
import ConfirmDialog from "./ConfirmDialog.vue";

const store = useDatasetsStore();
const columns = computed(() => store.activeDataset?.columns ?? []);

// view: 'list' | 'add' | 'edit'
const view = ref("list");
const editingId = ref(null);
const editingColumn = computed(
  () => columns.value.find((c) => c.id === editingId.value) || null,
);

function startAdd() {
  editingId.value = null;
  view.value = "add";
}
function startEdit(id) {
  editingId.value = id;
  view.value = "edit";
}
function backToList() {
  view.value = "list";
  editingId.value = null;
}

function onSubmit(payload) {
  const { name, type, ...config } = payload;
  if (view.value === "add") {
    store.addColumn(name, type, config);
  } else if (view.value === "edit" && editingId.value) {
    store.updateColumn(editingId.value, { name, type, ...config });
  }
  backToList();
}

// ── Remove with confirmation ────────────────────────────
const pendingDelete = ref(null);
const pendingName = computed(
  () => columns.value.find((c) => c.id === pendingDelete.value)?.name ?? "",
);
function confirmRemove() {
  if (pendingDelete.value) store.removeColumn(pendingDelete.value);
  pendingDelete.value = null;
}

// Short human summary of a column's constraints.
function summary(col) {
  if (col.type === "integer" || col.type === "float") {
    const parts = [];
    if (col.min != null) parts.push(`min ${col.min}`);
    if (col.max != null) parts.push(`max ${col.max}`);
    return parts.join(" · ") || "no range";
  }
  if (col.type === "text") {
    const parts = [];
    if (col.minLength != null) parts.push(`≥${col.minLength}`);
    if (col.maxLength != null) parts.push(`≤${col.maxLength}`);
    return parts.length ? `${parts.join(" · ")} chars` : "any length";
  }
  if (col.type === "category") {
    const bits = [
      `${col.options.length} option${col.options.length === 1 ? "" : "s"}`,
    ];
    if (col.required) bits.push("required");
    if (col.default) bits.push(`default: ${col.default}`);
    return bits.join(" · ");
  }
  return "";
}
</script>

<template>
  <div class="manager">
    <header class="manager__head">
      <h2 class="manager__title">Columns</h2>
      <button
        v-if="view === 'list'"
        class="btn btn--primary btn--sm"
        @click="startAdd"
      >
        + Add
      </button>
    </header>

    <!-- List of columns -->
    <div v-if="view === 'list'" class="manager__body">
      <ul v-if="columns.length" class="col-list">
        <li v-for="col in columns" :key="col.id" class="col">
          <div class="col__main">
            <span class="col__name" :title="col.name">{{ col.name }}</span>
            <span class="type-badge" :class="`type-badge--${col.type}`">{{
              TYPE_LABELS[col.type]
            }}</span>
          </div>
          <p class="col__summary">{{ summary(col) }}</p>
          <div class="col__actions">
            <button class="btn btn--ghost btn--sm" @click="startEdit(col.id)">
              Edit
            </button>
            <button
              class="btn btn--danger-soft btn--sm"
              @click="pendingDelete = col.id"
            >
              Remove
            </button>
          </div>
        </li>
      </ul>
      <div v-else class="empty">
        <p class="empty__title">No columns yet</p>
        <p class="empty__hint">
          Add a column to define what each entry should capture.
        </p>
        <button class="btn btn--primary btn--sm" @click="startAdd">
          + Add column
        </button>
      </div>
    </div>

    <!-- Add / edit form -->
    <div v-else class="manager__body">
      <button class="back" @click="backToList">‹ Back to columns</button>
      <ColumnForm
        :column="view === 'edit' ? editingColumn : null"
        @submit="onSubmit"
        @cancel="backToList"
      />
    </div>

    <ConfirmDialog
      :open="!!pendingDelete"
      title="Remove this column?"
      :message="`“${pendingName}” and all of its values in every entry will be permanently deleted. This can’t be undone.`"
      confirm-label="Remove column"
      danger
      @confirm="confirmRemove"
      @cancel="pendingDelete = null"
    />
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/variables" as *;
@use "@/styles/mixins" as *;

.manager {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.manager__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $sp-4;
  border-bottom: 1px solid $ink-3;
}
.manager__title {
  font-size: $fs-md;
  color: $text-on-ink;
  letter-spacing: 0.02em;
}

.manager__body {
  flex: 1;
  overflow-y: auto;
  padding: $sp-4;
  @include scroll;
}

.col-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: $sp-3;
}
.col {
  background: $ink-2;
  border: 1px solid $ink-3;
  border-radius: $radius;
  padding: $sp-3;
  &__main {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $sp-2;
  }
  &__name {
    font-weight: 600;
    color: $text-on-ink;
    @include truncate;
  }
  &__summary {
    margin-top: 5px;
    font-size: $fs-xs;
    font-family: $font-data;
    color: $text-on-ink-soft;
  }
  &__actions {
    display: flex;
    gap: $sp-2;
    margin-top: $sp-3;
  }
}

// The manager sits on charcoal chrome — make the empty state legible there.
.manager__body .empty {
  color: $text-on-ink-soft;
}
.manager__body .empty__title {
  color: $text-on-ink;
}

.back {
  border: none;
  background: none;
  color: $text-on-ink-soft;
  font-size: $fs-sm;
  font-weight: 600;
  padding: 0 0 $sp-3;
  &:hover {
    color: $text-on-ink;
  }
}
.btn--ghost {
  color: #fff !important;
}
// Form controls inside the dark aside need a light surface to read well.
.manager__body :deep(.cform) {
  color: $text-on-ink;
}
.manager__body :deep(.field__label) {
  color: $text-on-ink-soft;
}
.manager__body :deep(.field__hint) {
  color: rgba($text-on-ink-soft, 0.8);
}
.manager__body :deep(.checkbox) {
  color: $text-on-ink;
}
</style>
