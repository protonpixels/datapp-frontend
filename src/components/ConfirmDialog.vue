<script setup>
import { watch, onUnmounted } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: 'Are you sure?' },
  message: { type: String, default: '' },
  confirmLabel: { type: String, default: 'Confirm' },
  cancelLabel: { type: String, default: 'Cancel' },
  danger: { type: Boolean, default: false },
})

const emit = defineEmits(['confirm', 'cancel'])

function onKey(e) {
  if (e.key === 'Escape') emit('cancel')
}

watch(
  () => props.open,
  (open) => {
    if (open) window.addEventListener('keydown', onKey)
    else window.removeEventListener('keydown', onKey)
  },
)
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div v-if="open" class="overlay" @click.self="emit('cancel')">
        <div class="dialog" role="alertdialog" aria-modal="true" :aria-label="title">
          <h3 class="dialog__title">{{ title }}</h3>
          <p v-if="message" class="dialog__msg">{{ message }}</p>
          <div class="dialog__actions">
            <button class="btn btn--ghost" @click="emit('cancel')">{{ cancelLabel }}</button>
            <button
              class="btn"
              :class="danger ? 'btn--danger' : 'btn--primary'"
              @click="emit('confirm')"
            >
              {{ confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;
@use '@/styles/mixins' as *;

.overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $sp-4;
  background: rgba($ink, 0.42);
  backdrop-filter: blur(2px);
}
.dialog {
  width: min(420px, 100%);
  background: $panel;
  border-radius: $radius-lg;
  box-shadow: $shadow-lg;
  padding: $sp-5;
  &__title { font-size: $fs-lg; }
  &__msg { margin-top: $sp-2; color: $text-soft; font-size: $fs-sm; line-height: 1.5; }
  &__actions { display: flex; justify-content: flex-end; gap: $sp-2; margin-top: $sp-5; }
}

.dialog-enter-active, .dialog-leave-active { transition: opacity 0.16s $ease; }
.dialog-enter-active .dialog, .dialog-leave-active .dialog {
  transition: transform 0.18s $ease, opacity 0.18s $ease;
}
.dialog-enter-from, .dialog-leave-to { opacity: 0; }
.dialog-enter-from .dialog, .dialog-leave-to .dialog {
  transform: translateY(8px) scale(0.98);
  opacity: 0;
}
</style>
