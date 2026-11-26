// Сборка контента: обходит папки с .md, строит манифест, копирует уроки под ASCII-именами,
// переписывает относительные ссылки и готовит данные для поиска.
// Результат: public/content/{manifest.json, search.json, lessons/**.md}
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(here, "..");
const contentRoot = path.resolve(siteRoot, process.env.CONTENT_DIR || "..");
const outDir = path.join(siteRoot, "public", "content");

const SKIP_DIRS = new Set(["site", "node_modules", ".git", ".github", ".claude"]);

const RU = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "j", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

const collator = new Intl.Collator("ru", { numeric: true, sensitivity: "base" });

/** "07. Vue" -> { num: 7, name: "Vue" } */
function splitName(name) {
  const base = name.replace(/\.md$/i, "");
  const m = base.match(/^(\d+)\.\s*(.*)$/);
  return m ? { num: Number(m[1]), name: m[2] } : { num: null, name: base };
}

function slugify(text, max = 56) {
  let s = text
    .toLowerCase()
    .split("")
    .map((ch) => (ch in RU ? RU[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (s.length > max) {
    s = s.slice(0, max);
    const cut = s.lastIndexOf("-");
    if (cut > 24) s = s.slice(0, cut);
  }
  return s || "item";
}

function sortEntries(a, b) {
  const an = a.num, bn = b.num;
  if (an !== null && bn !== null && an !== bn) return an - bn;
  if (an !== null && bn === null) return -1;
  if (an === null && bn !== null) return 1;
  return collator.compare(a.name, b.name);
}

const lessons = []; // плоский список файлов
const byPath = new Map(); // относительный путь (posix) -> node

function walk(absDir, relDir, parentId) {
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  const items = [];
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    if (e.isDirectory()) {
      if (relDir === "" && SKIP_DIRS.has(e.name)) continue;
      items.push({ e, ...splitName(e.name), dir: true });
    } else if (e.isFile() && e.name.toLowerCase().endsWith(".md")) {
      items.push({ e, ...splitName(e.name), dir: false });
    }
  }
  items.sort(sortEntries);

  const used = new Set();
  const nodes = [];
  for (const it of items) {
    const rel = relDir ? `${relDir}/${it.e.name}` : it.e.name;
    const abs = path.join(absDir, it.e.name);
    let seg = slugify(it.name);
    if (it.num !== null) seg = `${String(it.num).padStart(2, "0")}-${seg}`;
    let uniq = seg, n = 2;
    while (used.has(uniq)) uniq = `${seg}-${n++}`;
    used.add(uniq);
    const id = parentId ? `${parentId}/${uniq}` : uniq;

    if (it.dir) {
      const children = walk(abs, rel, id);
      if (!children.length) continue;
      const node = { id, title: it.name, dir: true, rel, children };
      byPath.set(rel, node);
      nodes.push(node);
    } else {
      const node = { id, title: it.name, dir: false, rel, abs };
      byPath.set(rel, node);
      lessons.push(node);
      nodes.push(node);
    }
  }
  return nodes;
}

// ---------- Markdown helpers ----------
function stripCode(md) {
  return md.replace(/```[\s\S]*?```/g, " ").replace(/~~~[\s\S]*?~~~/g, " ");
}

function plainText(md) {
  return stripCode(md)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/^>\s*\[![A-Z]+\]\s*$/gm, "")
    .replace(/^[#>\-*+\s|:]+/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\((?:<[^>]*>|[^)]*)\)/g, "$1")
    .replace(/[*_`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractHeadings(md) {
  const out = [];
  let inCode = false;
  for (const line of md.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) inCode = !inCode;
    if (inCode) continue;
    const m = line.match(/^(#{2,3})\s+(.*?)\s*#*$/);
    if (m) out.push(m[2].replace(/[`*_]/g, ""));
  }
  return out;
}

function firstNote(md) {
  const lines = md.split(/\r?\n/);
  const start = lines.findIndex((l) => /^>\s*\[!NOTE\]/i.test(l));
  if (start === -1) return "";
  const buf = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (!lines[i].startsWith(">")) break;
    buf.push(lines[i].replace(/^>\s?/, ""));
  }
  return plainText(buf.join(" "));
}

const LINK_RE = /\]\((<[^>\n]+>|[^)\s]+)\)/g;

