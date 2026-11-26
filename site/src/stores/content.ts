import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";

interface RawNode {
  i: string;
  t: string;
  c?: RawNode[];
  m?: number;
}

export interface TreeNode {
  id: string;
  title: string;
  dir: boolean;
  depth: number;
  parentId: string | null;
  /** id раздела верхнего уровня */
  rootId: string;
  children: TreeNode[];
  minutes: number;
  /** сколько уроков внутри (для урока — 1) */
  lessonCount: number;
  /** номер урока в общем порядке (только у файлов) */
  order: number;
}

const base = () => import.meta.env.BASE_URL;

export const useContentStore = defineStore("content", () => {
  const roots = shallowRef<TreeNode[]>([]);
  const nodes = shallowRef(new Map<string, TreeNode>());
  const flat = shallowRef<TreeNode[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const ready = ref(false);
  let loadPromise: Promise<void> | null = null;
  const textCache = new Map<string, string>();

  function build(raw: RawNode[]) {
    const map = new Map<string, TreeNode>();
    const lessons: TreeNode[] = [];
    const visit = (
      r: RawNode,
      depth: number,
      parentId: string | null,
      rootId: string,
    ): TreeNode => {
      const node: TreeNode = {
        id: r.i,
        title: r.t,
        dir: !!r.c,
        depth,
        parentId,
        rootId: rootId || r.i,
        children: [],
        minutes: r.m ?? 0,
        lessonCount: 0,
        order: -1,
      };
      map.set(node.id, node);
      if (r.c) {
        node.children = r.c.map((c) =>
          visit(c, depth + 1, node.id, node.rootId),
        );
        node.lessonCount = node.children.reduce((s, c) => s + c.lessonCount, 0);
        node.minutes = node.children.reduce((s, c) => s + c.minutes, 0);
      } else {
        node.lessonCount = 1;
        node.order = lessons.length;
        lessons.push(node);
      }
      return node;
    };
    const rs = raw.map((r) => visit(r, 0, null, ""));
    nodes.value = map;
    flat.value = lessons;
    roots.value = rs;
  }

  function load(): Promise<void> {
    if (loadPromise) return loadPromise;
    loading.value = true;
    loadPromise = fetch(`${base()}content/manifest.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`manifest.json: ${r.status}`);
        return r.json();
      })
      .then((json: { tree: RawNode[] }) => {
        build(json.tree);
        ready.value = true;
      })
      .catch((e) => {
        error.value = String(e?.message ?? e);
        loadPromise = null;
      })
      .finally(() => {
        loading.value = false;
      });
    return loadPromise;
  }

  const get = (id: string) => nodes.value.get(id);

  function neighbors(id: string) {
    const n = nodes.value.get(id);
    if (!n || n.dir) return { prev: undefined, next: undefined };
    return { prev: flat.value[n.order - 1], next: flat.value[n.order + 1] };
  }

  function breadcrumb(id: string): TreeNode[] {
    const out: TreeNode[] = [];
    let cur = nodes.value.get(id);
    while (cur) {
      out.unshift(cur);
      cur = cur.parentId ? nodes.value.get(cur.parentId) : undefined;
    }
    return out;
  }

  function lessonsOf(id: string): TreeNode[] {
    const n = nodes.value.get(id);
    if (!n) return [];
    if (!n.dir) return [n];
    return n.children.flatMap((c) => lessonsOf(c.id));
  }

  /** Первый урок раздела или папки */
  function firstLesson(id: string): TreeNode | undefined {
    return lessonsOf(id)[0];
  }

  async function lessonText(id: string): Promise<string> {
    const hit = textCache.get(id);
    if (hit !== undefined) return hit;
    const r = await fetch(`${base()}content/lessons/${id}.md`);
    if (!r.ok) throw new Error(`Не удалось загрузить урок (${r.status})`);
    const text = await r.text();
    textCache.set(id, text);
    if (textCache.size > 60)
      textCache.delete(textCache.keys().next().value as string);
    return text;
  }

  const totalLessons = computed(() => flat.value.length);

  return {
    roots,
    flat,
    loading,
    error,
    ready,
    totalLessons,
    load,
    get,
    neighbors,
    breadcrumb,
    lessonsOf,
    firstLesson,
    lessonText,
  };
});
