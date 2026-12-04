import { FALLBACK_PRODUCTS } from "./catalog-data";
import { CATEGORIES, type ArtKind, type Category, type CategorySlug, type Product } from "./types";
import { editorJsToHtml, editorJsToText } from "./richtext";

export const SALEOR_API_URL = process.env.NEXT_PUBLIC_SALEOR_API_URL || "http://localhost:8000/graphql/";
export const SALEOR_CHANNEL = process.env.NEXT_PUBLIC_SALEOR_CHANNEL || "tr";

export async function saleorFetch<T>(
  query: string,
  variables: Record<string, unknown> = {},
  opts: { revalidate?: number; token?: string } = {}
): Promise<T> {
  const res = await fetch(SALEOR_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
    // Sunucu tarafında katalog 60 sn önbelleklenir; tarayıcıda (sepet/ödeme) önbellek yok
    ...(typeof window === "undefined" ? { next: { revalidate: opts.revalidate ?? 60 } } : { cache: "no-store" }),
    signal: AbortSignal.timeout(typeof window === "undefined" ? 4000 : 15000),
  } as RequestInit);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map((e: { message: string }) => e.message).join("; "));
  return json.data as T;
}

const PRODUCT_FIELDS = /* GraphQL */ `
  id
  slug
  name
  description
  thumbnail(size: 1024) { url }
  category { slug }
  metadata { key value }
  attributes { attribute { slug } values { plainText name } }
  variants {
    id
    name
    quantityAvailable
    pricing { price { gross { amount } } priceUndiscounted { gross { amount } } }
  }
`;

type RawProduct = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  thumbnail: { url: string } | null;
  category: { slug: string } | null;
  metadata: { key: string; value: string }[];
  attributes: { attribute: { slug: string }; values: { plainText: string | null; name: string | null }[] }[];
  variants: {
    id: string;
    name: string;
    quantityAvailable: number | null;
    pricing: {
      price: { gross: { amount: number } } | null;
      priceUndiscounted: { gross: { amount: number } } | null;
    } | null;
  }[];
};

const DEFAULT_ART: Record<string, { art: ArtKind; tone: string }> = {
  sut: { art: "bottle", tone: "#E8EEF2" },
  "yogurt-ayran": { art: "jar", tone: "#F3EEE2" },
  peynir: { art: "cheese", tone: "#EEF0E6" },
  "tereyagi-kaymak": { art: "butter", tone: "#F6E7B0" },
  "kahvalti-setleri": { art: "basket", tone: "#F4E6C4" },
};
const FALLBACK_ART = { art: "jar" as ArtKind, tone: "#F3EEE2" };

function mapProduct(p: RawProduct): Product {
  const meta = Object.fromEntries(p.metadata.map((m) => [m.key, m.value]));
  const cat = (p.category?.slug || "diger") as CategorySlug;
  const def = DEFAULT_ART[cat] || FALLBACK_ART;
  const facts: Record<string, string> = {};
  for (const a of p.attributes ?? []) {
    const val = a.values.map((v) => (v.plainText ?? v.name ?? "").trim()).filter(Boolean).join(", ");
    if (val) facts[a.attribute.slug] = val;
  }
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: cat,
    description: editorJsToText(p.description),
    descriptionHtml: editorJsToHtml(p.description),
    imageUrl: p.thumbnail?.url ?? null,
    art: (meta.art as ArtKind) || def.art,
    tone: meta.tone || def.tone,
    tag: meta.tag || undefined,
    badge: meta.badge || undefined,
    facts,
    variants: p.variants.map((v) => {
      const price = v.pricing?.price?.gross.amount ?? 0;
      const undiscounted = v.pricing?.priceUndiscounted?.gross.amount ?? price;
      return {
        id: v.id,
        name: v.name || "Standart",
        price,
        priceUndiscounted: undiscounted > price + 0.001 ? undiscounted : undefined,
        inStock: (v.quantityAvailable ?? 1) > 0,
      };
    }),
  };
}

