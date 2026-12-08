import { createRouter, createWebHistory } from 'vue-router'
import PlayView from '@/views/PlayView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'play',
      component: PlayView,
    },
    {
      path: '/imprimer',
      name: 'print',
      component: () => import('@/views/PrintView.vue'),
    },
    {
      path: '/regles',
      name: 'rules',
      component: () => import('@/views/RulesView.vue'),
    },
  ],
})

export default router
