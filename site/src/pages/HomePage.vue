<script setup lang="ts">
import { computed, onMounted } from "vue";
import {
  ArrowRightIcon,
  BookmarkCheckIcon,
  SearchIcon,
  SquareCodeIcon,
  ZapIcon,
} from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { sectionMeta } from "@/lib/sections";
import { lessonsWord } from "@/lib/utils";
import { useContentStore } from "@/stores/content";
import { useProgressStore } from "@/stores/progress";
import { useUiStore } from "@/stores/ui";

const content = useContentStore();
const progress = useProgressStore();
const ui = useUiStore();

onMounted(() => {
  document.title = "Справочник разработчика";
});

const last = computed(() =>
  progress.lastId ? content.get(progress.lastId) : undefined,
);
const lastPath = computed(() =>
  last.value
    ? content
        .breadcrumb(last.value.id)
        .slice(0, -1)
        .map((n) => n.title)
        .join(" › ")
    : "",
);
const firstLesson = computed(() => content.flat[0]);
const pctAll = computed(() =>
  content.totalLessons
    ? Math.round((progress.doneCount / content.totalLessons) * 100)
    : 0,
);

const features = [
  {
    icon: SquareCodeIcon,
    title: "Подсветка кода",
    text: "Монохромная подсветка для 25+ языков, перенос строк и копирование в один клик.",
  },
  {
    icon: BookmarkCheckIcon,
    title: "Прогресс и закладки",
    text: "Отмечайте пройденные уроки и сохраняйте нужное — всё остаётся в вашем браузере.",
  },
  {
    icon: ZapIcon,
    title: "Без сервера",
    text: "Всё работает в браузере: поиск, прогресс и закладки хранятся локально.",
  },
];
</script>

<template>
  <div class="mx-auto w-full max-w-[1120px] px-5 pb-24 sm:px-8">
    <!-- hero -->
    <section class="pb-14 pt-14 sm:pt-20">
      <p
        class="text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground"
      >
        Справочник разработчика
      </p>
      <h1
        class="mt-5 max-w-3xl font-serif text-[clamp(2.4rem,6.2vw,4.4rem)] font-semibold leading-[1.04] tracking-[-0.025em] [text-wrap:balance]"
      >
        Читайте, запоминайте, возвращайтесь.
      </h1>
      <p
        class="mt-6 max-w-xl text-[1.08rem] leading-relaxed text-muted-foreground"
      >
        {{ content.totalLessons }} подробных уроков — от основ веба до Vue, Nuxt
        и Three.js. Быстрый поиск, подсветка кода и отметки прогресса — без
        регистрации и сервера.
      </p>

      <div class="mt-9 flex flex-wrap items-center gap-3">
        <Button v-if="last" as-child size="lg">
          <RouterLink :to="`/learn/${last.id}`"
            >Продолжить чтение <ArrowRightIcon
          /></RouterLink>
        </Button>
        <Button v-else-if="firstLesson" as-child size="lg">
          <RouterLink :to="`/learn/${firstLesson.id}`"
            >Начать сначала <ArrowRightIcon
          /></RouterLink>
        </Button>
        <Button variant="outline" size="lg" @click="ui.searchOpen = true">
          <SearchIcon /> Найти урок
          <kbd
            class="ml-1 rounded border px-1.5 font-mono text-[10px] text-muted-foreground"
            >/</kbd
          >
        </Button>
      </div>

      <RouterLink
        v-if="last"
        :to="`/learn/${last.id}`"
        class="mt-6 block max-w-xl rounded-lg border bg-card p-4 transition-colors hover:border-foreground"
      >
        <span
          class="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          >Вы остановились на</span
        >
        <span class="mt-1 block text-[0.95rem] font-medium leading-snug">{{
          last.title
        }}</span>
        <span class="mt-0.5 block truncate text-xs text-muted-foreground">{{
          lastPath
        }}</span>
      </RouterLink>
    </section>

    <!-- возможности -->
    <section
      class="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3"
    >
      <div v-for="f in features" :key="f.title" class="bg-card p-6">
        <component :is="f.icon" class="size-5" :stroke-width="1.6" />
        <h3 class="mt-4 font-medium">{{ f.title }}</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {{ f.text }}
        </p>
      </div>
    </section>

    <!-- разделы -->
    <section class="mt-20">
      <div class="flex items-end justify-between gap-4 border-b pb-4">
        <h2 class="font-serif text-3xl font-semibold tracking-tight">
          Разделы
        </h2>
        <p class="text-sm tabular-nums text-muted-foreground">
          Пройдено {{ progress.doneCount }} из {{ content.totalLessons }} ·
          {{ pctAll }}%
        </p>
      </div>

      <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink
          v-for="(s, i) in content.roots"
          :key="s.id"
          :to="`/learn/${s.id}`"
          class="group relative flex min-h-[210px] flex-col rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground"
        >
          <div class="flex items-start justify-between">
            <component
              :is="sectionMeta(s.title).icon"
              class="size-6 text-muted-foreground transition-colors group-hover:text-foreground"
              :stroke-width="1.5"
            />
            <span
              class="font-serif text-3xl leading-none text-rule transition-colors group-hover:text-foreground"
              >{{ String(i + 1).padStart(2, "0") }}</span
            >
          </div>
          <h3
            class="mt-5 font-serif text-[1.35rem] font-semibold leading-tight"
          >
            {{ s.title }}
          </h3>
          <p
            class="mt-2 line-clamp-3 text-[0.85rem] leading-relaxed text-muted-foreground"
          >
            {{ sectionMeta(s.title).description }}
          </p>
          <div class="mt-auto pt-5">
            <div
              class="flex items-center justify-between text-[0.72rem] text-muted-foreground"
            >
              <span>{{ lessonsWord(s.lessonCount) }}</span>
              <span class="tabular-nums"
                >{{ progress.doneIn(s.id) }}/{{ s.lessonCount }}</span
              >
            </div>
            <div class="mt-2 h-px w-full bg-border">
              <div
                class="h-px bg-foreground"
                :style="{
                  width: `${s.lessonCount ? (progress.doneIn(s.id) / s.lessonCount) * 100 : 0}%`,
                }"
              />
            </div>
          </div>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
