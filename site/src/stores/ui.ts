import { defineStore } from "pinia";
import { ref } from "vue";

export const useUiStore = defineStore("ui", () => {
  const searchOpen = ref(false);
  const navOpen = ref(false);
  /** якорь, к которому надо прокрутить после перехода на другой урок */
  const pendingAnchor = ref<string | null>(null);
  return { searchOpen, navOpen, pendingAnchor };
});