function rewriteLinks(md, fromRel) {
  const fromDir = path.posix.dirname(fromRel);
  const broken = [];
  let inFence = false;
  const lines = md.split("\n").map((line) => {
    if (/^\s*(\x60\x60\x60|~~~)/.test(line)) { inFence = !inFence; return line; }
    if (inFence || !line.includes("](")) return line;
    // не трогаем инлайн-код: разбиваем строку по спанам в обратных кавычках
    return line.split(/(\x60[^\x60]*\x60)/).map((part) => {
      if (part.startsWith("\x60")) return part;
      return part.replace(LINK_RE, (full, raw) => {
        let target = raw.startsWith("<") ? raw.slice(1, -1) : raw;
        if (/^(https?:|mailto:|tel:|#|data:)/i.test(target)) return full;
        let hash = "";
        const hi = target.indexOf("#");
        if (hi !== -1) { hash = target.slice(hi); target = target.slice(0, hi); }
        if (!target) return full;
        // локальной ссылкой считаем только пути (с «/» или с расширением .md)
        if (!/\.md$/i.test(target) && !target.includes("/")) return full;
        let decoded = target;
        try { decoded = decodeURIComponent(target); } catch { /* keep */ }
        const resolved = path.posix
          .normalize(path.posix.join(fromDir === "." ? "" : fromDir, decoded))
          .replace(/\/$/, "");
        const node = byPath.get(resolved);
        if (node) return "](lesson:" + node.id + hash + ")";
        broken.push(raw);
        return "](broken:" + encodeURIComponent(decoded) + ")";
      });
    }).join("");
  });
  return { text: lines.join("\n"), broken };
}

// ---------- main ----------
console.log(`[content] источник: ${contentRoot}`);
const tree = walk(contentRoot, "", "");

// .md в корне (например, Git.md) показываем как самостоятельные разделы из одного урока
for (let i = 0; i < tree.length; i++) {
  const n = tree[i];
  if (!n.dir) {
    const title = n.title;
    tree[i] = { id: n.id + "-section", title, dir: true, rel: n.rel, children: [n] };
  }
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, "lessons"), { recursive: true });

const search = [];
let brokenTotal = 0;
const brokenList = [];

function sectionPath(node) {
  const parts = node.rel.split("/").slice(0, -1).map((p) => splitName(p).name);
  return parts.join(" › ");
}

const ctrl = (s) => s.replace(/\r\n/g, "\n");

for (const l of lessons) {
  const raw = ctrl(fs.readFileSync(l.abs, "utf8"));
  const h1 = raw.match(/^#\s+(.+)$/m);
  l.title = h1 ? h1[1].replace(/[`*]/g, "").trim() : l.title;
  const { text, broken } = rewriteLinks(raw, l.rel);
  brokenTotal += broken.length;
  broken.forEach((b) => brokenList.push(`${l.rel} -> ${b}`));

  const file = path.join(outDir, "lessons", `${l.id}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, "utf8");

  const plain = plainText(raw);
  const words = plain.split(" ").filter(Boolean).length;
  const codeBlocks = (raw.match(/^```/gm) || []).length / 2;
  l.minutes = Math.max(1, Math.round((words + codeBlocks * 40) / 190));
  l.summary = firstNote(raw);
  search.push({
    i: l.id,
    t: l.title,
    p: sectionPath(l),
    h: extractHeadings(raw).join(" · "),
    s: l.summary.slice(0, 260),
    x: plain.slice(0, 3500),
  });
}

// компактное дерево для клиента
function compact(node) {
  if (node.dir) return { i: node.id, t: node.title, c: node.children.map(compact) };
  return { i: node.id, t: node.title, m: node.minutes };
}
const manifest = {
  generatedAt: new Date().toISOString(),
  lessons: lessons.length,
  tree: tree.map(compact),
};
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest), "utf8");
fs.writeFileSync(path.join(outDir, "search.json"), JSON.stringify(search), "utf8");

// сводка путей «папка -> id» удобна для отладки
console.log(`[content] уроков: ${lessons.length}, разделов: ${tree.length}, битых ссылок: ${brokenTotal}`);
if (brokenList.length) console.log(brokenList.map((s) => "  ! " + s).join("\n"));
