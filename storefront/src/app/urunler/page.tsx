import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { ShopSidebar, ShopSort } from "@/components/ShopToolbar";
import type { ShopParams } from "@/lib/shop";
import { getCategories, getProducts } from "@/lib/saleor";
import { discountPercent, type Category, type Product } from "@/lib/types";

export const metadata = { title: "Mağaza" };

/** Türkçe büyük/küçük harf ve aksan farkını yok sayarak arama için normalize eder. */
const norm = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .replace(/ı/g, "i");

const minPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price));
const maxOff = (p: Product) => Math.max(0, ...p.variants.map((v) => discountPercent(v)));

function refine(list: Product[], { ara, sirala, stok, indirim }: ShopParams): Product[] {
  let out = list;
  if (ara?.trim()) {
    const words = norm(ara).split(/\s+/).filter(Boolean);
    out = out.filter((p) => {
      const hay = norm(`${p.name} ${p.tag ?? ""} ${p.badge ?? ""} ${p.description}`);
      return words.every((w) => hay.includes(w));
    });
  }
  if (stok === "1") out = out.filter((p) => p.variants.some((v) => v.inStock));
  if (indirim === "1") out = out.filter((p) => maxOff(p) > 0);

  const sorted = [...out];
  if (sirala === "fiyat-artan") sorted.sort((a, b) => minPrice(a) - minPrice(b));
  else if (sirala === "fiyat-azalan") sorted.sort((a, b) => minPrice(b) - minPrice(a));
  else if (sirala === "indirim") sorted.sort((a, b) => maxOff(b) - maxOff(a));
  else if (sirala === "ad") sorted.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  return sorted;
}

export default async function Shop({ searchParams }: { searchParams: Promise<ShopParams> }) {
  const sp = await searchParams;
  const categories = await getCategories();
  const active = categories.find((c) => c.slug === sp.kategori);
  const params: ShopParams = { ...sp, kategori: active?.slug };
  const products = refine(await getProducts(active?.slug), params);
  const refined = Boolean(params.ara || params.stok || params.indirim);

  return (
    <div className="page container">
      <h1 className="page-title">
        {active ? active.name : "Mağaza"} <span className="serif muted">{active ? "" : "tüm ürünler"}</span>
      </h1>
      {active && <p className="muted" style={{ marginTop: -12, marginBottom: 28 }}>{active.blurb}</p>}
      <div className="shop">
        <ShopSidebar params={params} categories={categories} />
        <div className="shop__main">
          <ShopSort params={params} resultCount={products.length} />
          {products.length === 0 ? (
            <p className="muted">
              {refined ? "Seçtiğiniz filtrelere uyan ürün bulunamadı." : "Bu kategoride şu an ürün yok."}
            </p>
          ) : (
            <div className="grid-products grid-products--3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
              <ShelfFill count={products.length} activeSlug={active?.slug} categories={categories} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Son satırda boş kalan hücreleri dolduran yönlendirme kartı.
 * 3 sütunlu (masaüstü, sol filtre çubuğuyla) ve 2 sütunlu (tablet) ızgarada kalan boşluk kadar yer kaplar;
 * satır zaten doluysa o kırılımda gizlenir.
 */
function ShelfFill({ count, activeSlug, categories }: { count: number; activeSlug?: string; categories: Category[] }) {
  const span4 = (3 - (count % 3)) % 3; // masaüstü sütun sayısı (CSS değişkeni adı korunuyor)
  const span2 = count % 2;
  if (span4 === 0 && span2 === 0) return null;
  const others = categories.filter((c) => c.slug !== activeSlug);

  return (
    <aside
      className={`shelf-fill ${span4 === 0 ? "shelf-fill--no4" : ""} ${span2 === 0 ? "shelf-fill--no2" : ""} ${span4 === 1 ? "shelf-fill--narrow" : ""}`}
      style={{ "--span4": span4 || 1, "--span2": span2 || 1 } as React.CSSProperties}
      aria-label="Diğer kategoriler"
    >
      <div>
        <span className="shelf-fill__eyebrow">Sofranızı tamamlayın</span>
        <h2 className="shelf-fill__title">
          {activeSlug ? "Yanına ne yakışır?" : "Hepsi bu kadar değil."}
        </h2>
        <p className="shelf-fill__text">
          Kahvaltı masasını eksiksiz kurmak için diğer reyonlara da göz atın. 750 TL üzeri siparişlerde kargo ücretsiz.
        </p>
      </div>
      <nav className="shelf-fill__links">
        {others.map((c) => (
          <Link key={c.slug} href={`/urunler?kategori=${c.slug}`}>
            {c.name} <span aria-hidden>↗</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
