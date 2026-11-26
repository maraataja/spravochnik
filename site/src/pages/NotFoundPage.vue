<script setup lang="ts">
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/stores/ui";

const ui = useUiStore();
</script>

<template>
  <div
    class="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 text-center"
  >
    <p class="font-serif text-7xl font-semibold text-rule">404</p>
    <h1 class="mt-4 font-serif text-2xl font-semibold">Такой страницы нет</h1>
    <p class="mt-2 text-sm text-muted-foreground">
      Возможно, урок переименован или ссылка устарела. Попробуйте поиск.
    </p>
    <div class="mt-6 flex gap-2">
      <Button as-child><RouterLink to="/">На главную</RouterLink></Button>
      <Button variant="outline" @click="ui.searchOpen = true">Поиск</Button>
    </div>
  </div>
</template>
