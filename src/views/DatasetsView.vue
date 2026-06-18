<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useDatasetsStore } from '@/stores/datasets'
import ConfirmDialog from '@/components/ConfirmDialog.vue'

const router = useRouter()
const store = useDatasetsStore()

const search = ref('')
const newName = ref('')

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = store.sortedByUpdated
  if (!q) return list
  return list.filter((d) => d.name.toLowerCase().includes(q))
})

function createDataset() {
  const id = store.createDataset(newName.value || 'Untitled dataset')
  newName.value = ''
  router.push({ name: 'entry', params: { id } })
}

function open(id) {
  router.push({ name: 'entry', params: { id } })
}

// ── Inline rename ───────────────────────────────────────
const renamingId = ref(null)
const renameValue = ref('')
const renameInput = ref(null)

async function startRename(d) {
  renamingId.value = d.id
  renameValue.value = d.name
  await nextTick()
  renameInput.value?.[0]?.focus()
  renameInput.value?.[0]?.select()
}
function commitRename(id) {
  if (renamingId.value !== id) return
  store.renameDataset(id, renameValue.value)
  renamingId.value = null
}

// ── Delete ──────────────────────────────────────────────
const pendingDelete = ref(null)
const pendingName = computed(
  () => store.datasets.find((d) => d.id === pendingDelete.value)?.name ?? '',
)
function confirmDelete() {
  if (pendingDelete.value) store.deleteDataset(pendingDelete.value)
  pendingDelete.value = null
}

function fmtDate(ts) {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
</script>

<template>
  <div class="page">
    <header class="masthead">
      <div class="masthead__inner">
        <p class="masthead__eyebrow">Data Entry Tool</p>
        <h1 class="masthead__title">Datasets</h1>
        <p class="masthead__sub">
          Define your own columns, type entries through a guided panel, and export to CSV or TSV.
        </p>
      </div>
    </header>

    <div class="bar">
      <div class="bar__search">
        <input v-model="search" class="input" type="search" placeholder="Search datasets…" />
      </div>
      <div class="bar__create">
        <input
          v-model="newName"
          class="input"
          placeholder="New dataset name"
          @keydown.enter="createDataset"
        />
        <button class="btn btn--primary" @click="createDataset">Create dataset</button>
      </div>
    </div>

    <div v-if="filtered.length" class="grid">
      <article v-for="d in filtered" :key="d.id" class="card">
        <div class="card__top">
          <input
            v-if="renamingId === d.id"
            ref="renameInput"
            v-model="renameValue"
            class="input card__rename"
            @keydown.enter="commitRename(d.id)"
            @keydown.escape="renamingId = null"
            @blur="commitRename(d.id)"
          />
          <button v-else class="card__name" @click="open(d.id)" :title="d.name">{{ d.name }}</button>
        </div>

        <dl class="card__stats">
          <div><dt>Columns</dt><dd>{{ d.columns.length }}</dd></div>
          <div><dt>Entries</dt><dd>{{ d.rows.length }}</dd></div>
          <div><dt>Updated</dt><dd>{{ fmtDate(d.updatedAt) }}</dd></div>
        </dl>

        <div class="card__actions">
          <button class="btn btn--primary btn--sm" @click="open(d.id)">Open</button>
          <button class="btn btn--ghost btn--sm" @click="startRename(d)">Rename</button>
          <button class="btn btn--danger-soft btn--sm" @click="pendingDelete = d.id">Delete</button>
        </div>
      </article>
    </div>

    <div v-else class="empty empty--page">
      <p class="empty__title">{{ search ? 'No matches' : 'No datasets yet' }}</p>
      <p class="empty__hint">
        {{ search ? 'Try a different search.' : 'Create your first dataset above to start entering data.' }}
      </p>
    </div>

    <ConfirmDialog
      :open="!!pendingDelete"
      title="Delete this dataset?"
      :message="`“${pendingName}”, including all of its columns and entries, will be permanently deleted.`"
      confirm-label="Delete dataset"
      danger
      @confirm="confirmDelete"
      @cancel="pendingDelete = null"
    />
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;
@use '@/styles/mixins' as *;

.page { min-height: 100%; padding-bottom: $sp-6; }

.masthead {
  background: $ink;
  color: $text-on-ink;
  padding: $sp-6 $sp-5;
  &__inner { max-width: 1100px; margin: 0 auto; }
  &__eyebrow {
    font-family: $font-data;
    font-size: $fs-xs;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: $accent;
    margin-bottom: $sp-2;
  }
  &__title { font-size: $fs-2xl; color: #fff; }
  &__sub { margin-top: $sp-2; color: $text-on-ink-soft; max-width: 56ch; }
}

.bar {
  max-width: 1100px;
  margin: $sp-5 auto 0;
  padding: 0 $sp-5;
  display: flex;
  gap: $sp-4;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  &__search { flex: 1; min-width: 200px; max-width: 340px; }
  &__create { display: flex; gap: $sp-2; flex: 1; min-width: 260px; max-width: 460px;
    .input { flex: 1; }
  }
}

.grid {
  max-width: 1100px;
  margin: $sp-5 auto 0;
  padding: 0 $sp-5;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(248px, 1fr));
  gap: $sp-4;
}

.card {
  @include card;
  padding: $sp-4;
  display: flex;
  flex-direction: column;
  gap: $sp-3;
  transition: box-shadow 0.16s $ease, transform 0.16s $ease, border-color 0.16s $ease;
  &:hover { box-shadow: $shadow; border-color: $line-strong; transform: translateY(-2px); }

  &__name {
    border: none;
    background: none;
    text-align: left;
    font-size: $fs-lg;
    font-weight: 650;
    color: $text;
    padding: 0;
    width: 100%;
    @include truncate;
    &:hover { color: $accent-dark; }
  }
  &__rename { font-size: $fs-md; font-weight: 600; }

  &__stats {
    display: flex;
    gap: $sp-4;
    margin: 0;
    dt { font-size: $fs-xs; color: $text-faint; text-transform: uppercase; letter-spacing: 0.04em; }
    dd { margin: 2px 0 0; font-family: $font-data; font-weight: 600; color: $text; }
  }

  &__actions { display: flex; gap: $sp-2; margin-top: auto; padding-top: $sp-2; }
}

.empty--page { max-width: 1100px; margin: $sp-6 auto 0; }
</style>
