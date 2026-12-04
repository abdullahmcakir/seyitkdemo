import Link from "next/link";
import Hero from "@/components/Hero";
import ProductCard from "@/components/ProductCard";
import StoryScroll from "@/components/StoryScroll";
import Testimonials from "@/components/Testimonials";
import Ph from "@/components/Ph";
import CategoryStrip from "@/components/CategoryStrip";
import InstagramCta from "@/components/InstagramCta";
import { getCategories, getCollectionProducts, getProducts } from "@/lib/saleor";

export const revalidate = 60;

const PERKS = [
  {
    t: "Günlük sağım",
    d: "Süt, sağıldığı gün işlenip şişelenir.",
    i: <path d="M12 3c3 4.5 6 7.5 6 11a6 6 0 01-12 0c0-3.5 3-6.5 6-11z" />,
  },
  {
    t: "Soğuk zincir teslimat",
    d: "Buz akülü kutuda, 24 saatte kapınızda.",
    i: (
      <>
        <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
        <path d="M3 7l9 4 9-4M12 11v10" />
      </>
    ),
  },
  {
    t: "Katkısız üretim",
    d: "Koruyucu, süt tozu ve nişasta yok.",
    i: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12l3 3 5-6" />
      </>
    ),
  },
  {
    t: "WhatsApp destek",
    d: "Sipariş ve teslimat için yanınızdayız.",
    i: <path d="M4 20l1.5-4A8 8 0 1112 20a8 8 0 01-4-1z" />,
  },
];

const Arrow = () => <span className="arr">↗</span>;

export default async function Home() {
  const [products, categories, featured] = await Promise.all([
    getProducts(),
    getCategories(),
    getCollectionProducts("cok-satanlar"), // Dashboard > Katalog > Koleksiyonlar > Çok Satanlar
  ]);
  const counts = products.reduce<Record<string, number>>((m, p) => ((m[p.category] = (m[p.category] ?? 0) + 1), m), {});
  const bestSellers = (featured ?? products.filter((p) => p.category !== "kahvalti-setleri")).slice(0, 4);
  const setsSource = products.filter((p) => p.category === "kahvalti-setleri");
  const sets = (setsSource.length >= 6 ? setsSource : [...setsSource, ...products.filter((p) => p.category === "peynir")]).slice(0, 6);

  return (
    <>
      <Hero picks={bestSellers.slice(1, 3)} />
      <CategoryStrip categories={categories} counts={counts} />

      {/* Avantajlar */}
      <section className="perks">
        <div className="container">
          <div className="perks__panel">
            {PERKS.map((p) => (
              <div className="perk" key={p.t}>
                <span className="perk__icon" aria-hidden>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                    {p.i}
                  </svg>
                </span>
                <span className="perk__text">
                  <b>{p.t}</b>
                  <span>{p.d}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Çok satanlar */}
      <section className="section">
        <div className="container">
          <div className="section-head" data-reveal>
            <h2 className="title-row">
              <span className="h-sans">Çok Satanlar</span>
              <span className="h-serif h-serif--inline h-serif--grey">Ürünler</span>
            </h2>
            <div className="section-head__side">
              <p>Sofralarda en çok yer bulan lezzetlerimiz</p>
              <Link href="/urunler" className="btn btn--accent">
                Mağazaya git <Arrow />
              </Link>
            </div>
          </div>
          <div className="grid-products" data-reveal>
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Öne çıkanlar */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="tag">Öne çıkanlar</span>
              <h2>
                <span className="h-sans" style={{ display: "block" }}>
                  Eski usul, yeni sabah.
                </span>
                <span className="h-serif" style={{ display: "block" }}>
                  Sade ve gerçek.
                </span>
              </h2>
            </div>
            <div className="section-head__side">
              <p>Mevsimine göre yapılan peynirler ve yayık ürünleri.</p>
              <Link href="/urunler?kategori=peynir" className="btn btn--accent">
                Keşfet <Arrow />
              </Link>
            </div>
          </div>

          <div className="bento" data-reveal>
            <div className="bento__a">
              <h3>
                Yayıktan yeni çıktı.
                <br />
                <span className="h-serif">Köy tereyağı.</span>
              </h3>
              <Link href="/urun/koy-tereyagi" className="btn btn--dark btn--sm" style={{ width: "max-content" }}>
                İncele <Arrow />
              </Link>
              <div className="bento__img">
                <Ph src="/img/one-cikan-tereyagi.jpg" label="Tencerede köy tereyağı" tone="#f7f7f5" />
              </div>
            </div>

            <Link href="/urun/eski-kasar" className="bento__b" aria-label="Eski kaşar">
              <Ph src="/img/one-cikan-eski-kasar.jpg" label="Eski kaşar" tone="#cfcfcf" />
              <span className="hotspot" style={{ left: "40%", top: "52%" }} aria-hidden />
            </Link>

            <Link href="/urun/gunluk-inek-sutu" className="bento__c" aria-label="Günlük inek sütü">
              <Ph src="/img/one-cikan-sut.jpg" label="Şişede günlük süt" tone="#e4e4e4" />
              <span className="hotspot" style={{ left: "18%", top: "38%" }} aria-hidden />
            </Link>

            {/* Kupon Saleor'da tanımlı: Dashboard > İndirimler > Kuponlar > HOSGELDIN (backend/magaza-ayarlari.json) */}
            <Link href="/urunler" className="bento__d">
              <span className="toggle" aria-hidden>
                <span>↗</span>
              </span>
              <div>
                <small>İlk siparişe özel · ödeme adımında girin</small>
                <h4>%15 indirim: HOSGELDIN</h4>
              </div>
            </Link>

            <Link href="/urunler?kategori=kahvalti-setleri" className="bento__e">
              <span>
                Sofranızı tamamlayan
                <br />
                <span className="serif">hazır kahvaltı setleri.</span>
              </span>
              <span className="round-arrow" aria-hidden>
                ↗
              </span>
            </Link>
          </div>
        </div>
      </section>

      <StoryScroll />

      {/* Setler */}
      <section className="section">
        <div className="container sets">
          <aside className="sets__aside" data-reveal>
            <h2 className="h-sans">Kahvaltı Setleri</h2>
            <p>Ne alacağınızı düşünmeyin; sofrayı tamamlayan seçkiler tek kutuda.</p>
            <Link href="/urunler?kategori=kahvalti-setleri" className="btn btn--accent">
              Tüm setler <Arrow />
            </Link>
          </aside>
          <div className="grid-products grid-products--3" data-reveal>
            {sets.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      <Testimonials />

      <InstagramCta />
    </>
  );
}
