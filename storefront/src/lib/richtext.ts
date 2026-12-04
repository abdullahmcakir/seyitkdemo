/**
 * Saleor ürün açıklamaları EditorJS JSON formatındadır. Bu modül onu:
 *  - güvenli HTML'e (ürün sayfası için) ve
 *  - düz metne (meta açıklaması için) çevirir.
 *
 * Güvenlik: Satır içi HTML bir izin listesinden geçirilir. Yalnızca biçimlendirme
 * etiketleri kalır, öznitelikler atılır; linklerde sadece güvenli adreslere izin verilir.
 * Böylece Dashboard'a girilen <script>, onerror=, javascript: vb. sayfada çalışmaz.
 */

const INLINE_TAGS = new Set(["b", "strong", "i", "em", "u", "s", "del", "mark", "code", "sub", "sup", "a", "br"]);
const VOID_TAGS = new Set(["br"]);
const SAFE_HREF = /^(https?:|mailto:|tel:|\/(?!\/)|#)/i;

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Metin parçasındaki çıplak <, > ve entity olmayan & karakterlerini kaçışlar; geçerli entity'lere dokunmaz. */
const escapeText = (s: string) =>
  s.replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#\d{1,7}|#x[0-9a-fA-F]{1,6});)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&colon;/gi, ":")
    .replace(/&tab;|&newline;/gi, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function safeHref(attrs: string): string | null {
  const m = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i);
  if (!m) return null;
  // Entity ve kontrol karakterlerini çözüp öyle kontrol et ("java&#115;cript:" gibi hilelere karşı)
  // eslint-disable-next-line no-control-regex
  const href = decodeEntities(m[1] ?? m[2] ?? m[3] ?? "").replace(/[\u0000- \u007f-\u009f]/g, "");
  return SAFE_HREF.test(href) ? href : null;
}

/** Satır içi HTML'i izin listesine göre temizler ve etiketleri dengeler. */
export function sanitizeInline(html: string): string {
  const out: string[] = [];
  const open: string[] = [];
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)>/g;
  let last = 0;
  for (let m: RegExpExecArray | null; (m = tagRe.exec(html)); ) {
    out.push(escapeText(html.slice(last, m.index)));
    last = tagRe.lastIndex;
    const closing = m[1] === "/";
    let tag = m[2].toLowerCase();
    if (tag === "strong") tag = "b";
    if (tag === "em") tag = "i";
    if (tag === "del") tag = "s";
    if (!INLINE_TAGS.has(tag)) continue; // izin verilmeyen etiketi at, içindeki metin kalır

    if (VOID_TAGS.has(tag)) {
      if (!closing) out.push("<br>");
      continue;
    }
    if (closing) {
      const idx = open.lastIndexOf(tag);
      if (idx === -1) continue;
      while (open.length > idx) out.push(`</${open.pop()}>`);
      continue;
    }
    if (tag === "a") {
      const href = safeHref(m[3]);
      if (!href) continue; // güvensiz/boş link → sadece metin
      const external = /^https?:/i.test(href);
      out.push(`<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer nofollow"' : ""}>`);
    } else {
      out.push(`<${tag}>`);
    }
    open.push(tag);
  }
  out.push(escapeText(html.slice(last)));
  while (open.length) out.push(`</${open.pop()}>`);
  return out.join("");
}

type ListItem = string | { content?: string; items?: ListItem[] };
type Block = {
  type?: string;
  data?: {
    text?: string;
    level?: number;
    style?: string;
    items?: ListItem[];
    caption?: string;
  };
};

function parseBlocks(raw: string | null | undefined): Block[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.blocks) ? parsed.blocks : null;
  } catch {
    return null;
  }
}

function renderList(items: ListItem[], ordered: boolean): string {
  const tag = ordered ? "ol" : "ul";
  const lis = items
    .map((it) => {
      // EditorJS List v1: string[]; v2: { content, items }[] (iç içe)
      if (typeof it === "string") return `<li>${sanitizeInline(it)}</li>`;
      const nested = it.items?.length ? renderList(it.items, ordered) : "";
      return `<li>${sanitizeInline(it.content ?? "")}${nested}</li>`;
    })
    .join("");
  return `<${tag}>${lis}</${tag}>`;
}

/** Düz metni paragraflara bölünmüş güvenli HTML'e çevirir (yedek katalog için). */
export function textToHtml(text: string): string {
  return text
    .split(/\n{2,}|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("");
}

/** EditorJS → güvenli HTML. JSON değilse düz metin kabul edilir. */
export function editorJsToHtml(raw: string | null | undefined): string {
  const blocks = parseBlocks(raw);
  if (!blocks) return raw ? textToHtml(raw) : "";
  return blocks
    .map((b) => {
      const d = b.data ?? {};
      switch (b.type) {
        case "header": {
          // Sayfada h1 ürün adı; açıklama başlıkları h3/h4 olur
          const tag = (d.level ?? 2) <= 2 ? "h3" : "h4";
          return `<${tag}>${sanitizeInline(d.text ?? "")}</${tag}>`;
        }
        case "list":
          return d.items?.length ? renderList(d.items, d.style === "ordered") : "";
        case "quote":
          return `<blockquote><p>${sanitizeInline(d.text ?? "")}</p>${
            d.caption ? `<cite>${sanitizeInline(d.caption)}</cite>` : ""
          }</blockquote>`;
        case "delimiter":
          return "<hr>";
        default: {
          const t = (d.text ?? "").trim();
          return t ? `<p>${sanitizeInline(t)}</p>` : "";
        }
      }
    })
    .join("");
}

/** EditorJS → düz metin (meta açıklaması, önizleme). */
export function editorJsToText(raw: string | null | undefined): string {
  const blocks = parseBlocks(raw);
  if (!blocks) return raw ?? "";
  const strip = (s: string) => decodeEntities(s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
  const flat = (items: ListItem[]): string[] =>
    items.flatMap((it) => (typeof it === "string" ? [it] : [it.content ?? "", ...flat(it.items ?? [])]));
  return blocks
    .map((b) => (b.type === "list" ? flat(b.data?.items ?? []).map(strip).join(", ") : strip(b.data?.text ?? "")))
    .filter(Boolean)
    .join("\n");
}

/** Meta açıklaması için kısaltılmış tek satır. */
export function metaDescription(text: string, max = 160): string {
  const one = text.replace(/\s+/g, " ").trim();
  if (one.length <= max) return one;
  const cut = one.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : cut.length).trimEnd() + "…";
}
