<script setup lang="ts">
import { computed, onMounted } from "vue";
import { ArrowRightIcon, CheckIcon, ClockIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import Breadcrumbs from "./Breadcrumbs.vue";
import { sectionMeta } from "@/lib/sections";
import { lessonsWord, minutesWord } from "@/lib/utils";
import { useContentStore, type TreeNode } from "@/stores/content";
import { useProgressStore } from "@/stores/progress";

const props = defineProps<{ node: TreeNode }>();
const content = useContentStore();
const progress = useProgressStore();

onMounted(() => { document.title = `${props.node.title} — Справочник`; });

const meta = computed(() => (props.node.depth === 0 ? sectionMeta(props.node.title) : null));
const done = computed(() => progress.doneIn(props.node.id));
const pct = computed(() => (props.node.lessonCount ? Math.round((done.value / props.node.lessonCount) * 100) : 0));

/** Группы: подпапки со своими уроками + «прямые» уроки раздела */
const groups = computed(() => {
  const out: { node: TreeNode; lessons: TreeNode[] }[] = [];
  const direct = props.node.children.filter((c) => !c.dir);
  if (direct.length) out.push({ node: props.node, lessons: direct });
  for (const c of props.node.children.filter((c) => c.dir)) out.push({ node: c, lessons: content.lessonsOf(c.id) });
  return out;
});

const resume = computed(() => {
  const all = content.lessonsOf(props.node.id);
  return all.find((l) => !progress.isDone(l.id)) ?? all[0];
});
</script>

<template>
  <div class="mx-auto w-full max-w-[920px] px-5 pb-24 pt-8 sm:px-8 lg:pt-12">
    <Breadcrumbs :id="node.id" />

    <header class="mt-6 flex flex-wrap items-end justify-between gap-6 border-b pb-8">
      <div class="min-w-0 flex-1">
        <component :is="meta.icon" v-if="meta" class="mb-4 size-7 text-muted-foreground" :stroke-width="1.5" />
        <h1 class="font-serif text-[clamp(2rem,4.5vw,3rem)] font-semibold leading-[1.08] tracking-[-0.02em]">{{ node.title }}</h1>
        <p v-if="meta?.description" class="mt-3 max-w-xl text-[1.02rem] leading-relaxed text-muted-foreground">{{ meta.description }}</p>
        <p class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.8rem] text-muted-foreground">
          <span>{{ lessonsWord(node.lessonCount) }}</span>
          <span class="flex items-center gap-1.5"><ClockIcon class="size-3.5" /> ≈ {{ minutesWord(node.minutes) }}</span>
          <span class="tabular-nums">Пройдено {{ done }} из {{ node.lessonCount }}</span>
        </p>
        <div class="mt-4 h-px w-full max-w-sm bg-border"><div class="h-px bg-foreground transition-[width]" :style="{ width: `${pct}%` }" /></div>
      </div>
      <Button v-if="resume" as-child size="lg">
        <RouterLink :to="`/learn/${resume.id}`">{{ done ? "Продолжить" : "Начать" }} <ArrowRightIcon /></RouterLink>
      </Button>
    </header>

    <div class="mt-10 space-y-12">
      <section v-for="g in groups" :key="g.node.id">
        <div v-if="g.node.id !== node.id" class="mb-3 flex items-baseline justify-between gap-4">
          <h2 class="font-serif text-xl font-semibold">
            <RouterLink :to="`/learn/${g.node.id}`" class="hover:underline">{{ g.node.title }}</RouterLink>
          </h2>
          <span class="shrink-0 font-mono text-[0.7rem] tabular-nums text-muted-foreground">{{ progress.doneIn(g.node.id) }}/{{ g.node.lessonCount }}</span>
        </div>
        <ol class="divide-y rounded-lg border bg-card">
          <li v-for="(l, i) in g.lessons" :key="l.id">
            <RouterLink :to="`/learn/${l.id}`" class="group flex items-start gap-4 px-4 py-3 transition-colors hover:bg-accent/60">
              <span class="mt-0.5 w-6 shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground">{{ String(i + 1).padStart(2, "0") }}</span>
              <span class="min-w-0 flex-1 text-[0.92rem] leading-snug">{{ l.title }}</span>
              <span class="mt-0.5 flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                <span class="hidden tabular-nums sm:inline">{{ l.minutes }} мин</span>
                <span class="grid size-4 place-items-center rounded-full border" :class="progress.isDone(l.id) ? 'border-foreground bg-foreground text-background' : 'border-rule'">
                  <CheckIcon v-if="progress.isDone(l.id)" class="size-2.5" :stroke-width="3" />
                </span>
              </span>
            </RouterLink>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>
