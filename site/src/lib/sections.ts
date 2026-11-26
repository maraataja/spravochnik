import type { Component } from "vue";
import {
  BlocksIcon,
  BoxIcon,
  BracesIcon,
  CodeXmlIcon,
  FileTextIcon,
  GitBranchIcon,
  GlobeIcon,
  LayersIcon,
  NetworkIcon,
  PackageIcon,
  PaletteIcon,
  SearchCheckIcon,
  ServerIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@lucide/vue";

export interface SectionMeta {
  icon: Component;
  description: string;
}

/** Описания разделов верхнего уровня (ключ — название папки без номера) */
const META: Record<string, SectionMeta> = {
  "Web технологии": {
    icon: GlobeIcon,
    description:
      "Как устроен веб: HTTP, браузер, сеть, безопасность и то, что происходит между запросом и экраном.",
  },
  HTML: {
    icon: CodeXmlIcon,
    description:
      "Семантика, формы, медиа, доступность — фундамент любой страницы.",
  },
  CSS: {
    icon: PaletteIcon,
    description:
      "Каскад, Flexbox, Grid, анимации и адаптивность — от основ до современных возможностей.",
  },
  JavaScript: {
    icon: BracesIcon,
    description:
      "Язык целиком: типы, функции, асинхронность, DOM, модули и паттерны проектирования.",
  },
  TypeScript: {
    icon: ShieldCheckIcon,
    description:
      "Система типов, дженерики, утилитарные типы и практики строгой типизации.",
  },
  "Алгоритмы и структуры данных": {
    icon: NetworkIcon,
    description:
      "Сложность, структуры данных и задачи, которые спрашивают на собеседованиях.",
  },
  Vue: {
    icon: LayersIcon,
    description:
      "Vue 3, Pinia, Router, Tailwind, shadcn-vue и клиентская часть Better Auth.",
  },
  Nuxt: {
    icon: ServerIcon,
    description:
      "Рендеринг, Nitro, Drizzle ORM, PostgreSQL и авторизация на Better Auth.",
  },
  Three: {
    icon: BoxIcon,
    description:
      "Three.js: сцены, геометрия, материалы, свет, анимация, шейдеры и интеграция с Vue.",
  },
  "Сборка и инструменты": {
    icon: PackageIcon,
    description:
      "Бандлеры, Vite, пакетные менеджеры, монорепозитории и оптимизация сборки.",
  },
  SEO: {
    icon: SearchCheckIcon,
    description:
      "Индексация, техническое SEO, производительность и SEO для SPA и SSR.",
  },
  Claude: {
    icon: SparklesIcon,
    description:
      "Скиллы, агенты, MCP, контекст и приёмы для разработки вместе с ИИ.",
  },
  Git: {
    icon: GitBranchIcon,
    description:
      "Ветки, коммиты, слияния и повседневные сценарии работы с репозиторием.",
  },
};

const FALLBACK: SectionMeta = { icon: BlocksIcon, description: "" };

export function sectionMeta(title: string): SectionMeta {
  return META[title] ?? FALLBACK;
}

export const lessonIcon = FileTextIcon;
