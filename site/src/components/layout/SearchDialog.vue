<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { refDebounced } from "@vueuse/core";
import { ClockIcon, CornerDownLeftIcon, FileTextIcon, LoaderCircleIcon, SearchIcon } from "@lucide/vue";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { loadSearch, markTerms, runSearch, type SearchHit } from "@/lib/search";
import { useContentStore } from "@/stores/content";
import { useProgressStore } from "@/stores/progress";
import { useUiStore } from "@/stores/ui";

const ui = useUiStore();
const content = useContentStore();
const progress = useProgressStore();
const router = useRouter();

const query = ref("");
const debounced = refDebounced(query, 130);
const hits = ref<SearchHit[]>([]);
const active = ref(0);
const loading = ref(false);
const failed = ref(false);
const inputEl = ref<HTMLInputElement | null>(null);
const listEl = ref<HTMLElement | null>(null);

watch(() => ui.searchOpen, async (open) => {
  if (!open) return;
  query.value = "";
  hits.value = [];
  active.value = 0;
  await nextTick();
  inputEl.value?.focus();
  if (!failed.value) {
    loading.value = true;
    try { await loadSearch(); } catch { failed.value = true; } finally { loading.value = false; }
  }
});

let requestId = 0;
watch(debounced, async (q) => {
  const mine = ++requestId;
  if (!q.trim()) { hits.value = []; return; }
  loading.value = true;
  try {
    await loadSearch();
    const found = await runSearch(q);
    if (mine !== requestId) return; // пришёл более новый запрос
    hits.value = found;
    active.value = 0;
  } catch { failed.value = true; }
  finally { if (mine === requestId) loading.value = false; }
});

const recent = computed(() => progress.recent.map((id) => content.get(id)).filter((n): n is NonNullable<typeof n> => !!n).slice(0, 6));

interface Row { id: string; title: string; path: string; snippet?: string }
const rows = computed<Row[]>(() => {
  if (query.value.trim()) {
    return hits.value.map((h) => ({ id: h.id, title: h.title, path: h.path, snippet: h.snippet }));
  }
  return recent.value.map((n) => ({
    id: n.id,
    title: n.title,
    path: content.breadcrumb(n.id).slice(0, -1).map((b) => b.title).join(" › "),
  }));
});

function go(row: Row | undefined) {
  if (!row) return;
  ui.searchOpen = false;
  router.push(`/learn/${row.id}`);
}

function onKey(e: KeyboardEvent) {
  if (e.key === "ArrowDown") { e.preventDefault(); active.value = Math.min(rows.value.length - 1, active.value + 1); scroll(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); active.value = Math.max(0, active.value - 1); scroll(); }
  else if (e.key === "Enter") { e.preventDefault(); go(rows.value[active.value]); }
}
function scroll() {
  nextTick(() => listEl.value?.querySelector<HTMLElement>(`[data-idx="${active.value}"]`)?.scrollIntoView({ block: "nearest" }));
}
</script>

<template>
  <Dialog v-model:open="ui.searchOpen">
    <DialogContent class="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-2xl" :show-close-button="false" @open-auto-focus.prevent>
      <DialogHeader class="sr-only">
        <DialogTitle>Поиск по справочнику</DialogTitle>
        <DialogDescription>Введите запрос, чтобы найти урок</DialogDescription>
      </DialogHeader>

      <div class="flex items-center gap-3 border-b px-4">
        <SearchIcon class="size-4 shrink-0 text-muted-foreground" />
        <input
          ref="inputEl"
          v-model="query"
          type="search"
          autocomplete="off"
          spellcheck="false"
          placeholder="Найти урок: например, «useSession» или «flexbox»"
          class="h-14 w-full bg-transparent text-[0.95rem] outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          @keydown="onKey"
        />
        <LoaderCircleIcon v-if="loading" class="animate-spin size-4 shrink-0 text-muted-foreground" />
        <kbd class="hidden shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">Esc</kbd>
      </div>

      <div ref="listEl" class="max-h-[58vh] overflow-y-auto p-2">
        <p v-if="failed" class="px-3 py-8 text-center text-sm text-muted-foreground">Не удалось загрузить поисковый индекс.</p>

        <template v-else>
          <p v-if="!query.trim() && rows.length" class="flex items-center gap-1.5 px-3 pb-1.5 pt-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <ClockIcon class="size-3" /> Недавно открывали
          </p>
          <p v-if="!query.trim() && !rows.length" class="px-3 py-10 text-center text-sm text-muted-foreground">
            Начните вводить — поиск идёт по заголовкам, разделам и тексту уроков.
          </p>
          <p v-else-if="query.trim() && !rows.length && !loading && debounced === query" class="px-3 py-10 text-center text-sm text-muted-foreground">
            Ничего не найдено по запросу «{{ query }}».
          </p>

          <button
            v-for="(row, i) in rows"
            :key="row.id"
            type="button"
            :data-idx="i"
            class="flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors"
            :class="i === active ? 'bg-accent' : 'hover:bg-accent/60'"
            @mousemove="active = i"
            @click="go(row)"
          >
            <FileTextIcon class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-medium leading-snug" v-html="markTerms(row.title, query)" />
              <span class="mt-0.5 block truncate text-xs text-muted-foreground">{{ row.path }}</span>
              <span v-if="row.snippet" class="search-snippet mt-1 block text-xs leading-relaxed text-muted-foreground [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden" v-html="markTerms(row.snippet, query)" />
            </span>
            <CornerDownLeftIcon v-if="i === active" class="mt-1 size-3.5 shrink-0 text-muted-foreground" />
          </button>
        </template>
      </div>

      <div class="flex items-center gap-4 border-t px-4 py-2 text-[11px] text-muted-foreground">
        <span><kbd class="font-mono">↑↓</kbd> выбор</span>
        <span><kbd class="font-mono">↵</kbd> открыть</span>
        <span class="ml-auto">{{ content.totalLessons }} уроков</span>
      </div>
    </DialogContent>
  </Dialog>
</template>

<style scoped>
:deep(mark) {
  background: transparent;
  color: var(--foreground);
  font-weight: 700;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
}
</style>
