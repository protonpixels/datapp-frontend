<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useDatasetsStore } from '@/stores/datasets'
import { exportDataset } from '@/utils/export'
import ColumnManager from '@/components/ColumnManager.vue'
import DataTable from '@/components/DataTable.vue'
import DataEntryForm from '@/components/DataEntryForm.vue'

const props = defineProps({ id: { type: String, required: true } })

const router = useRouter()
const store = useDatasetsStore()
const dataset = computed(() => store.activeDataset)

const leftCollapsed = ref(false)
const rightCollapsed = ref(false)
const rightExpanded = ref(false)
const editingRowId = ref(null)

onMounted(() => {
  const exists = store.datasets.some((d) => d.id === props.id)
  if (!exists) {
    router.replace({ name: 'datasets' })
    return
  }
  store.openDataset(props.id)
})

watch(
  () => props.id,
  (id) => store.openDataset(id),
)

function onEditRow(rowId) {
  editingRowId.value = rowId
  rightCollapsed.value = false
}
function doneEditing() {
  editingRowId.value = null
}

function exportAs(format) {
  if (dataset.value) exportDataset(dataset.value, format)
}
</script>

<template>
  <div v-if="dataset" class="view">
    <!-- Top bar -->
    <header class="topbar">
      <div class="topbar__left">
        <button class="btn btn--ghost-light btn--sm" @click="router.push({ name: 'datasets' })">
          ‹ Datasets
        </button>
        <h1 class="topbar__name" :title="dataset.name">{{ dataset.name }}</h1>
      </div>
      <div class="topbar__right">
        <button class="btn btn--ghost-light btn--sm" @click="exportAs('csv')">Export CSV</button>
        <button class="btn btn--ghost-light btn--sm" @click="exportAs('tsv')">Export TSV</button>
      </div>
    </header>

    <div class="workspace">
      <!-- LEFT: column manager (collapsible) -->
      <aside class="aside aside--left" :class="{ 'is-collapsed': leftCollapsed }">
        <button
          class="aside__toggle aside__toggle--left"
          :title="leftCollapsed ? 'Show columns' : 'Hide columns'"
          @click="leftCollapsed = !leftCollapsed"
        >
          {{ leftCollapsed ? '›' : '‹' }}
          <span v-if="leftCollapsed" class="aside__toggle-label">Columns</span>
        </button>
        <div v-show="!leftCollapsed" class="aside__inner">
          <ColumnManager />
        </div>
      </aside>

      <!-- CENTER: data table -->
      <main class="center">
        <DataTable :editing-row-id="editingRowId" @edit-row="onEditRow" />
      </main>

      <!-- RIGHT: data entry (expandable) -->
      <aside
        class="aside aside--right"
        :class="{ 'is-collapsed': rightCollapsed, 'is-expanded': rightExpanded }"
      >
        <div class="aside__railbtns">
          <button
            class="aside__toggle aside__toggle--right"
            :title="rightCollapsed ? 'Show entry panel' : 'Hide entry panel'"
            @click="rightCollapsed = !rightCollapsed"
          >
            {{ rightCollapsed ? '‹' : '›' }}
            <span v-if="rightCollapsed" class="aside__toggle-label">Entry</span>
          </button>
          <button
            v-if="!rightCollapsed"
            class="aside__expand"
            :title="rightExpanded ? 'Shrink panel' : 'Expand panel'"
            @click="rightExpanded = !rightExpanded"
          >
            {{ rightExpanded ? '⇥' : '⇤' }}
          </button>
        </div>
        <div v-show="!rightCollapsed" class="aside__inner">
          <DataEntryForm :editing-row-id="editingRowId" @done-editing="doneEditing" />
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;
@use '@/styles/mixins' as *;

.view { display: flex; flex-direction: column; height: 100%; background: $paper; }

// ── Top bar ───────────────────────────────────────────────
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $sp-4;
  padding: 0 $sp-4;
  height: 56px;
  background: $ink;
  color: $text-on-ink;
  flex-shrink: 0;
  &__left, &__right { display: flex; align-items: center; gap: $sp-3; min-width: 0; }
  &__name {
    font-size: $fs-md;
    font-weight: 650;
    color: $text-on-ink;
    @include truncate;
    max-width: 42vw;
  }
}

// ── Workspace ─────────────────────────────────────────────
.workspace { flex: 1; display: flex; min-height: 0; }

.center { flex: 1; min-width: 0; display: flex; padding-top: $sp-2; }

.aside {
  position: relative;
  flex-shrink: 0;
  display: flex;
  transition: width 0.22s $ease;
  &__inner { flex: 1; min-width: 0; overflow: hidden; }
}

// Left aside lives on charcoal chrome.
.aside--left {
  width: 300px;
  background: $ink;
  border-right: 1px solid $ink-3;
  &.is-collapsed { width: 36px; }
}

// Right aside is a light panel.
.aside--right {
  width: 348px;
  background: $panel;
  border-left: 1px solid $line;
  &.is-collapsed { width: 36px; }
  &.is-expanded { width: 520px; }
}

// Collapse / expand controls
.aside__toggle {
  position: absolute;
  top: $sp-3;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid $ink-3;
  background: $ink-2;
  color: $text-on-ink;
  border-radius: $radius-sm;
  padding: 4px 7px;
  font-size: $fs-sm;
  font-weight: 700;
  &-label { font-size: $fs-xs; font-weight: 600; }
}
.aside__toggle--left { right: -14px; }
.aside--left.is-collapsed .aside__toggle--left {
  right: auto;
  left: 4px;
  writing-mode: vertical-rl;
  padding: 8px 5px;
}

.aside__railbtns { position: absolute; top: $sp-3; left: -14px; z-index: 3; display: flex; flex-direction: column; gap: $sp-2; }
.aside__toggle--right { position: static; }
.aside--right .aside__toggle {
  border-color: $line-strong;
  background: $panel;
  color: $text;
}
.aside--right.is-collapsed .aside__railbtns {
  left: auto;
  right: 4px;
}
.aside--right.is-collapsed .aside__toggle--right {
  writing-mode: vertical-rl;
  padding: 8px 5px;
}
.aside__expand {
  border: 1px solid $line-strong;
  background: $panel;
  color: $text-soft;
  border-radius: $radius-sm;
  padding: 4px 7px;
  font-size: $fs-sm;
  &:hover { color: $text; }
}

@media (max-width: 900px) {
  .aside--left { width: 240px; &.is-collapsed { width: 32px; } }
  .aside--right { width: 300px; &.is-expanded { width: 360px; } }
}
</style>
