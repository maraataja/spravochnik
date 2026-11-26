import type { HighlighterCore } from "@shikijs/core";
import { graphiteTheme, milkTheme } from "./highlight-themes";

/** Алиасы языков из markdown → имя грамматики */
const ALIASES: Record<string, string> = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  javascript: "javascript",
  ts: "typescript",
  typescript: "typescript",
  mts: "typescript",
  jsx: "jsx",
  tsx: "tsx",
  vue: "vue",
  html: "html",
  htm: "html",
  svg: "xml",
  xml: "xml",
  css: "css",
  scss: "scss",
  json: "json",
  jsonc: "json",
  json5: "json",
  bash: "shellscript",
  sh: "shellscript",
  shell: "shellscript",
  zsh: "shellscript",
  console: "shellscript",
  powershell: "powershell",
  ps1: "powershell",
  pwsh: "powershell",
  python: "python",
  py: "python",
  yaml: "yaml",
  yml: "yaml",
  sql: "sql",
  markdown: "markdown",
  md: "markdown",
  http: "http",
  nginx: "nginx",
  dockerfile: "dockerfile",
  docker: "dockerfile",
  graphql: "graphql",
  gql: "graphql",
  ini: "ini",
  toml: "ini",
  diff: "diff",
  glsl: "glsl",
  env: "dotenv",
  dotenv: "dotenv",
  csv: "csv",
  c: "c",
  cpp: "cpp",
  java: "java",
  go: "go",
  rust: "rust",
  php: "php",
};

const LOADERS: Record<string, () => Promise<any>> = {
  javascript: () => import("@shikijs/langs/javascript"),
  typescript: () => import("@shikijs/langs/typescript"),
  jsx: () => import("@shikijs/langs/jsx"),
  tsx: () => import("@shikijs/langs/tsx"),
  vue: () => import("@shikijs/langs/vue"),
  html: () => import("@shikijs/langs/html"),
  xml: () => import("@shikijs/langs/xml"),
  css: () => import("@shikijs/langs/css"),
  scss: () => import("@shikijs/langs/scss"),
  json: () => import("@shikijs/langs/json"),
  shellscript: () => import("@shikijs/langs/shellscript"),
  powershell: () => import("@shikijs/langs/powershell"),
  python: () => import("@shikijs/langs/python"),
  yaml: () => import("@shikijs/langs/yaml"),
  sql: () => import("@shikijs/langs/sql"),
  markdown: () => import("@shikijs/langs/markdown"),
  http: () => import("@shikijs/langs/http"),
  nginx: () => import("@shikijs/langs/nginx"),
  dockerfile: () => import("@shikijs/langs/dockerfile"),
  graphql: () => import("@shikijs/langs/graphql"),
  ini: () => import("@shikijs/langs/ini"),
  diff: () => import("@shikijs/langs/diff"),
  glsl: () => import("@shikijs/langs/glsl"),
  dotenv: () => import("@shikijs/langs/dotenv"),
  csv: () => import("@shikijs/langs/csv"),
  c: () => import("@shikijs/langs/c"),
  cpp: () => import("@shikijs/langs/cpp"),
  java: () => import("@shikijs/langs/java"),
  go: () => import("@shikijs/langs/go"),
  rust: () => import("@shikijs/langs/rust"),
  php: () => import("@shikijs/langs/php"),
};

/** Подписи языков для шапки блока */
const LABELS: Record<string, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  jsx: "JSX",
  tsx: "TSX",
  vue: "Vue",
  html: "HTML",
  xml: "XML",
  css: "CSS",
  scss: "SCSS",
  json: "JSON",
  shellscript: "Shell",
  powershell: "PowerShell",
  python: "Python",
  yaml: "YAML",
  sql: "SQL",
  markdown: "Markdown",
  http: "HTTP",
  nginx: "Nginx",
  dockerfile: "Dockerfile",
  graphql: "GraphQL",
  ini: "INI",
  diff: "Diff",
  glsl: "GLSL",
  dotenv: ".env",
  csv: "CSV",
  c: "C",
  cpp: "C++",
  java: "Java",
  go: "Go",
  rust: "Rust",
  php: "PHP",
};

export function normalizeLang(lang: string): string {
  const l = lang.trim().toLowerCase();
  return ALIASES[l] ?? (l in LOADERS ? l : "text");
}

export function langLabel(lang: string): string {
  const n = normalizeLang(lang);
  return LABELS[n] ?? (lang ? lang.toUpperCase() : "Текст");
}

let highlighterPromise: Promise<HighlighterCore> | null = null;
const loaded = new Set<string>();

function getHighlighter(): Promise<HighlighterCore> {
  highlighterPromise ??= (async () => {
    const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] =
      await Promise.all([
        import("@shikijs/core"),
        import("@shikijs/engine-javascript"),
      ]);
    return createHighlighterCore({
      themes: [milkTheme, graphiteTheme],
      langs: [],
      engine: createJavaScriptRegexEngine({ forgiving: true }),
    });
  })();
  return highlighterPromise;
}

const cache = new Map<string, string>();

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** HTML с подсветкой (две темы через CSS-переменные). Для неизвестных языков — экранированный текст. */
export async function highlight(code: string, lang: string): Promise<string> {
  const name = normalizeLang(lang);
  const key = `${name}|${code}`;
  const hit = cache.get(key);
  if (hit) return hit;

  let html: string;
  if (name === "text") {
    html = `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`;
  } else {
    try {
      const hl = await getHighlighter();
      if (!loaded.has(name)) {
        const mod = await LOADERS[name]();
        await hl.loadLanguage(mod.default ?? mod);
        loaded.add(name);
      }
      html = hl.codeToHtml(code, {
        lang: name,
        themes: { light: "milk", dark: "graphite" },
        defaultColor: false,
      });
    } catch (e) {
      console.warn("[highlight]", name, e);
      html = `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`;
    }
  }
  if (cache.size > 400) cache.clear();
  cache.set(key, html);
  return html;
}
