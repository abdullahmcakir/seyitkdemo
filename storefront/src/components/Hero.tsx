import Link from "next/link";
import { SITE } from "@/lib/site";
import { formatTRY, type Product } from "@/lib/types";
import { ProductVisual } from "./ProductCard";

/**
 * Açılış: sıcak krem zemin, ortada vurgu rengi daire + logo + bardak görseli
 * (logo bardağın arkasında), iki yanda başlık, açıklama, güven maddeleri ve butonlar;
 * alt köşelerde çok satanlardan iki ürün kartı (picks).
 * Görsel: public/img/hero.webp (arka planı kaldırılmış, dikey; şeffaf PNG/WebP olmalı).
 * Kendi ürün fotoğrafınızla değiştirmek için aynı adla kaydedin.
 */
const TRUST = ["Katkısız, koruyucusuz", "Soğuk zincirle teslimat", `${formatTRY(SITE.freeShippingFrom)} üzeri ücretsiz kargo`];

export default function Hero({ picks = [] }: { picks?: Product[] }) {
  return (
    <section className="hero">
      {/* Boya lekesi gibi daire: pürüzlü kenar, kuru fırça dokusu ve sıçramalar */}
      <svg className="hero__circle" viewBox="0 0 600 600" aria-hidden>
        <filter id="paint" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="30" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="g" />
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 0 0 3.25" result="ga" />
          <feComposite in="d" in2="ga" operator="in" />
        </filter>
        <g filter="url(#paint)" fill="currentColor">
          <circle cx="300" cy="300" r="236" />
          <circle cx="42" cy="262" r="8" />
          <circle cx="30" cy="318" r="4" />
          <circle cx="66" cy="452" r="7" />
          <circle cx="556" cy="168" r="7" />
          <circle cx="574" cy="410" r="5" />
          <circle cx="528" cy="512" r="5" />
          <circle cx="196" cy="42" r="5" />
          <path d="M96 150 q-30 -14 -52 -40 q34 8 60 28z M500 470 q26 20 40 50 q-34 -14 -52 -38z" />
        </g>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hero__logo" src="/logo.svg" alt="" aria-hidden />
      <div className="hero__figure">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero__img" src="/img/hero.webp" alt="Bardağa dökülen taze süt" fetchPriority="high" />
      </div>
      <div className="hero__grain" aria-hidden />

      {/* Çok satanlardan iki ürün kartı */}
      {picks.slice(0, 2).map((p, i) => (
        <div key={p.id} className={`hero__card hero__card--${i + 1}`}>
          <Link href={`/urun/${p.slug}`}>
            <span className="hero__card-img">
              <ProductVisual product={p} />
            </span>
            <span className="hero__card-text">
              <small>{p.badge ?? "Çok satan"}</small>
              <b>{p.name}</b>
              {p.variants[0] && (
                <span>
                  {formatTRY(p.variants[0].price)} · {p.variants[0].name}
                </span>
              )}
            </span>
            <span className="hero__card-go" aria-hidden>
              ↗
            </span>
          </Link>
        </div>
      ))}

      <div className="hero__content">
        <h1 className="hero__title hero__title--l">
          Doğadan gelen.<span className="sr-only"> Sofraya taze.</span>
        </h1>
        <p className="hero__title hero__title--r" aria-hidden>
          Sofraya taze.
        </p>
        <div className="hero__lead">
          <p>Günlük sağım süt, ev mayasıyla yoğurt, tenekede beyaz peynir ve yayık tereyağı. 1976&apos;dan beri aynı özenle.</p>
          <ul className="hero__trust">
            {TRUST.map((t) => (
              <li key={t}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                  <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="hero__ctas">
          <Link href="/urunler" className="btn btn--accent">
            Alışverişe başla <span className="arr">↗</span>
          </Link>
          <Link href="/urunler?kategori=kahvalti-setleri" className="btn btn--ghost">
            Kahvaltı setleri
          </Link>
        </div>
      </div>
    </section>
  );
}
