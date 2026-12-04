"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { SITE } from "@/lib/site";
import { formatTRY } from "@/lib/types";
import { useCart } from "./CartProvider";
import ProductArt from "./ProductArt";

/** Sepet çubuğundaki tahmini eşik; kesin kargo ücretini ödeme sayfasında Saleor hesaplar. */
export const FREE_SHIPPING_LIMIT = SITE.freeShippingFrom;

export default function CartDrawer() {
  const { open, setOpen, lines, subtotal, setQty, remove } = useCart();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = open ? "hidden" : "";
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const left = Math.max(0, FREE_SHIPPING_LIMIT - subtotal);

  // Telefonda alttan açılan panel: tutma çubuğundan / başlıktan aşağı sürükleyince kapanır.
  const sheet = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    if (!window.matchMedia("(max-width: 560px)").matches) return;
    drag.current = { y: e.touches[0].clientY, dy: 0 };
    sheet.current?.classList.add("drawer--drag");
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!drag.current || !sheet.current) return;
    drag.current.dy = Math.max(0, e.touches[0].clientY - drag.current.y);
    sheet.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const onTouchEnd = () => {
    if (!drag.current || !sheet.current) return;
    const close = drag.current.dy > Math.min(120, sheet.current.offsetHeight * 0.25);
    drag.current = null;
    sheet.current.classList.remove("drawer--drag");
    sheet.current.style.transform = "";
    if (close) setOpen(false);
  };
  const dragProps = { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: onTouchEnd };

  return (
    <>
      <div className={`scrim ${open ? "scrim--on" : ""}`} onClick={() => setOpen(false)} aria-hidden />
      <aside ref={sheet} className={`drawer ${open ? "drawer--open" : ""}`} aria-label="Sepet" aria-hidden={!open}>
        <div className="drawer__grab" aria-hidden {...dragProps} />
        <div className="drawer__head" {...dragProps}>
          <h2 className="drawer__title">
            Sepetiniz <em>({lines.length})</em>
          </h2>
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Sepeti kapat">
            ✕
          </button>
        </div>

        <div className="ship-meter">
          <p>{left > 0 ? <>Ücretsiz soğuk zincir kargo için <b>{formatTRY(left)}</b> daha ekleyin.</> : <>Kargonuz <b>ücretsiz</b>.</>}</p>
          <div className="ship-meter__bar">
            <span style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_LIMIT) * 100)}%` }} />
          </div>
        </div>

        <div className="drawer__lines">
          {lines.length === 0 && (
            <div className="empty">
              <p>Sepetiniz şimdilik boş.</p>
              <Link href="/urunler" className="btn btn--accent" onClick={() => setOpen(false)}>
                Alışverişe başla ↗
              </Link>
            </div>
          )}
          {lines.map((l) => (
            <div className="line" key={l.variantId}>
              <div className="line__img">
                {l.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.imageUrl} alt="" />
                ) : (
                  <ProductArt kind={l.art} tone={l.tone} />
                )}
              </div>
              <div className="line__info">
                <Link href={`/urun/${l.productSlug}`} className="line__name" onClick={() => setOpen(false)}>
                  {l.productName}
                </Link>
                <span className="line__variant">{l.variantName}</span>
                <div className="qty">
                  <button onClick={() => setQty(l.variantId, l.quantity - 1)} aria-label="Azalt">
                    −
                  </button>
                  <span>{l.quantity}</span>
                  <button onClick={() => setQty(l.variantId, l.quantity + 1)} aria-label="Arttır">
                    +
                  </button>
                </div>
              </div>
              <div className="line__right">
                <span>{formatTRY(l.price * l.quantity)}</span>
                <button className="link-btn" onClick={() => remove(l.variantId)}>
                  Kaldır
                </button>
              </div>
            </div>
          ))}
        </div>

        {lines.length > 0 && (
          <div className="drawer__foot">
            <div className="sum-row">
              <span>Ara toplam</span>
              <b>{formatTRY(subtotal)}</b>
            </div>
            <p className="muted small">Kargo ve teslimat günü bir sonraki adımda seçilir.</p>
            <Link href="/odeme" className="btn btn--dark btn--block" onClick={() => setOpen(false)}>
              Siparişi tamamla ↗
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
