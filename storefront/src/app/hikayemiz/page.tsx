import Link from "next/link";
import { getPage } from "@/lib/saleor";

export const metadata = { title: "Hikâyemiz" };

/** Metin Dashboard > Modeling > Models > "Hikâyemiz" sayfasından gelir; aşağıdaki JSX yalnızca yedektir. */
export default async function Story() {
  const page = await getPage("hikayemiz");

  return (
    <div className="page container">
      <span className="tag">Seyit Keçeci Süt Ürünleri</span>
      <h1 className="page-title">
        Sütün <span className="serif">hikâyesi.</span>
      </h1>
      <div className="prose prose--page">
        {page ? (
          // page.html lib/richtext.ts içinde izin listesiyle temizlenir
          <div className="prose" dangerouslySetInnerHTML={{ __html: page.html }} />
        ) : (
          <>
            <p>
              Ailemizden devraldığımız süt işini, aynı özen ve sabırla sürdürüyoruz. Hayvanlarımızın beslenmesinden sütün
              işlenmesine kadar her adımı kendimiz takip ediyoruz.
            </p>
            <h2>Ne yapıyoruz?</h2>
            <p>
              Günlük süt, ev mayasıyla yoğurt ve ayran, tenekede dinlenen beyaz peynir, olgunlaştırılmış kaşar ve yayık
              tereyağı üretiyoruz. Ürünlerimizde koruyucu, süt tozu ya da nişasta kullanmıyoruz.
            </p>
            <h2>Nasıl ulaştırıyoruz?</h2>
            <p>
              Siparişleriniz buz akülü, yalıtımlı kutularda soğuk zincir bozulmadan hazırlanır ve anlaşmalı kargo ile 1–2 iş
              günü içinde teslim edilir.
            </p>
          </>
        )}
        <Link href="/urunler" className="btn btn--accent" style={{ width: "max-content", marginTop: 12 }}>
          Ürünleri keşfet ↗
        </Link>
      </div>
    </div>
  );
}
