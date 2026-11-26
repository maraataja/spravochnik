import MarkdownIt from "markdown-it";

export interface CodeBlockInfo {
  index: number;
  lang: string;
  code: string;
}

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface RenderedLesson {
  title: string;
  html: string;
  blocks: CodeBlockInfo[];
  headings: Heading[];
}

const CALLOUTS: Record<string, { cls: string; title: string }> = {
  NOTE: { cls: "note", title: "Суть" },
  TIP: { cls: "tip", title: "Совет" },
  IMPORTANT: { cls: "warning", title: "Важно" },
  WARNING: { cls: "warning", title: "Важно" },
  CAUTION: { cls: "danger", title: "Осторожно" },
  DANGER: { cls: "danger", title: "Осторожно" },
};

/** Слаг в духе GitHub: сохраняет кириллицу, убирает пунктуацию */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

type Token = ReturnType<MarkdownIt["parse"]>[number];

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: false,
  breaks: false,
});

// ───── callouts ─────
md.core.ruler.after("block", "callout", (state) => {
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type !== "blockquote_open") continue;
    const p = tokens[i + 1];
    const inline = tokens[i + 2];
    if (p?.type !== "paragraph_open" || inline?.type !== "inline") continue;
    const m = inline.content.match(/^\[!([A-Za-z]+)\]\s*/);
    if (!m) continue;
    const kind = CALLOUTS[m[1].toUpperCase()];
    if (!kind) continue;

    inline.content = inline.content.slice(m[0].length);
    const first = inline.children?.[0];
    if (first && first.type === "text") {
      first.content = first.content.replace(/^\[![A-Za-z]+\]\s*/, "");
      if (!first.content) inline.children!.shift();
    }
    // убираем «мягкий» перенос сразу после маркера
    while (
      inline.children?.[0] &&
      (inline.children[0].type === "softbreak" ||
        inline.children[0].type === "hardbreak")
    ) {
      inline.children.shift();
    }
    t.attrJoin("class", `callout callout-${kind.cls}`);
    t.meta = { callout: kind.title };
    // пустой первый абзац (маркер стоял в одиночку) — удаляем
    if (
      !inline.content.trim() &&
      !(inline.children && inline.children.length)
    ) {
      tokens.splice(i + 1, 3);
    }
  }
});

md.renderer.rules.blockquote_open = (tokens, idx, options, _env, self) => {
  const t = tokens[idx];
  const title = t.meta?.callout as string | undefined;
  const open = self.renderToken(tokens, idx, options);
  return title ? `${open}<div class="callout-title">${title}</div>` : open;
};

// ───── заголовки: id и якоря ─────
md.core.ruler.push("heading_ids", (state) => {
  const used = new Map<string, number>();
  const env = state.env as { headings: Heading[]; title: string };
  env.headings = [];
  env.title = "";
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type !== "heading_open") continue;
    const text = (tokens[i + 1].children ?? [])
      .map((c: Token) =>
        c.type === "text" || c.type === "code_inline" ? c.content : "",
      )
      .join("");
    const level = Number(t.tag.slice(1));
    if (level === 1 && !env.title) {
      env.title = text;
      // заголовок h1 выводится отдельно — убираем из потока
      tokens.splice(i, 3);
      i--;
      continue;
    }
    let id = slugify(text) || "section";
    const n = used.get(id) ?? 0;
    used.set(id, n + 1);
    if (n) id = `${id}-${n}`;
    t.attrSet("id", id);
    if (level === 2 || level === 3)
      env.headings.push({ id, text, level: level as 2 | 3 });
    (t.meta ??= {}).anchor = id;
  }
});

md.renderer.rules.heading_close = (tokens, idx, options, _env, self) => {
  // ищем соответствующий heading_open, чтобы вывести ссылку-якорь
  let j = idx - 1;
  while (j >= 0 && tokens[j].type !== "heading_open") j--;
  const anchor = tokens[j]?.meta?.anchor as string | undefined;
  const level = Number(tokens[idx].tag.slice(1));
  const link =
    anchor && level >= 2 && level <= 3
      ? `<a class="anchor" href="#" data-anchor="${anchor}" aria-label="Ссылка на раздел">#</a>`
      : "";
  return `${link}${self.renderToken(tokens, idx, options)}`;
};

// ───── таблицы: горизонтальная прокрутка ─────
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>';
md.renderer.rules.table_close = () => "</table></div>";

// ───── ссылки ─────
const escapeAttr = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
  const t = tokens[idx];
  const href = t.attrGet("href") ?? "";
  if (href.startsWith("lesson:")) {
    const [id, hash] = href.slice(7).split("#");
    t.attrSet("href", `#/learn/${id}`);
    t.attrSet("data-lesson", id);
    if (hash) t.attrSet("data-hash", hash);
  } else if (href.startsWith("broken:")) {
    tokens[idx].tag = "span";
    t.attrs = [
      ["class", "broken-link"],
      ["title", "Этого материала нет в справочнике"],
    ];
    // закрывающий токен тоже должен быть span
    for (let j = idx + 1; j < tokens.length; j++) {
      if (tokens[j].type === "link_close") {
        tokens[j].tag = "span";
        break;
      }
    }
  } else if (href.startsWith("#")) {
    t.attrSet("data-anchor", decodeURIComponent(href.slice(1)));
    t.attrSet("href", "#");
  } else if (/^https?:/i.test(href)) {
    t.attrSet("target", "_blank");
    t.attrSet("rel", "noopener noreferrer");
    t.attrJoin("class", "external");
  }
  return self.renderToken(tokens, idx, options);
};

// ───── блоки кода → слоты ─────
md.renderer.rules.fence = (
  tokens,
  idx,
  _options,
  env: { blocks: CodeBlockInfo[] },
) => {
  const t = tokens[idx];
  const lang = (t.info || "").trim().split(/\s+/)[0] ?? "";
  const code = t.content.replace(/\n$/, "");
  const index = env.blocks.length;
  const info: CodeBlockInfo = { index, lang, code };
  env.blocks.push(info);
  return `<div class="code-slot" data-code="${index}"><pre><code>${escapeAttr(code)}</code></pre></div>\n`;
};
md.renderer.rules.code_block = (
  tokens,
  idx,
  o,
  env: { blocks: CodeBlockInfo[] },
) => {
  const index = env.blocks.length;
  env.blocks.push({
    index,
    lang: "",
    code: tokens[idx].content.replace(/\n$/, ""),
  });
  return `<div class="code-slot" data-code="${index}"></div>\n`;
};

export function renderLesson(source: string): RenderedLesson {
  const env: { blocks: CodeBlockInfo[]; headings: Heading[]; title: string } = {
    blocks: [],
    headings: [],
    title: "",
  };
  const html = md.render(source, env);
  return { title: env.title, html, blocks: env.blocks, headings: env.headings };
}
