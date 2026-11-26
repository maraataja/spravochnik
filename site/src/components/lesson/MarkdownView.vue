<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import CodeBlock from "./CodeBlock.vue";
import type { RenderedLesson } from "@/lib/markdown";
import { useUiStore } from "@/stores/ui";

const props = defineProps<{ rendered: RenderedLesson }>();
const router = useRouter();
const ui = useUiStore();

const root = ref<HTMLElement | null>(null);
const slots = ref<HTMLElement[]>([]);

/** Находит заглушки блоков кода и освобождает их под Teleport */
async function collectSlots() {
  await nextTick();
  const found = Array.from(root.value?.querySelectorAll<HTMLElement>(".code-slot") ?? []);
  found.forEach((el) => el.replaceChildren());
  slots.value = found;
}
onMounted(collectSlots);
watch(() => props.rendered.html, () => { slots.value = []; collectSlots(); });

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}

function onClick(e: MouseEvent) {
  const a = (e.target as HTMLElement).closest("a");
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;

  const lesson = a.getAttribute("data-lesson");
  if (lesson) {
    e.preventDefault();
    ui.pendingAnchor = a.getAttribute("data-hash");
    router.push(`/learn/${lesson}`);
    return;
  }
  const anchor = a.getAttribute("data-anchor");
  if (anchor !== null) {
    e.preventDefault();
    if (anchor && scrollToId(anchor)) history.replaceState(history.state, "", location.href);
  }
}

defineExpose({ scrollToId });
</script>

<template>
  <div ref="root" class="doc" @click="onClick" v-html="rendered.html" />
  <template v-if="slots.length">
    <Teleport v-for="b in rendered.blocks" :key="b.index" :to="slots[b.index]" :disabled="!slots[b.index]">
      <CodeBlock :block="b" />
    </Teleport>
  </template>
</template>
