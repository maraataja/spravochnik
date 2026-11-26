<script setup lang="ts">
import { computed } from "vue";
import { ChevronRightIcon } from "@lucide/vue";
import { useContentStore } from "@/stores/content";

const props = defineProps<{ id: string; includeSelf?: boolean }>();
const content = useContentStore();
const items = computed(() => {
  const trail = content.breadcrumb(props.id);
  return props.includeSelf ? trail : trail.slice(0, -1);
});
</script>

<template>
  <nav aria-label="Путь" class="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[0.8rem] text-muted-foreground">
    <RouterLink to="/" class="hover:text-foreground">Справочник</RouterLink>
    <template v-for="n in items" :key="n.id">
      <ChevronRightIcon class="size-3 opacity-60" />
      <RouterLink :to="`/learn/${n.id}`" class="hover:text-foreground">{{ n.title }}</RouterLink>
    </template>
  </nav>
</template>
