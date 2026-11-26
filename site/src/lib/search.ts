import MiniSearch from "minisearch";

interface Doc {
  i: string;
  t: string;
  p: string;
  h: string;
  s: string;
  x: string;
}

export interface SearchHit {
  id: string;
  title: string;
  path: string;
  snippet: string;
  score: number;
}

let ready: Promise<{ index: MiniSearch<Doc>; docs: Map<string, Doc> }> | null =
  null;

export function loadSearch() {
  ready ??= fetch(`${import.meta.env.BASE_URL}content/search.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`search.json: ${r.status}`);
      return r.json() as Promise<Doc[]>;
    })
    .then((docs) => {
      const index = new MiniSearch<Doc>({
        idField: "i",
        fields: ["t", "h", "s", "x", "p"],
        searchOptions: {
          boost: { t: 8, h: 3, p: 2, s: 2 },
          prefix: true,
          fuzzy: 0.18,
        },
      });
      index.addAll(docs);
      return { index, docs: new Map(docs.map((d) => [d.i, d])) };
    })
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function makeSnippet(doc: Doc, terms: string[]): string {
  const hay = `${doc.s} ${doc.x}`;
  const low = hay.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const i = low.indexOf(t.toLowerCase());
    if (i !== -1 && (at === -1 || i < at)) at = i;
  }
  if (at === -1) return doc.s.slice(0, 140);
  const from = Math.max(0, at - 60);
  const text = hay.slice(from, from + 170).trim();
  return (from > 0 ? "…" : "") + text + "…";
}

export async function runSearch(
  query: string,
  limit = 24,
): Promise<SearchHit[]> {
  const q = query.trim();
  if (!q) return [];
  const { index, docs } = await ready!;
  let res = index.search(q, { combineWith: "AND" });
  if (!res.length) res = index.search(q, { combineWith: "OR" });
  return res.slice(0, limit).map((r) => {
    const d = docs.get(r.id)!;
    return {
      id: d.i,
      title: d.t,
      path: d.p,
      snippet: makeSnippet(d, r.queryTerms ?? q.split(/\s+/)),
      score: r.score,
    };
  });
}

/** Подсветка найденных слов в тексте: возвращает HTML с <mark> */
export function markTerms(text: string, query: string): string {
  const esc = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const terms = query
    .split(/\s+/)
    .filter((t) => t.length > 1)
    .map(escapeRe);
  if (!terms.length) return esc;
  return esc.replace(
    new RegExp(`(${terms.join("|")})`, "gi"),
    "<mark>$1</mark>",
  );
}
