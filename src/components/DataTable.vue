<script setup>
import { ref, computed } from "vue";
import { useDatasetsStore } from "@/stores/datasets";
import ConfirmDialog from "./ConfirmDialog.vue";

const props = defineProps({
  editingRowId: { type: String, default: null },
});
const emit = defineEmits(["edit-row"]);

const store = useDatasetsStore();
const dataset = computed(() => store.activeDataset);
const columns = computed(() => dataset.value?.columns ?? []);
const rows = computed(() => dataset.value?.rows ?? []);

const pendingDelete = ref(null);
function confirmDelete() {
  if (pendingDelete.value) store.removeRow(pendingDelete.value);
  pendingDelete.value = null;
}

function display(value) {
  return value === "" || value == null ? "—" : value;
}
</script>

<template>
  <div class="table-wrap">
    <div class="table-bar">
      <span class="table-bar__count">
        {{ rows.length }} {{ rows.length === 1 ? "entry" : "entries" }} ·
        {{ columns.length }} {{ columns.length === 1 ? "column" : "columns" }}
      </span>
    </div>

    <div v-if="columns.length" class="scroller">
      <table class="dtable">
        <thead>
          <tr>
            <th class="dtable__idx">#</th>
            <th
              v-for="col in columns"
              :key="col.id"
              :style="{ '--c': `var(--type-${col.type})` }"
            >
              <span class="th-name">{{ col.name }}</span>
            </th>
            <th class="dtable__rowactions" aria-label="Row actions"></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in rows"
            :key="row.id"
            :class="{ 'is-editing': row.id === editingRowId }"
          >
            <td class="dtable__idx">{{ i + 1 }}</td>
            <td v-for="col in columns" :key="col.id" class="dtable__cell">
              <span
                :class="{
                  faint:
                    row.values[col.id] === '' || row.values[col.id] == null,
                }"
              >
                {{ display(row.values[col.id]) }}
              </span>
            </td>
            <td class="dtable__rowactions">
              <button
                class="rowbtn"
                title="Edit entry"
                @click="emit('edit-row', row.id)"
              >
                Edit
              </button>
              <button
                class="rowbtn rowbtn--danger"
                title="Delete entry"
                @click="pendingDelete = row.id"
              >
                Delete
              </button>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td :colspan="columns.length + 2" class="dtable__empty">
              No entries yet. Use the panel on the right to add your first one.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty">
      <p class="empty__title">No columns defined</p>
      <p class="empty__hint">
        Add columns from the left panel, then your table will appear here.
      </p>
    </div>

    <ConfirmDialog
      :open="!!pendingDelete"
      title="Delete this entry?"
      message="This row will be permanently removed from the dataset."
      confirm-label="Delete entry"
      danger
      @confirm="confirmDelete"
      @cancel="pendingDelete = null"
    />
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/variables" as *;
@use "@/styles/mixins" as *;

.table-wrap {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
}

.table-bar {
  display: flex;
  align-items: center;
  padding: $sp-3 $sp-4;
  &__count {
    font-family: $font-data;
    font-size: $fs-xs;
    color: $text-soft;
    letter-spacing: 0.02em;
  }
}

.scroller {
  flex: 1;
  overflow: auto;
  margin: 0 $sp-4 $sp-4;
  @include card;
  @include scroll;
}

.dtable {
  width: 100%;
  border-collapse: collapse;
  font-size: $fs-sm;

  thead th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: $panel;
    text-align: left;
    padding: $sp-3;
    font-weight: 600;
    white-space: nowrap;
    border-bottom: 2px solid var(--c, #{$line-strong});
    box-shadow: inset 0 -1px 0 $line;
  }
  .th-name {
    color: $text;
  }

  tbody td {
    padding: $sp-2 $sp-3;
    border-bottom: 1px solid $line;
    font-family: $font-data;
    color: $text;
    vertical-align: top;
    max-width: 280px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  tbody tr:hover {
    background: rgba($accent, 0.05);
  }
  tbody tr.is-editing {
    background: rgba($accent, 0.12);
    box-shadow: inset 3px 0 0 $accent;
  }

  .faint {
    color: $text-faint;
  }

  &__idx {
    width: 44px;
    text-align: right !important;
    color: $text-faint !important;
    font-variant-numeric: tabular-nums;
  }
  &__rowactions {
    width: 1%;
    white-space: nowrap;
    text-align: right;
  }
  &__empty {
    text-align: center !important;
    color: $text-soft;
    font-family: $font-ui !important;
    padding: $sp-6 !important;
  }
}

.rowbtn {
  border: 1px solid $line-strong;
  background: $panel;
  color: $text-soft;
  font-size: $fs-xs;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: $radius-sm;
  margin-left: 4px;
  &:hover {
    background: $paper;
    color: $text;
  }
  &--danger:hover {
    background: $danger-soft;
    color: $danger;
    border-color: transparent;
  }
}
</style>
