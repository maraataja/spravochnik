<script setup lang="ts">
import { computed, ref } from "vue";
import { useEventListener } from "@vueuse/core";
import { BookmarkIcon, MenuIcon, MonitorIcon, MoonIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, SearchIcon, SunIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useContentStore } from "@/stores/content";
import { useProgressStore } from "@/stores/progress";
import { useSettingsStore } from "@/stores/settings";
import { useUiStore } from "@/stores/ui";

const ui = useUiStore();
const settings = useSettingsStore();
const progress = useProgressStore();
const content = useContentStore();

const scrolled = ref(0);
useEventListener(window, "scroll", () => {
  const el = document.documentElement;
  const max = el.scrollHeight - el.clientHeight;
  scrolled.value = max > 0 ? Math.min(1, el.scrollTop / max) : 0;
}, { passive: true });

const themeIcon = computed(() => (settings.theme === "system" ? MonitorIcon : settings.theme === "dark" ? MoonIcon : SunIcon));
const themeLabel = computed(() => ({ light: "Светлая тема (молоко)", dark: "Тёмная тема (графит)", system: "Тема как в системе" })[settings.theme]);
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
</script>

<template>
  <header class="fixed inset-x-0 top-0 z-40 h-14 border-b bg-background/85 backdrop-blur-md">
    <div class="flex h-full items-center gap-2 px-3 sm:px-5">
      <Button variant="ghost" size="icon" class="lg:hidden" aria-label="Открыть меню" @click="ui.navOpen = true">
        <MenuIcon />
      </Button>
      <Tooltip>
        <TooltipTrigger as-child>
          <Button variant="ghost" size="icon" class="hidden lg:inline-flex" :aria-label="settings.sidebarVisible ? 'Скрыть меню' : 'Показать меню'" @click="settings.sidebarVisible = !settings.sidebarVisible">
            <PanelLeftCloseIcon v-if="settings.sidebarVisible" />
            <PanelLeftOpenIcon v-else />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{{ settings.sidebarVisible ? "Скрыть содержание" : "Показать содержание" }}</TooltipContent>
      </Tooltip>

      <RouterLink to="/" class="group flex items-center gap-2.5 pl-1">
        <span class="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 6h14M5 12h14M5 18h8" /></svg>
        </span>
        <span class="font-serif text-[1.15rem] font-semibold tracking-tight">Справочник</span>
      </RouterLink>

      <div class="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          class="hidden h-9 w-64 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-ring hover:text-foreground md:flex"
          @click="ui.searchOpen = true"
        >
          <SearchIcon class="size-4" />
          <span>Поиск по урокам</span>
          <kbd class="ml-auto rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">{{ isMac ? "⌘" : "Ctrl" }} K</kbd>
        </button>
        <Button variant="ghost" size="icon" class="md:hidden" aria-label="Поиск" @click="ui.searchOpen = true"><SearchIcon /></Button>

        <Tooltip>
          <TooltipTrigger as-child>
            <Button variant="ghost" size="sm" as-child class="gap-1.5 px-2.5">
              <RouterLink to="/library">
                <BookmarkIcon />
                <span class="hidden text-xs tabular-nums sm:inline">{{ progress.doneCount }} / {{ content.totalLessons }}</span>
              </RouterLink>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Прогресс и закладки</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger as-child>
            <Button variant="ghost" size="icon" :aria-label="themeLabel" @click="settings.cycleTheme()"><component :is="themeIcon" /></Button>
          </TooltipTrigger>
          <TooltipContent>{{ themeLabel }}</TooltipContent>
        </Tooltip>
      </div>
    </div>
    <div class="reading-bar absolute inset-x-0 bottom-[-1px] h-px bg-foreground" :style="{ transform: `scaleX(${scrolled})` }" />
  </header>
</template>