export async function getProducts(category?: string): Promise<Product[]> {
  try {
    const data = await saleorFetch<{ products: { edges: { node: RawProduct }[] } }>(
      `query Products($channel: String!, $first: Int!) {
        products(channel: $channel, first: $first, sortBy: { field: CREATED_AT, direction: ASC }) {
          edges { node { ${PRODUCT_FIELDS} } }
        }
      }`,
      { channel: SALEOR_CHANNEL, first: 100 }
    );
    const all = data.products.edges.map((e) => mapProduct(e.node));
    if (!all.length) throw new Error("Saleor kataloğu boş");
    return category ? all.filter((p) => p.category === category) : all;
  } catch (err) {
    if (process.env.NODE_ENV !== "production") console.warn("[saleor] yedek katalog kullanılıyor:", (err as Error).message);
    return category ? FALLBACK_PRODUCTS.filter((p) => p.category === category) : FALLBACK_PRODUCTS;
  }
}

export async function getProduct(slug: string): Promise<Product | null> {
  try {
    const data = await saleorFetch<{ product: RawProduct | null }>(
      `query Product($slug: String!, $channel: String!) {
        product(slug: $slug, channel: $channel) { ${PRODUCT_FIELDS} }
      }`,
      { slug, channel: SALEOR_CHANNEL }
    );
    if (data.product) return mapProduct(data.product);
    throw new Error("bulunamadı");
  } catch {
    return FALLBACK_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
}

/**
 * Kategoriler Dashboard'dan yönetilir. Yalnızca bu kanalda ürünü olan kategoriler listelenir.
 * Sıralama: bilinen kategoriler sitedeki sırayla, Dashboard'da eklenen yeniler sonda (alfabetik).
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const data = await saleorFetch<{
      categories: { edges: { node: { slug: string; name: string; description: string | null; products: { totalCount: number } | null } }[] };
    }>(
      `query Categories($channel: String!) {
        categories(first: 50, level: 0) {
          edges { node { slug name description products(first: 1, channel: $channel) { totalCount } } }
        }
      }`,
      { channel: SALEOR_CHANNEL }
    );
    const order = CATEGORIES.map((c) => c.slug);
    const list = data.categories.edges
      .map((e) => e.node)
      .filter((c) => (c.products?.totalCount ?? 0) > 0)
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        blurb: editorJsToText(c.description) || CATEGORIES.find((x) => x.slug === c.slug)?.blurb || "",
      }))
      .sort((a, b) => {
        const ia = order.indexOf(a.slug), ib = order.indexOf(b.slug);
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        return a.name.localeCompare(b.name, "tr");
      });
    if (!list.length) throw new Error("kategori yok");
    return list;
  } catch {
    return CATEGORIES;
  }
}

/** Dashboard > Katalog > Koleksiyonlar'daki bir koleksiyonun ürünleri (bulunamazsa null). */
export async function getCollectionProducts(slug: string): Promise<Product[] | null> {
  try {
    const data = await saleorFetch<{ collection: { products: { edges: { node: RawProduct }[] } } | null }>(
      `query Collection($slug: String!, $channel: String!) {
        collection(slug: $slug, channel: $channel) {
          products(first: 24) { edges { node { ${PRODUCT_FIELDS} } } }
        }
      }`,
      { slug, channel: SALEOR_CHANNEL }
    );
    const items = data.collection?.products.edges.map((e) => mapProduct(e.node)) ?? [];
    return items.length ? items : null;
  } catch {
    return null;
  }
}

export type ContentPage = { title: string; html: string; text: string };

/** Dashboard > Modeling > Models'deki yayınlanmış bir sayfa (bulunamazsa null). */
export async function getPage(slug: string): Promise<ContentPage | null> {
  try {
    const data = await saleorFetch<{ page: { title: string; content: string | null; seoDescription: string | null } | null }>(
      `query Page($slug: String!) { page(slug: $slug) { title content seoDescription } }`,
      { slug }
    );
    if (!data.page) return null;
    return {
      title: data.page.title,
      html: editorJsToHtml(data.page.content),
      text: data.page.seoDescription || editorJsToText(data.page.content),
    };
  } catch {
    return null;
  }
}
