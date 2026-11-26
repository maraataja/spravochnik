import { defineStore } from "pinia";
import { computed, ref, watch } from "vue";
import { useContentStore } from "./content";

const KEY = "kb:progress:v1";

interface Persisted {
  completed: Record<string, number>;
  bookmarks: string[];
  recent: string[];
}

function read(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw)
      return { completed: {}, bookmarks: [], recent: [], ...JSON.parse(raw) };
  } catch {
    /* приватный режим или повреждённые данные */
  }
  return { completed: {}, bookmarks: [], recent: [] };
}

export const useProgressStore = defineStore("progress", () => {
  const initial = read();
  const completed = ref<Record<string, number>>(initial.completed);
  const bookmarks = ref<string[]>(initial.bookmarks);
  const recent = ref<string[]>(initial.recent);

  watch(
    [completed, bookmarks, recent],
    () => {
      try {
        localStorage.setItem(
          KEY,
          JSON.stringify({
            completed: completed.value,
            bookmarks: bookmarks.value,
            recent: recent.value,
          }),
        );
      } catch {
        /* ignore */
      }
    },
    { deep: true },
  );

  const isDone = (id: string) => id in completed.value;
  const isBookmarked = (id: string) => bookmarks.value.includes(id);

  function toggleDone(id: string) {
    if (isDone(id)) delete completed.value[id];
    else completed.value[id] = Date.now();
  }
  function setDone(id: string, value: boolean) {
    if (value) completed.value[id] ??= Date.now();
    else delete completed.value[id];
  }
  function toggleBookmark(id: string) {
    const i = bookmarks.value.indexOf(id);
    if (i === -1) bookmarks.value.unshift(id);
    else bookmarks.value.splice(i, 1);
  }
  function visit(id: string) {
    recent.value = [id, ...recent.value.filter((x) => x !== id)].slice(0, 12);
  }
  function reset() {
    completed.value = {};
    bookmarks.value = [];
    recent.value = [];
  }

  /** Сколько уроков пройдено внутри узла (раздела/папки/урока) */
  function doneIn(nodeId: string): number {
    const content = useContentStore();
    return content
      .lessonsOf(nodeId)
      .reduce((s, l) => s + (l.id in completed.value ? 1 : 0), 0);
  }

  const doneCount = computed(() => Object.keys(completed.value).length);
  const lastId = computed(() => recent.value[0]);

  return {
    completed,
    bookmarks,
    recent,
    isDone,
    isBookmarked,
    toggleDone,
    setDone,
    toggleBookmark,
    visit,
    reset,
    doneIn,
    doneCount,
    lastId,
  };
});
