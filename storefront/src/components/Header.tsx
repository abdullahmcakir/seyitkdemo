"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";

const NAV = [
  { href: "/urunler", label: "Mağaza" },
  { href: "/urunler?kategori=kahvalti-setleri", label: "Setler" },
  { href: "/urunler?kategori=peynir", label: "Peynir" },
  { href: "/urunler?kategori=sut", label: "Süt" },
  { href: "/hikayemiz", label: "Hikâyemiz" },
  { href: "/sayfa/teslimat-ve-iade", label: "Teslimat" },
];

export function Logo({ height = 56 }: { height?: number }) {
  return (
    <span className="logo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="logo__img"
        src="/logo.svg"
        alt="Seyit Keçeci"
        height={height}
        width={Math.round((height * 285) / 353)}
      />
    </span>
  );
}

/** Header rengi: hero üstünde şeffaf/beyaz yazı, koyu bölümlerde koyu, diğer yerlerde beyaz. */
export default function Header() {
  const { count, setOpen } = useCart();
  const pathname = usePathname();
  const [mode, setMode] = useState<"clear" | "solid" | "dark">("solid");
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const on = () => {
      const darkEl = Array.from(document.querySelectorAll<HTMLElement>("[data-header-dark]")).some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 36 && r.bottom >= 36;
      });
      if (darkEl) setMode("dark");
      else if (pathname === "/" && (document.querySelector(".hero")?.getBoundingClientRect().bottom ?? 0) > 44) setMode("clear");
      else setMode("solid");
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [pathname]);

  useEffect(() => setMenu(false), [pathname]);

  // Ana sayfa: hero'daki logo kaydırdıkça küçülüp navbar'daki yerine oturur.
  // En üstte hero logosu (bardağın arkasında) görünür; kaydırma başlayınca aynı
  // konumdan navbar logosu devralır ve yerine doğru süzülür.
  const slot = useRef<HTMLAnchorElement>(null);
  const fly = useRef<HTMLSpanElement>(null);
  const home = pathname === "/";
  useEffect(() => {
    const f = fly.current;
    const a = slot.current;
    if (!f || !a || !home) return;
    let raf = 0;
    let hero: HTMLElement | null = null;
    const update = () => {
      raf = 0;
      if (!hero || !hero.isConnected) hero = document.querySelector<HTMLElement>(".hero__logo");
      const y = window.scrollY;
      if (!hero) {
        f.style.opacity = "1";
        f.style.transform = "";
        return;
      }
      if (y <= 0) {
        f.style.opacity = "0";
        f.style.transform = "";
        hero.style.visibility = "";
        return;
      }
      hero.style.visibility = "hidden";
      f.style.opacity = "1";
      const dist = Math.max(140, Math.min(280, window.innerHeight * 0.32));
      const p = Math.min(1, y / dist);
      if (p >= 1) {
        f.style.transform = "";
        return;
      }
      const k = 1 - p * p * (3 - 2 * p);
      const ra = a.getBoundingClientRect();
      const rb = hero.getBoundingClientRect();
      const dx = rb.left + rb.width / 2 - (ra.left + ra.width / 2);
      const dy = rb.top + rb.height / 2 - (ra.top + ra.height / 2);
      const sc = 1 + (rb.width / ra.width - 1) * k;
      f.style.transform = `translate(${dx * k}px, ${dy * k}px) scale(${sc})`;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      f.style.opacity = "";
      f.style.transform = "";
      if (hero) hero.style.visibility = "";
    };
  }, [home]);

  const link = (n: (typeof NAV)[number]) => (
    <Link key={n.href} href={n.href} className="nav__link">
      {n.label}
    </Link>
  );
  const burger = (
    <button className="icon-btn burger" onClick={() => setMenu((m) => !m)} aria-label="Menüyü aç" aria-expanded={menu}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
        {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
      </svg>
    </button>
  );

  return (
    <header className={`header header--${menu ? "solid" : mode} ${home ? "header--home" : ""}`}>
      <div className="header__inner">
        <div className="header__side header__side--l">
          {burger}
          <span className="currency">
            ₺ TRY
            <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M3 4.5l3 3 3-3" />
            </svg>
          </span>
          <nav className="nav nav--l" aria-label="Ana menü">
            {NAV.slice(0, 3).map(link)}
          </nav>
        </div>
        <Link href="/" className="header__logo" aria-label="Seyit Keçeci ana sayfa" ref={slot}>
          <span className="header__logo-fly" ref={fly}>
            <Logo height={90} />
          </span>
        </Link>
        <div className="header__side header__side--r">
          <nav className="nav nav--r" aria-label="Ana menü devamı">
            {NAV.slice(3).map(link)}
          </nav>
          <nav className={`nav nav--panel ${menu ? "nav--open" : ""}`} aria-label="Mobil menü">
            {NAV.map(link)}
          </nav>
          <div className="header__actions">
          <Link href="/urunler" className="icon-btn" aria-label="Ürün ara">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4">
              <circle cx="10.5" cy="10.5" r="7" />
              <path d="M20 20l-4.5-4.5" strokeLinecap="round" />
            </svg>
          </Link>
          <button className="icon-btn cart-btn" onClick={() => setOpen(true)} aria-label={`Sepet, ${count} ürün`}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4">
              <rect x="4" y="5" width="16" height="15" rx="3" />
              <path d="M9 9a3 3 0 006 0" />
            </svg>
            {count > 0 && <span className="cart-btn__count">{count}</span>}
          </button>
          </div>
        </div>
      </div>
    </header>
  );
}
