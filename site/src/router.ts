import { createRouter, createWebHashHistory } from "vue-router";

// hash-режим: GitHub Pages не умеет переписывать адреса, поэтому прямые ссылки работают только так
export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      name: "home",
      component: () => import("./pages/HomePage.vue"),
    },
    {
      path: "/learn/:path(.*)*",
      name: "learn",
      component: () => import("./pages/LearnPage.vue"),
    },
    {
      path: "/library",
      name: "library",
      component: () => import("./pages/LibraryPage.vue"),
    },
    {
      path: "/:rest(.*)*",
      name: "not-found",
      component: () => import("./pages/NotFoundPage.vue"),
    },
  ],
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    // внутри одного урока (смена якоря) страницу не трогаем
    if (to.path === from.path) return false;
    return { top: 0 };
  },
});
