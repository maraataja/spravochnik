import { defineStore } from "pinia";
import { computed, ref, watch } from "vue";
import { useMediaQuery } from "@vueuse/core";

const KEY = "kb:settings:v1";
export type ThemeMode = "light" | "dark" | "system";

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw)
      return JSON.parse(raw) as {
        theme?: ThemeMode;
        wrap?: boolean;
        sidebar?: boolean;
      };
  } catch {
    /* ignore */
  }
  return {};
}

export const useSettingsStore = defineStore("settings", () => {
  const saved = read();
  const theme = ref<ThemeMode>(saved.theme ?? "system");
  const wrapCode = ref<boolean>(saved.wrap ?? false);
  const sidebarVisible = ref<boolean>(saved.sidebar ?? true);

  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const isDark = computed(() =>
    theme.value === "system" ? prefersDark.value : theme.value === "dark",
  );

  watch(isDark, (v) => document.documentElement.classList.toggle("dark", v), {
    immediate: true,
  });

  watch([theme, wrapCode, sidebarVisible], () => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          theme: theme.value,
          wrap: wrapCode.value,
          sidebar: sidebarVisible.value,
        }),
      );
    } catch {
      /* ignore */
    }
  });

  function cycleTheme() {
    // светлая → тёмная → как в системе
    theme.value =
      theme.value === "light"
        ? "dark"
        : theme.value === "dark"
          ? "system"
          : "light";
  }

  return { theme, wrapCode, sidebarVisible, isDark, cycleTheme };
});
