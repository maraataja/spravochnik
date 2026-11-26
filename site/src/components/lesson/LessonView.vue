<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useEventListener } from "@vueuse/core";
import { toast } from "vue-sonner";
import { ArrowLeftIcon, ArrowRightIcon, BookmarkIcon, CheckIcon, ClockIcon, SquareCodeIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import Breadcrumbs from "./Breadcrumbs.vue";
import LessonToc from "./LessonToc.vue";
import MarkdownView from "./MarkdownView.vue";
import { renderLesson, type RenderedLesson } from "@/lib/markdown";
import { cn, minutesWord } from "@/lib/utils";
import { useContentStore, type TreeNode } from "@/stores/content";
import { useProgressStore } from "@/stores/progress";
import { useUiStore } from "@/stores/ui";

const props = defineProps<{ node: TreeNode }>();
const content = useContentStore();
const progress = useProgressStore();
const ui = useUiStore();
const router = useRouter();

const rendered = ref<RenderedLesson | null>(null);
const error = ref<string | null>(null);
const view = ref<InstanceType<typeof MarkdownView> | null>(null);

const nav = computed(() => content.neighbors(props.node.id));
const done = computed(() => progress.isDone(props.node.id));
const marked = computed(() => progress.isBookmarked(props.node.id));

const stats = computed(() => ({ blocks: rendered.value?.blocks.length ?? 0 }));

async function load() {
  try {
    const text = await content.lessonText(props.node.id);
    rendered.value = renderLesson(text);
    document.title = `${props.node.title} — Справочник`;
    progress.visit(props.node.id);
    await nextTick();
    // переход по ссылке с якорем
    const anchor = ui.pendingAnchor;
    if (anchor) {
      ui.pendingAnchor = null;
      setTimeout(() => view.value?.scrollToId(anchor), 120);
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  }
}
onMounted(load);
watch(() => props.node.id, () => { rendered.value = null; error.value = null; load(); });

function toggleDone() {
  progress.toggleDone(props.node.id);
  toast(done.value ? "Урок отмечен пройденным" : "Отметка снята");
}
function doneAndNext() {
  progress.setDone(props.node.id, true);
  if (nav.value.next) router.push(`/learn/${nav.value.next.id}`);
  else toast.success("Это был последний урок. Отличная работа!");
}

useEventListener(window, "keydown", (e: KeyboardEvent) => {
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowLeft" && nav.value.prev) router.push(`/learn/${nav.value.prev.id}`);
  if (e.key === "ArrowRight" && nav.value.next) router.push(`/learn/${nav.value.next.id}`);
});
</script>

<template>
  <div class="mx-auto flex w-full max-w-[1180px] gap-14 px-5 pb-24 pt-8 sm:px-8 lg:pt-12">
    <article class="min-w-0 max-w-[760px] flex-1">
      <Breadcrumbs :id="node.id" />

      <h1 class="doc-title mt-5 font-serif text-[clamp(1.9rem,4vw,2.75rem)] font-semibold leading-[1.12] tracking-[-0.02em] [text-wrap:balance]">
        {{ node.title }}
      </h1>

      <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.8rem] text-muted-foreground">
        <span class="flex items-center gap-1.5"><ClockIcon class="size-3.5" /> {{ minutesWord(node.minutes) }}</span>
        <span v-if="stats.blocks" class="flex items-center gap-1.5"><SquareCodeIcon class="size-3.5" /> {{ stats.blocks }} примеров</span>
        <div class="ml-auto flex items-center gap-1.5">
          <Button variant="outline" size="sm" :aria-pressed="marked" @click="progress.toggleBookmark(node.id)">
            <BookmarkIcon :class="marked && 'fill-current'" /> <span class="hidden sm:inline">{{ marked ? "В закладках" : "В закладки" }}</span>
          </Button>
          <Button :variant="done ? 'default' : 'outline'" size="sm" :aria-pressed="done" @click="toggleDone">
            <CheckIcon /> {{ done ? "Пройдено" : "Отметить" }}
          </Button>
        </div>
      </div>

      <hr class="mt-6 border-border" />

      <div class="mt-8">
        <div v-if="error" class="rounded-lg border p-6 text-sm">
          <p class="font-medium">Не удалось загрузить урок</p>
          <p class="mt-1 text-muted-foreground">{{ error }}</p>
        </div>
        <div v-else-if="!rendered" class="space-y-3" aria-busy="true">
          <div v-for="i in 7" :key="i" class="h-4 animate-pulse rounded bg-muted" :style="{ width: `${96 - ((i * 13) % 38)}%` }" />
        </div>
        <MarkdownView v-else ref="view" :rendered="rendered" />
      </div>

      <!-- завершение урока -->
      <section v-if="rendered" class="mt-16 border-t pt-8">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p class="font-serif text-xl font-semibold">{{ done ? "Урок пройден" : "Закончили читать?" }}</p>
            <p class="mt-1 text-sm text-muted-foreground">Прогресс сохраняется в браузере.</p>
          </div>
          <div class="flex gap-2">
            <Button v-if="!done" variant="outline" @click="toggleDone"><CheckIcon /> Отметить пройденным</Button>
            <Button @click="doneAndNext">{{ nav.next ? "Готово, дальше" : "Завершить" }} <ArrowRightIcon /></Button>
          </div>
        </div>

        <div class="mt-8 grid gap-3 sm:grid-cols-2">
          <RouterLink
            v-if="nav.prev"
            :to="`/learn/${nav.prev.id}`"
            class="group rounded-lg border bg-card p-4 transition-colors hover:border-foreground"
          >
            <span class="flex items-center gap-1.5 text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground"><ArrowLeftIcon class="size-3" /> Назад</span>
            <span class="mt-1.5 block text-sm font-medium leading-snug">{{ nav.prev.title }}</span>
          </RouterLink>
          <div v-else />
          <RouterLink
            v-if="nav.next"
            :to="`/learn/${nav.next.id}`"
            :class="cn('group rounded-lg border bg-card p-4 text-right transition-colors hover:border-foreground', !nav.prev && 'sm:col-start-2')"
          >
            <span class="flex items-center justify-end gap-1.5 text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">Дальше <ArrowRightIcon class="size-3" /></span>
            <span class="mt-1.5 block text-sm font-medium leading-snug">{{ nav.next.title }}</span>
          </RouterLink>
        </div>
        <p class="mt-4 text-center text-xs text-muted-foreground">Переход между уроками: <kbd class="font-mono">Alt</kbd> + <kbd class="font-mono">←</kbd> / <kbd class="font-mono">→</kbd></p>
      </section>
    </article>

    <aside class="no-print hidden w-[230px] shrink-0 xl:block">
      <div class="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2">
        <LessonToc v-if="rendered" :headings="rendered.headings" />
      </div>
    </aside>
  </div>
</template>
