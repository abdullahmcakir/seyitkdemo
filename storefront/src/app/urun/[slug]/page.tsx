import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductVisual } from "@/components/ProductCard";
import ProductCard from "@/components/ProductCard";
import BuyBox from "./BuyBox";
import { getCategories, getProduct, getProducts } from "@/lib/saleor";
import { metaDescription, textToHtml } from "@/lib/richtext";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  return { title: p?.name ?? "Ürün", description: p ? metaDescription(p.description) : undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [categories, siblings] = await Promise.all([getCategories(), getProducts(product.category)]);
  const cat = categories.find((c) => c.slug === product.category);
  const related = siblings.filter((p) => p.slug !== product.slug).slice(0, 4);

  // Dashboard'daki ürün özellikleri; boşsa genel varsayılan metin
  const f = product.facts ?? {};
  const facts: { label: string; value: string }[] = [
    { label: "Teslimat", value: "Soğuk zincirle 1–2 iş günü" },
    { label: "Saklama", value: f["saklama"] || "+2 / +6 °C buzdolabında" },
    ...(f["icindekiler"] ? [{ label: "İçindekiler", value: f["icindekiler"] }] : []),
    ...(f["raf-omru"] ? [{ label: "Raf ömrü", value: f["raf-omru"] }] : []),
    { label: "Katkı", value: f["katki"] || "Koruyucu ve katkı maddesi yok" },
  ];

  return (
    <div className="page container">
      <div className="pdp">
        <div className="pdp__media">
          <ProductVisual product={product} />
        </div>
        <div className="pdp__info">
          <nav className="crumbs" aria-label="Konum">
            <Link href="/urunler">Mağaza</Link>/
            {cat && <Link href={`/urunler?kategori=${cat.slug}`}>{cat.name}</Link>}
          </nav>
          <h1 className="pdp__name">{product.name}</h1>
          {/* descriptionHtml lib/richtext.ts içinde izin listesiyle temizlenir */}
          <div
            className="pdp__desc prose"
            dangerouslySetInnerHTML={{ __html: product.descriptionHtml || textToHtml(product.description) }}
          />
          <BuyBox product={product} />
          <div className="facts">
            {facts.map((x) => (
              <div className="fact" key={x.label}>
                <b>{x.label}</b>
                {x.value}
              </div>
            ))}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section style={{ marginTop: 120 }}>
          <h2 className="display" style={{ marginBottom: 36, fontSize: "clamp(32px,4vw,52px)" }}>
            Bunları da <span className="serif">sevebilirsiniz</span>
          </h2>
          <div className="grid-products">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
