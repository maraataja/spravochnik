<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { Heading } from "@/lib/markdown";
import { cn } from "@/lib/utils";

const props = defineProps<{ headings: Heading[] }>();
const activeId = ref<string | null>(null);
let observer: IntersectionObserver | null = null;

function observe() {
  observer?.disconnect();
  if (!props.headings.length) return;
  const visible = new Set<string>();
  observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target.id);
      else visible.delete(e.target.id);
    }
    // активный — самый верхний из видимых, иначе последний пройденный
    const ordered = props.headings.map((h) => h.id);
    const firstVisible = ordered.find((id) => visible.has(id));
    if (firstVisible) activeId.value = firstVisible;
  }, { rootMargin: "-72px 0px -68% 0px", threshold: 0 });
  for (const h of props.headings) {
    const el = document.getElementById(h.id);
    if (el) observer.observe(el);
  }
}

onMounted(() => setTimeout(observe, 60));
watch(() => props.headings, () => setTimeout(observe, 60));
onBeforeUnmount(() => observer?.disconnect());

function go(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  activeId.value = id;
}
</script>

<template>
  <nav v-if="headings.length > 1" aria-label="На этой странице" class="text-[0.8125rem]">
    <p class="mb-3 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">На этой странице</p>
    <ul class="space-y-px border-l">
      <li v-for="h in headings" :key="h.id">
        <a
          :href="`#${h.id}`"
          :class="cn(
            '-ml-px block border-l py-1 leading-snug transition-colors',
            h.level === 3 ? 'pl-6' : 'pl-3.5',
            activeId === h.id ? 'border-foreground font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
          )"
          @click.prevent="go(h.id)"
        >{{ h.text }}</a>
      </li>
    </ul>
  </nav>
</template>
