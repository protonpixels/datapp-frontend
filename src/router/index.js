import { createRouter, createWebHashHistory } from 'vue-router'
import DatasetsView from '@/views/DatasetsView.vue'
import DataEntryView from '@/views/DataEntryView.vue'

const routes = [
  { path: '/', name: 'datasets', component: DatasetsView },
  { path: '/dataset/:id', name: 'entry', component: DataEntryView, props: true },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export default createRouter({
  // Hash history keeps it working when opened from a static file / preview.
  history: createWebHashHistory(),
  routes,
})
