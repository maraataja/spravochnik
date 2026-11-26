<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import { useEventListener } from "@vueuse/core";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import AppHeader from "@/components/layout/AppHeader.vue";
import AppSidebar from "@/components/layout/AppSidebar.vue";
import SearchDialog from "@/components/layout/SearchDialog.vue";
import { useContentStore } from "@/stores/content";
import { useSettingsStore } from "@/stores/settings";
import { useUiStore } from "@/stores/ui";

const content = useContentStore();
const settings = useSettingsStore();
const ui = useUiStore();
const route = useRoute();

onMounted(() => content.load());

// навигация закрывает мобильное меню
watch(
  () => route.fullPath,
  () => {
    ui.navOpen = false;
  },
);

// Ctrl/⌘ + K и «/» — поиск
useEventListener(window, "keydown", (e: KeyboardEvent) => {
  const target = e.target as HTMLElement | null;
  const typing =
    target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    ui.searchOpen = !ui.searchOpen;
  } else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    ui.searchOpen = true;
  }
});

const showSidebar = computed(() => settings.sidebarVisible);
</script>

<template>
  <TooltipProvider :delay-duration="250">
    <div class="min-h-screen">
      <AppHeader />
      <AppSidebar />
      <main
        class="pt-14 transition-[padding] duration-200"
        :class="showSidebar ? 'lg:pl-[300px]' : 'lg:pl-0'"
      >
        <div
          v-if="content.error"
          class="mx-auto max-w-xl px-6 py-24 text-center"
        >
          <p class="font-serif text-2xl">Не удалось загрузить данные</p>
          <p class="mt-3 text-sm text-muted-foreground">{{ content.error }}</p>
          <p class="mt-1 text-sm text-muted-foreground">
            Выполните <code>npm run prepare:data</code> и перезагрузите
            страницу.
          </p>
        </div>
        <RouterView v-else-if="content.ready" v-slot="{ Component, route: r }">
          <component
            :is="Component"
            :key="r.name === 'learn' ? r.fullPath.split('#')[0] : r.name"
          />
        </RouterView>
        <div
          v-else
          class="grid min-h-[60vh] place-items-center text-sm text-muted-foreground"
        >
          Загрузка…
        </div>
      </main>
      <SearchDialog />
      <Toaster position="bottom-right" />
    </div>
  </TooltipProvider>
</template>
