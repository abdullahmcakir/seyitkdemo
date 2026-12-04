import Link from "next/link";
import Ph from "./Ph";

/**
 * Koyu "hikâye" bölümü — sabit, animasyonsuz.
 * Görseller: public/img/ altına koyup `image` alanına yol verin.
 */
// TODO: kendi çiftlik/mandıra fotoğraflarınızla değiştirin (şu an CC0 stok görseller)
const PICS: { label: string; image?: string }[] = [
  { label: "Merada otlayan hayvanlar", image: "/img/hikaye-ciftlik.jpg" },
  { label: "Mandırada çalışma", image: "/img/hikaye-mandira.jpg" },
  { label: "Peynir yapımı", image: "/img/hikaye-peynir.jpg" },
];

export default function StoryScroll() {
  return (
    <section className="story" data-header-dark>
      <div className="container story__grid">
        <div className="story__text">
          <span className="tag tag--dark">Hikâyemiz</span>
          <h2>
            <span className="h-sans" style={{ display: "block" }}>
              Her damlada,
            </span>
            <span className="h-serif" style={{ display: "block" }}>
              emek.
            </span>
          </h2>
          <p>
            Sağımdan sofraya kadar her adım kendi işletmemizde. Katkı maddesi, koruyucu ya da süt tozu yok; sadece süt, maya ve
            zaman.
          </p>
          <Link href="/hikayemiz" className="btn btn--accent">
            Hikâyemizi okuyun <span className="arr">↗</span>
          </Link>
        </div>
        <div className="story__pics">
          {PICS.map((p, i) => (
            <div key={i} className={`story__pic story__pic--${i + 1}`}>
              <Ph src={p.image} label={p.label} tone="#2a2a2a" dark />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
