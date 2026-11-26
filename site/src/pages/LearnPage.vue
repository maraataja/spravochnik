<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import LessonView from "@/components/lesson/LessonView.vue";
import SectionView from "@/components/lesson/SectionView.vue";
import NotFoundPage from "./NotFoundPage.vue";
import { useContentStore } from "@/stores/content";

const route = useRoute();
const content = useContentStore();

const id = computed(() => {
  const p = route.params.path;
  return (Array.isArray(p) ? p.join("/") : String(p ?? "")).replace(
    /^\/+|\/+$/g,
    "",
  );
});
const node = computed(() => content.get(id.value));
</script>

<template>
  <LessonView v-if="node && !node.dir" :node="node" />
  <SectionView v-else-if="node" :node="node" />
  <NotFoundPage v-else />
</template>
