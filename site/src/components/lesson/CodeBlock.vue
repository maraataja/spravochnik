<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useClipboard } from "@vueuse/core";
import { toast } from "vue-sonner";
import { CheckIcon, ChevronsDownUpIcon, ChevronsUpDownIcon, CopyIcon, WrapTextIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { highlight, langLabel } from "@/lib/highlight";
import type { CodeBlockInfo } from "@/lib/markdown";
import { useSettingsStore } from "@/stores/settings";

const props = defineProps<{ block: CodeBlockInfo }>();
const settings = useSettingsStore();

const html = ref("");
const lineCount = computed(() => props.block.code.split("\n").length);
const long = computed(() => lineCount.value > 34);
const expanded = ref(false);

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
html.value = `<pre class="shiki"><code>${escape(props.block.code)}</code></pre>`;

let token = 0;
watch(() => [props.block.code, props.block.lang], async () => {
  const t = ++token;
  const out = await highlight(props.block.code, props.block.lang);
  if (t === token) html.value = out;
}, { immediate: true });

const { copy, copied } = useClipboard({ copiedDuring: 1600 });
async function doCopy() {
  await copy(props.block.code);
  toast.success("Код скопирован");
}
</script>

<template>
  <figure class="not-doc my-6 overflow-hidden rounded-lg border border-code-border bg-code">
    <figcaption class="flex items-center gap-2 border-b border-code-border px-3 py-1.5">
      <span class="font-mono text-[0.68rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">{{ langLabel(block.lang) }}</span>
      <div class="ml-auto flex items-center gap-0.5">
        <Button variant="ghost" size="icon-xs" class="text-muted-foreground" :aria-pressed="settings.wrapCode" title="Перенос строк" aria-label="Перенос строк" @click="settings.wrapCode = !settings.wrapCode">
          <WrapTextIcon :class="settings.wrapCode && 'text-foreground'" />
        </Button>
        <Button variant="ghost" size="icon-xs" class="text-muted-foreground" aria-label="Копировать код" title="Копировать" @click="doCopy">
          <CheckIcon v-if="copied" />
          <CopyIcon v-else />
        </Button>
      </div>
    </figcaption>

    <div class="relative">
      <div class="overflow-x-auto" :class="long && !expanded && 'max-h-[540px] overflow-y-hidden'">
        <div class="code-pre px-4 py-3.5" :class="settings.wrapCode && 'wrap'" v-html="html" />
      </div>
      <div v-if="long && !expanded" class="absolute inset-x-0 bottom-0 flex h-24 items-end justify-center bg-gradient-to-t from-code via-code/90 to-transparent pb-2.5">
        <Button variant="outline" size="xs" class="bg-background" @click="expanded = true"><ChevronsUpDownIcon /> Показать все {{ lineCount }} строк</Button>
      </div>
    </div>
    <div v-if="long && expanded" class="flex justify-center border-t border-code-border py-1.5">
      <Button variant="ghost" size="xs" class="text-muted-foreground" @click="expanded = false"><ChevronsDownUpIcon /> Свернуть</Button>
    </div>
  </figure>
</template>
