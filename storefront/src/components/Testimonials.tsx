import Link from "next/link";

/**
 * Yorumlar. TODO: Puan, yorum sayısı ve yorumlar gerçek müşteri verisiyle
 * değiştirilmeli (ileride Saleor'dan ya da bir yorum servisinden çekilebilir).
 */
const RATING = { score: "4,9", count: "1.200+" };

type Review = { q: string; n: string; city: string; product: string; slug: string; tone?: "accent" | "dark" };

const COL_A: Review[] = [
  { q: "Beyaz peynirin kıvamı tam çocukluğumdaki gibi. Tuzu dengeli, kesince dağılmıyor.", n: "Ayşe K.", city: "İstanbul", product: "Tam Yağlı Beyaz Peynir", slug: "tam-yagli-beyaz-peynir" },
  { q: "Soğuk zincirle geldi, buz akülerine kadar düşünülmüş. Tereyağının kokusu mutfağı sardı.", n: "Murat D.", city: "Ankara", product: "Köy Tereyağı", slug: "koy-tereyagi", tone: "accent" },
  { q: "Haftalık süt paketine abone olduk; sabahları cam şişede taze süt bambaşka.", n: "Elif T.", city: "Bursa", product: "Haftalık Süt Paketi", slug: "haftalik-sut-paketi" },
];

const COL_B: Review[] = [
  { q: "Eski kaşar gerçekten eski: keskin ve aromalı. Misafirler nereden aldığımızı sordu.", n: "Kerem A.", city: "İzmir", product: "Eski Kaşar", slug: "eski-kasar", tone: "dark" },
  { q: "Süzme yoğurt kaşıkta duruyor. Mayasından biraz ayırdım, evde tutturdum.", n: "Zeynep Ö.", city: "Eskişehir", product: "Süzme Yoğurt", slug: "suzme-yogurt" },
  { q: "Pazar kahvaltısı setiyle ailecek sofraya oturduk, tabaklarda hiçbir şey kalmadı.", n: "Hakan Y.", city: "Kocaeli", product: "Pazar Kahvaltısı Seti", slug: "pazar-kahvaltisi-seti" },
];

function Stars({ size = 14 }: { size?: number }) {
  return (
    <span className="stars" aria-label="5 üzerinden 5 yıldız">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" width={size} height={size} aria-hidden>
          <path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.8z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}

function Card({ r, hidden }: { r: Review; hidden?: boolean }) {
  return (
    <figure className={`tcard ${r.tone ? `tcard--${r.tone}` : ""}`} aria-hidden={hidden}>
      <Stars />
      <blockquote>{r.q}</blockquote>
      <figcaption>
        <span className="tcard__who">
          <span className="tcard__av">{r.n[0]}</span>
          <span>
            <b>{r.n}</b>
            <small>{r.city}</small>
          </span>
        </span>
        <Link href={`/urun/${r.slug}`} className="tcard__product" tabIndex={hidden ? -1 : undefined}>
          {r.product} ↗
        </Link>
      </figcaption>
    </figure>
  );
}

export default function Testimonials() {
  return (
    <section className="tsec">
      <div className="container tsec__grid">
        <div className="tsec__intro" data-reveal>
          <span className="tag">Yorumlar</span>
          <h2>
            <span className="h-sans" style={{ display: "block" }}>
              Sofralarda bıraktığı
            </span>
            <span className="h-serif" style={{ display: "block" }}>
              lezzet izi.
            </span>
          </h2>
          <div className="rating">
            <span className="rating__score">{RATING.score}</span>
            <span className="rating__meta">
              <Stars size={18} />
              <span>{RATING.count} doğrulanmış müşteri yorumu</span>
            </span>
          </div>
          <Link href="/urunler" className="btn btn--dark">
            Siz de deneyin <span className="arr">↗</span>
          </Link>
        </div>

        <div className="tcols" aria-label="Müşteri yorumları">
          {[COL_A, COL_B].map((col, ci) => (
            <div className={`tcol ${ci === 1 ? "tcol--down" : ""}`} key={ci}>
              <div className="tcol__track">
                {[...col, ...col, ...col, ...col].map((r, i) => (
                  <Card key={i} r={r} hidden={i >= col.length} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
