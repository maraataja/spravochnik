<script setup lang="ts">
import { computed } from "vue";
import { CheckIcon, ChevronRightIcon } from "@lucide/vue";
import { cn } from "@/lib/utils";
import type { TreeNode } from "@/stores/content";
import { useProgressStore } from "@/stores/progress";

const props = defineProps<{ node: TreeNode; activeId: string | null; openIds: Set<string> }>();
const emit = defineEmits<{ toggle: [id: string] }>();

const progress = useProgressStore();
const isOpen = computed(() => props.openIds.has(props.node.id));
const isActive = computed(() => props.node.id === props.activeId);
const done = computed(() => (props.node.dir ? progress.doneIn(props.node.id) : 0));
const complete = computed(() => props.node.dir && done.value === props.node.lessonCount && done.value > 0);
const pad = computed(() => `${0.75 + Math.max(0, props.node.depth - 1) * 0.75}rem`);

/** Номер из заголовка папки не хранится, поэтому нумеруем визуально по порядку среди соседей */
</script>

<template>
  <li>
    <template v-if="node.dir">
      <button
        type="button"
        :aria-expanded="isOpen"
        :class="cn(
          'group flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left transition-colors hover:bg-accent/70',
          node.depth === 0 ? 'text-[0.8125rem] font-semibold' : 'text-[0.8125rem] font-medium text-foreground/90',
        )"
        :style="{ paddingLeft: node.depth === 0 ? '0.5rem' : pad }"
        @click="emit('toggle', node.id)"
      >
        <ChevronRightIcon class="size-3.5 shrink-0 text-muted-foreground transition-transform" :class="isOpen && 'rotate-90'" />
        <span class="min-w-0 flex-1 truncate">{{ node.title }}</span>
        <CheckIcon v-if="complete" class="size-3.5 shrink-0" />
        <span v-else class="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{{ done }}/{{ node.lessonCount }}</span>
      </button>
      <ul v-if="isOpen" class="mt-0.5">
        <SidebarNode
          v-for="c in node.children"
          :key="c.id"
          :node="c"
          :active-id="activeId"
          :open-ids="openIds"
          @toggle="emit('toggle', $event)"
        />
      </ul>
    </template>

    <RouterLink
      v-else
      :to="`/learn/${node.id}`"
      :data-active="isActive || undefined"
      :aria-current="isActive ? 'page' : undefined"
      :class="cn(
        'relative flex items-start gap-2 rounded-md py-1.5 pr-2 text-[0.8125rem] leading-snug transition-colors hover:bg-accent/70',
        isActive ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
      )"
      :style="{ paddingLeft: pad }"
    >
      <span
        class="mt-[3px] grid size-3.5 shrink-0 place-items-center rounded-full border"
        :class="progress.isDone(node.id) ? 'border-foreground bg-foreground text-background' : 'border-rule'"
      >
        <CheckIcon v-if="progress.isDone(node.id)" class="size-2.5" :stroke-width="3" />
      </span>
      <span class="min-w-0 flex-1 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">{{ node.title }}</span>
    </RouterLink>
  </li>
</template>
