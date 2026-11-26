<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import SidebarNode from "./SidebarNode.vue";
import { useContentStore } from "@/stores/content";
import { useSettingsStore } from "@/stores/settings";
import { useUiStore } from "@/stores/ui";

const content = useContentStore();
const settings = useSettingsStore();
const ui = useUiStore();
const route = useRoute();

const activeId = computed<string | null>(() => {
  if (route.name !== "learn") return null;
  const p = route.params.path;
  return (Array.isArray(p) ? p.join("/") : String(p ?? "")) || null;
});

const open = ref(new Set<string>());
const openIds = computed(() => open.value);

function ensureOpen(id: string | null) {
  if (!id) return;
  // раскрыта только ветка текущего урока — остальные сворачиваются, чтобы дерево не разрасталось
  const next = new Set<string>();
  for (const n of content.breadcrumb(id)) if (n.dir || n.id === id) next.add(n.id);
  open.value = next;
}

function scrollToActive() {
  nextTick(() => {
    // прокручиваем только само меню, а не страницу
    document.querySelectorAll<HTMLElement>("[data-sidebar-scroll]").forEach((box) => {
      const el = box.querySelector<HTMLElement>("a[data-active]");
      if (!el || !box.clientHeight) return;
      const delta = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
      box.scrollTop += delta - box.clientHeight / 2 + el.clientHeight / 2;
    });
  });
}

function toggle(id: string) {
  const next = new Set(open.value);
  next.has(id) ? next.delete(id) : next.add(id);
  open.value = next;
}

watch([activeId, () => content.ready], () => {
  if (!content.ready) return;
  ensureOpen(activeId.value);
  scrollToActive();
}, { immediate: true });

watch(() => ui.navOpen, (v) => { if (v) setTimeout(scrollToActive, 60); });
</script>

<template>
  <!-- десктоп -->
  <aside
    v-show="settings.sidebarVisible"
    class="no-print fixed bottom-0 left-0 top-14 z-30 hidden w-[300px] border-r bg-background lg:block"
  >
    <nav class="h-full overflow-y-auto overscroll-contain px-3 pb-10 pt-4" data-sidebar-scroll aria-label="Содержание">
      <p class="px-2 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Содержание</p>
      <ul>
        <SidebarNode v-for="n in content.roots" :key="n.id" :node="n" :active-id="activeId" :open-ids="openIds" @toggle="toggle" />
      </ul>
    </nav>
  </aside>

  <!-- мобильное меню -->
  <Sheet v-model:open="ui.navOpen">
    <SheetContent side="left" class="w-[320px] max-w-[88vw] gap-0 p-0 sm:max-w-[320px]">
      <SheetHeader class="border-b p-4">
        <SheetTitle class="font-serif text-lg">Содержание</SheetTitle>
        <SheetDescription class="sr-only">Разделы и уроки справочника</SheetDescription>
      </SheetHeader>
      <nav class="min-h-0 flex-1 overflow-y-auto px-3 pb-10 pt-3" data-sidebar-scroll aria-label="Содержание">
        <ul>
          <SidebarNode v-for="n in content.roots" :key="n.id" :node="n" :active-id="activeId" :open-ids="openIds" @toggle="toggle" />
        </ul>
      </nav>
    </SheetContent>
  </Sheet>
</template>
