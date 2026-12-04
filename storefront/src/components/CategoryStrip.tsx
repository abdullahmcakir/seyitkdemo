import Link from "next/link";
import type { Category } from "@/lib/types";
import Ph from "./Ph";

/**
 * Hero'nun altındaki kategori bölümü. Kategoriler Saleor'dan gelir (Dashboard > Katalog > Kategoriler).
 * Fotoğraf eklemek için aşağıdaki LOOK'a `image: "/img/kategori-peynir.jpg"` gibi yol verin.
 */
const LOOK: Record<string, { title?: string; image?: string; tone: string }> = {
  peynir: { title: "Peynirler", image: "/img/kategori-peynir.jpg", tone: "#e7e4dc" },
  sut: { image: "/img/kategori-sut.jpg", tone: "#e3e7ea" },
  "yogurt-ayran": { image: "/img/kategori-yogurt-ayran.jpg", tone: "#e9e7e1" },
  "tereyagi-kaymak": { image: "/img/kategori-tereyagi-kaymak.jpg", tone: "#ece6d4" },
  "kahvalti-setleri": { image: "/img/kategori-kahvalti-setleri.jpg", tone: "#e6e1d7" },
};

export default function CategoryStrip({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  return (
    <section className="cats" aria-label="Kategoriler">
      <div className="container">
        <div className="cats__grid" data-reveal style={{ "--cats": categories.length } as React.CSSProperties}>
          {categories.map((c) => {
            const look = LOOK[c.slug] ?? { tone: "#e8e6e1" };
            const title = look.title ?? c.name;
            return (
              <Link key={c.slug} href={`/urunler?kategori=${c.slug}`} className="catc">
                <div className="catc__media">
                  <Ph src={look.image} label={title} tone={look.tone} className="catc__img" />
                  <span className="catc__go" aria-hidden>
                    ↗
                  </span>
                </div>
                <div className="catc__foot">
                  <h3>{title}</h3>
                  <span>{counts[c.slug] ?? 0} ürün</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
