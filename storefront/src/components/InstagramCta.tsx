import Ph from "./Ph";

/** TODO: gerçek Instagram hesabı ve paylaşım görselleri (public/img/insta-1.jpg ...). */
const HANDLE = "seyitkececi";
const URL = `https://instagram.com/${HANDLE}`;
// Şimdilik CC0 stok görseller; gerçek Instagram paylaşımlarınız gelince değiştirin.
const PICS: { label: string; image?: string; tone: string }[] = [
  { label: "Kahvaltı tabağı", image: "/img/insta-kahvalti.jpg", tone: "#d6d3cc" },
  { label: "Peynir tabağı", image: "/img/insta-peynir.jpg", tone: "#cfcfcf" },
  { label: "Çiftlikten", image: "/img/insta-ciftlik.jpg", tone: "#c9c2b6" },
  { label: "Süt", image: "/img/insta-sut.jpg", tone: "#d9d6cf" },
  { label: "Tereyağı", image: "/img/insta-tereyagi.jpg", tone: "#cdc6b8" },
  { label: "Kahvaltı sofrası", image: "/img/insta-sofra.jpg", tone: "#c4c4c4" },
];

function IgIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

export default function InstagramCta() {
  return (
    <section className="section">
      <div className="container">
        <div className="igcta" data-reveal>
          <div className="igcta__text">
            <a href={URL} target="_blank" rel="noreferrer" className="igcta__handle">
              <IgIcon size={16} />@{HANDLE}
            </a>
            <h2>
              <span className="h-sans" style={{ display: "block" }}>
                Sofranızı paylaşın,
              </span>
              <span className="h-sans igcta__soft" style={{ display: "block" }}>
                biz de paylaşalım.
              </span>
            </h2>
            <p>
              Ürünlerimizle kurduğunuz sofraları <b>#keçecisofrası</b> etiketiyle paylaşın; her ay seçtiğimiz paylaşımlara
              sürpriz bir kahvaltı seti gönderiyoruz.
            </p>
            <a href={URL} target="_blank" rel="noreferrer" className="btn btn--dark">
              Instagram&apos;da takip et <span className="arr">↗</span>
            </a>
          </div>

          <div className="igcta__grid">
            {PICS.map((p, i) => (
              <a key={i} href={URL} target="_blank" rel="noreferrer" className="igcta__pic" aria-label={`Instagram: ${p.label}`}>
                <Ph src={p.image} label={p.label} tone={p.tone} />
                <span className="igcta__over" aria-hidden>
                  <IgIcon size={22} />
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
