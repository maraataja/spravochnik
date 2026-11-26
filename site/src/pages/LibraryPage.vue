<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { BookmarkIcon, ClockIcon, Trash2Icon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { useContentStore } from "@/stores/content";
import { useProgressStore } from "@/stores/progress";

const content = useContentStore();
const progress = useProgressStore();
const confirming = ref(false);

onMounted(() => {
  document.title = "Мой прогресс — Справочник";
});

const toRows = (ids: string[]) =>
  ids
    .map((id) => content.get(id))
    .filter((n): n is NonNullable<typeof n> => !!n && !n.dir)
    .map((n) => ({
      id: n.id,
      title: n.title,
      path: content
        .breadcrumb(n.id)
        .slice(0, -1)
        .map((b) => b.title)
        .join(" › "),
    }));

const bookmarks = computed(() => toRows(progress.bookmarks));
const recent = computed(() => toRows(progress.recent).slice(0, 8));
const sections = computed(() =>
  content.roots.map((s) => ({ s, done: progress.doneIn(s.id) })),
);

function reset() {
  progress.reset();
  confirming.value = false;
}
</script>

<template>
  <div class="mx-auto w-full max-w-[920px] px-5 pb-24 pt-10 sm:px-8 lg:pt-14">
    <p
      class="text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground"
    >
      Личное
    </p>
    <h1
      class="mt-3 font-serif text-[clamp(2rem,4.5vw,3rem)] font-semibold leading-[1.08] tracking-[-0.02em]"
    >
      Прогресс и закладки
    </h1>
    <p class="mt-3 text-muted-foreground">
      Данные хранятся только в этом браузере: {{ progress.doneCount }} из
      {{ content.totalLessons }} уроков пройдено.
    </p>

    <section class="mt-12">
      <h2
        class="flex items-center gap-2 border-b pb-3 font-serif text-xl font-semibold"
      >
        <BookmarkIcon class="size-4" /> Закладки
      </h2>
      <ul v-if="bookmarks.length" class="divide-y">
        <li
          v-for="b in bookmarks"
          :key="b.id"
          class="flex items-center gap-3 py-3"
        >
          <RouterLink :to="`/learn/${b.id}`" class="min-w-0 flex-1">
            <span
              class="block text-[0.92rem] font-medium leading-snug hover:underline"
              >{{ b.title }}</span
            >
            <span class="mt-0.5 block truncate text-xs text-muted-foreground">{{
              b.path
            }}</span>
          </RouterLink>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Убрать из закладок"
            @click="progress.toggleBookmark(b.id)"
            ><BookmarkIcon class="fill-current"
          /></Button>
        </li>
      </ul>
      <p v-else class="py-6 text-sm text-muted-foreground">
        Пока пусто. Нажмите «В закладки» в любом уроке.
      </p>
    </section>

    <section class="mt-12">
      <h2
        class="flex items-center gap-2 border-b pb-3 font-serif text-xl font-semibold"
      >
        <ClockIcon class="size-4" /> Недавно открывали
      </h2>
      <ul v-if="recent.length" class="divide-y">
        <li v-for="r in recent" :key="r.id">
          <RouterLink :to="`/learn/${r.id}`" class="block py-3">
            <span
              class="block text-[0.92rem] font-medium leading-snug hover:underline"
              >{{ r.title }}</span
            >
            <span class="mt-0.5 block truncate text-xs text-muted-foreground">{{
              r.path
            }}</span>
          </RouterLink>
        </li>
      </ul>
      <p v-else class="py-6 text-sm text-muted-foreground">
        История появится после первых прочитанных уроков.
      </p>
    </section>

    <section class="mt-12">
      <h2 class="border-b pb-3 font-serif text-xl font-semibold">
        По разделам
      </h2>
      <ul class="divide-y">
        <li v-for="{ s, done } in sections" :key="s.id" class="py-3">
          <RouterLink
            :to="`/learn/${s.id}`"
            class="flex items-baseline justify-between gap-4 hover:underline"
          >
            <span class="text-[0.92rem] font-medium">{{ s.title }}</span>
            <span class="font-mono text-xs tabular-nums text-muted-foreground"
              >{{ done }}/{{ s.lessonCount }}</span
            >
          </RouterLink>
          <div class="mt-2 h-px bg-border">
            <div
              class="h-px bg-foreground"
              :style="{
                width: `${s.lessonCount ? (done / s.lessonCount) * 100 : 0}%`,
              }"
            />
          </div>
        </li>
      </ul>
    </section>

    <section class="mt-14 border-t pt-6">
      <div v-if="!confirming">
        <Button
          variant="outline"
          size="sm"
          :disabled="!progress.doneCount && !progress.bookmarks.length"
          @click="confirming = true"
          ><Trash2Icon /> Сбросить прогресс</Button
        >
      </div>
      <div v-else class="flex flex-wrap items-center gap-3">
        <span class="text-sm"
          >Удалить отметки, закладки и историю? Это нельзя отменить.</span
        >
        <Button size="sm" @click="reset">Да, сбросить</Button>
        <Button variant="ghost" size="sm" @click="confirming = false"
          >Отмена</Button
        >
      </div>
    </section>
  </div>
</template>
