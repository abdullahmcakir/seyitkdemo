import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";
import { Logo } from "./Header";

const ICON = { width: 16, height: 16, fill: "currentColor" } as const;

const SOCIAL_ICONS = {
  x: (
    <svg viewBox="0 0 24 24" {...ICON}>
      <path d="M17.5 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.2L5.6 21h-3l7.1-8.1L2 3h6.2l4.3 5.7zm-1 16.2h1.7L7.6 4.7H5.8z" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" {...ICON}>
      <path d="M12 2a10 10 0 00-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0012 2z" />
    </svg>
  ),
  instagram: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  ),
  whatsapp: (
    <svg viewBox="0 0 24 24" {...ICON}>
      <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.6-.1 1.1z" />
    </svg>
  ),
} as const;

export default function Footer() {
  // Yalnızca site.ts'te doldurulmuş hesaplar gösterilir
  const socials = [
    { key: "x", label: "X", href: SITE.socials.x },
    { key: "facebook", label: "Facebook", href: SITE.socials.facebook },
    { key: "instagram", label: "Instagram", href: SITE.socials.instagram },
    { key: "whatsapp", label: "WhatsApp", href: whatsappLink() },
  ].filter((s) => s.href) as { key: keyof typeof SOCIAL_ICONS; label: string; href: string }[];

  const legal = [
    SITE.legal.title,
    SITE.legal.mersis && `MERSİS: ${SITE.legal.mersis}`,
    SITE.legal.taxOffice && SITE.legal.taxNumber && `${SITE.legal.taxOffice} V.D. ${SITE.legal.taxNumber}`,
  ].filter(Boolean);

  return (
    <footer className="footer">
      <div className="footer__grid">
        <div className="footer__brand">
          <Logo height={96} />
          <p>{SITE.tagline}</p>
          {socials.length > 0 && (
            <div className="socials">
              {socials.map((s) => (
                <a key={s.key} href={s.href} aria-label={s.label} target="_blank" rel="noopener noreferrer">
                  {SOCIAL_ICONS[s.key]}
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h4>Mağaza</h4>
          <Link className="fl" href="/">Ana sayfa</Link>
          <Link className="fl" href="/urunler">Tüm ürünler</Link>
          <Link className="fl" href="/urunler?kategori=kahvalti-setleri">
            Setler <span className="new-badge">Yeni</span>
          </Link>
          <Link className="fl" href="/urunler?kategori=peynir">Peynirler</Link>
          <Link className="fl" href="/hikayemiz">Hikâyemiz</Link>
        </div>
        <div>
          <h4>Yasal</h4>
          <Link className="fl" href="/sayfa/kvkk">KVKK aydınlatma</Link>
          <Link className="fl" href="/sayfa/cerez-politikasi">Çerez politikası</Link>
          <Link className="fl" href="/sayfa/mesafeli-satis">Mesafeli satış</Link>
          <Link className="fl" href="/sayfa/teslimat-ve-iade">Teslimat ve iade</Link>
        </div>
        <div className="help">
          <h4>Yardım</h4>
          {SITE.phone && (
            <>
              <small>Müşteri hattı</small>
              <a href={`tel:${SITE.phone.replace(/[^\d+]/g, "")}`}>
                <b>{SITE.phone}</b>
              </a>
            </>
          )}
          {SITE.email && (
            <>
              <small>E-posta desteği</small>
              <a href={`mailto:${SITE.email}`}>
                <b>{SITE.email}</b>
              </a>
            </>
          )}
          {SITE.address && (
            <>
              <small>Adres</small>
              <span>{SITE.address}</span>
            </>
          )}
          {!SITE.phone && !SITE.email && (
            <Link className="fl" href="/sayfa/teslimat-ve-iade">
              Teslimat ve iade koşulları
            </Link>
          )}
        </div>
        <div>
          <h4>Bültene katılın</h4>
          {/* TODO: bülten servisi (ör. e-posta pazarlama aracı) bağlanınca form aktif edilecek */}
          <form className="sub" action="#">
            <input type="email" placeholder="E-posta adresiniz" aria-label="E-posta adresiniz" />
            <button type="submit" aria-label="Abone ol">
              ↗
            </button>
          </form>
        </div>
      </div>
      <div className="footer__bottom">
        <div className="left">
          <span className="currency">₺ TRY</span>
          <Link href="/hikayemiz">Hakkımızda</Link>
        </div>
        <span>
          © {new Date().getFullYear()} · {SITE.legal.title || SITE.name}
          {legal.length > 1 && <> · {legal.slice(1).join(" · ")}</>}
        </span>
      </div>
    </footer>
  );
}
