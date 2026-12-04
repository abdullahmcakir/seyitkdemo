"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import {
  applyPromo,
  PAYMENT_METHODS,
  placeOrder,
  removePromo,
  syncCheckout,
  type CheckoutForm,
  type CheckoutSummary,
  type InvoiceInfo,
  type PaymentMethodId,
} from "@/lib/checkout";
import { SITE, whatsappLink } from "@/lib/site";
import { ilLabel, TR_ILLER } from "@/lib/tr-iller";
import { formatTRY } from "@/lib/types";

const EMPTY: CheckoutForm = {
  email: "",
  firstName: "",
  lastName: "",
  phone: "",
  streetAddress1: "",
  city: "",
  cityArea: "",
  postalCode: "",
  note: "",
};

const isNetworkError = (msg: string) => /fetch|timed out|NetworkError|aborted|Failed to/i.test(msg);

export default function CheckoutPage() {
  const { lines, subtotal, clear, syncPrices } = useCart();
  const [f, setF] = useState<CheckoutForm>(EMPTY);
  const [invoiceType, setInvoiceType] = useState<"bireysel" | "kurumsal">("bireysel");
  const [corp, setCorp] = useState({ companyName: "", taxOffice: "", taxNumber: "" });
  const [payment, setPayment] = useState<PaymentMethodId>("kapida_odeme");
  const [consent, setConsent] = useState(false);

  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [promo, setPromo] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<string | null>(null);

  const set = (k: keyof CheckoutForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  // Sepet her değiştiğinde Saleor'daki checkout'u ve tutarları güncelle
  const linesSig = lines.map((l) => `${l.variantId}:${l.quantity}`).join("|");
  const reqId = useRef(0);
  const sync = useCallback(async () => {
    if (!lines.length) return;
    const my = ++reqId.current;
    setSyncing(true);
    setSyncError(null);
    try {
      const s = await syncCheckout(lines);
      if (my !== reqId.current) return;
      setSummary(s);
      syncPrices(Object.fromEntries(s.lines.map((l) => [l.variantId, l.unitPrice])));
    } catch (err) {
      if (my !== reqId.current) return;
      const msg = (err as Error).message;
      setSyncError(isNetworkError(msg) ? "Mağaza sunucusuna şu an ulaşılamıyor. Biraz sonra tekrar deneyin." : msg);
    } finally {
      if (my === reqId.current) setSyncing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesSig]);

  useEffect(() => {
    sync();
  }, [sync]);

  if (order) {
    return (
      <div className="page container success">
        <div className="success__badge">✓</div>
        <h1 className="display">
          Siparişiniz <span className="serif">alındı.</span>
        </h1>
        <p className="muted">
          Sipariş numaranız: <b>#{order}</b>.{" "}
          {SITE.orderEmailsEnabled
            ? "Onay e-postası kısa süre içinde gelecek."
            : "Siparişiniz hazırlanırken sizinle telefonla iletişime geçeceğiz."}
        </p>
        <Link href="/urunler" className="btn btn--accent">
          Alışverişe devam ↗
        </Link>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="page container success">
        <h1 className="display">
          Sepetiniz <span className="serif">boş.</span>
        </h1>
        <Link href="/urunler" className="btn btn--accent">
          Mağazaya git ↗
        </Link>
      </div>
    );
  }

  async function onApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    if (!summary || !promo.trim()) return;
    setPromoBusy(true);
    setPromoError(null);
    try {
      setSummary(await applyPromo(summary, promo));
      setPromo("");
    } catch (err) {
      setPromoError((err as Error).message);
    } finally {
      setPromoBusy(false);
    }
  }

  async function onRemovePromo() {
    if (!summary) return;
    setPromoBusy(true);
    setPromoError(null);
    try {
      setSummary(await removePromo(summary));
    } catch (err) {
      setPromoError((err as Error).message);
    } finally {
      setPromoBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!summary) return;
    if (invoiceType === "kurumsal" && !/^\d{10,11}$/.test(corp.taxNumber.trim())) {
      setError("Vergi numarası 10 haneli (şahıs şirketlerinde 11 haneli T.C. kimlik no) olmalıdır.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const invoice: InvoiceInfo = invoiceType === "kurumsal" ? { type: "kurumsal", ...corp } : { type: "bireysel" };
      const { orderNumber } = await placeOrder(summary, f, invoice, payment);
      clear();
      setOrder(orderNumber);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const msg = (err as Error).message;
      setError(isNetworkError(msg) ? "Sipariş sunucusuna ulaşılamadı. Lütfen tekrar deneyin." : msg);
      sync(); // stok/fiyat değişmiş olabilir; özeti tazele
    } finally {
      setBusy(false);
    }
  }

  const unit = (variantId: string) => summary?.lines.find((l) => l.variantId === variantId);
  const canSubmit = !!summary && !syncing && !busy && consent && !(summary?.problems.length ?? 0);
  const wa = whatsappLink("Merhaba, sipariş vermek istiyorum.");

  return (
    <div className="page container">
      <h1 className="page-title">
        Ödeme <span className="serif muted">& teslimat</span>
      </h1>
      <div className="checkout">
        <form className="form" onSubmit={submit}>
          <h2>İletişim</h2>
          <label className="field">
            E-posta
            <input type="email" required value={f.email} onChange={set("email")} autoComplete="email" />
          </label>
          <label className="field">
            Telefon
            <input type="tel" required value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="05xx xxx xx xx" />
          </label>

          <h2>Teslimat adresi</h2>
          <div className="row">
            <label className="field">
              Ad
              <input required value={f.firstName} onChange={set("firstName")} autoComplete="given-name" />
            </label>
            <label className="field">
              Soyad
              <input required value={f.lastName} onChange={set("lastName")} autoComplete="family-name" />
            </label>
          </div>
          <label className="field">
            Adres
            <input required value={f.streetAddress1} onChange={set("streetAddress1")} autoComplete="street-address" placeholder="Mahalle, sokak, bina ve daire no" />
          </label>
          <div className="row">
            <label className="field">
              İl
              <select required value={f.city} onChange={set("city")} autoComplete="address-level1">
                <option value="" disabled>
                  Seçin
                </option>
                {TR_ILLER.map((il) => (
                  <option key={il} value={il}>
                    {ilLabel(il)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              İlçe
              <input required value={f.cityArea} onChange={set("cityArea")} autoComplete="address-level2" />
            </label>
          </div>
          <label className="field">
            Posta kodu
            <input required value={f.postalCode} onChange={set("postalCode")} autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}" title="5 haneli posta kodu" />
          </label>

          <h2>Fatura</h2>
          <div className="seg" role="radiogroup" aria-label="Fatura tipi">
            {(["bireysel", "kurumsal"] as const).map((t) => (
              <button
                type="button"
                key={t}
                role="radio"
                aria-checked={invoiceType === t}
                className={`seg__opt ${invoiceType === t ? "seg__opt--on" : ""}`}
                onClick={() => setInvoiceType(t)}
              >
                {t === "bireysel" ? "Bireysel" : "Kurumsal"}
              </button>
            ))}
          </div>
          {invoiceType === "kurumsal" ? (
            <>
              <label className="field">
                Firma unvanı
                <input required value={corp.companyName} onChange={(e) => setCorp((c) => ({ ...c, companyName: e.target.value }))} autoComplete="organization" />
              </label>
              <div className="row">
                <label className="field">
                  Vergi dairesi
                  <input required value={corp.taxOffice} onChange={(e) => setCorp((c) => ({ ...c, taxOffice: e.target.value }))} />
                </label>
                <label className="field">
                  Vergi no
                  <input required value={corp.taxNumber} onChange={(e) => setCorp((c) => ({ ...c, taxNumber: e.target.value }))} inputMode="numeric" pattern="[0-9]{10,11}" title="10 haneli vergi no veya 11 haneli T.C. kimlik no" />
                </label>
              </div>
              <p className="muted small">Fatura teslimat adresine düzenlenir.</p>
            </>
          ) : (
            <p className="muted small">Fatura, teslimat bilgilerinizle adınıza düzenlenir.</p>
          )}

          <label className="field">
            Sipariş notu (isteğe bağlı)
            <textarea rows={3} value={f.note} onChange={set("note")} placeholder="Teslimat saati tercihi vb." />
          </label>

          <h2>Ödeme</h2>
          <div className="pay-options" role="radiogroup" aria-label="Ödeme yöntemi">
            {PAYMENT_METHODS.map((m) => (
              <label key={m.id} className={`pay-opt ${payment === m.id ? "pay-opt--on" : ""}`}>
                <input type="radio" name="payment" value={m.id} checked={payment === m.id} onChange={() => setPayment(m.id)} />
                <span>
                  <b>{m.label}</b>
                  <small>{m.description}</small>
                </span>
              </label>
            ))}
          </div>
          <p className="muted small">Online kart ödemesi yakında.</p>

          <label style={{ display: "flex", gap: 10, fontSize: 14, alignItems: "start" }}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>
              <Link href="/sayfa/mesafeli-satis" style={{ textDecoration: "underline" }} target="_blank">
                Mesafeli satış sözleşmesini
              </Link>{" "}
              ve{" "}
              <Link href="/sayfa/kvkk" style={{ textDecoration: "underline" }} target="_blank">
                KVKK aydınlatma metnini
              </Link>{" "}
              okudum, kabul ediyorum.
            </span>
          </label>

          {error && <div className="alert">{error}</div>}
          <button className="btn btn--dark btn--block" disabled={!canSubmit} type="submit">
            {busy ? "Gönderiliyor…" : summary ? `Siparişi onayla · ${formatTRY(summary.total)} ↗` : "Siparişi onayla ↗"}
          </button>
        </form>

        <aside className={`summary ${syncing ? "summary--busy" : ""}`} aria-label="Sipariş özeti" aria-busy={syncing}>
          <h2 style={{ fontSize: 22 }}>Sipariş özeti</h2>
          {lines.map((l) => {
            const u = unit(l.variantId);
            const sale = u && u.undiscountedUnitPrice > u.unitPrice + 0.001;
            return (
              <div key={l.variantId} className="sum-row" style={{ fontSize: 15 }}>
                <span>
                  {l.quantity} × {l.productName} <span className="muted">({l.variantName})</span>
                </span>
                <span className="price">
                  {sale && <s className="price__was">{formatTRY(u!.undiscountedUnitPrice * l.quantity)}</s>}
                  <span className={sale ? "price__now sale" : ""}>{formatTRY(u ? u.total : l.price * l.quantity)}</span>
                </span>
              </div>
            );
          })}

          <hr className="sum-hr" />

          {/* Kupon */}
          {summary?.voucherCode ? (
            <div className="coupon coupon--on">
              <span>
                Kupon <b>{summary.voucherCode}</b> uygulandı
              </span>
              <button type="button" className="link-btn" onClick={onRemovePromo} disabled={promoBusy}>
                Kaldır
              </button>
            </div>
          ) : (
            <form className="coupon" onSubmit={onApplyPromo}>
              <input
                value={promo}
                onChange={(e) => setPromo(e.target.value)}
                placeholder="Kupon kodu"
                aria-label="Kupon kodu"
                autoCapitalize="characters"
                disabled={!summary || promoBusy}
              />
              <button type="submit" className="btn btn--sm btn--ghost" disabled={!summary || promoBusy || !promo.trim()}>
                {promoBusy ? "…" : "Uygula"}
              </button>
            </form>
          )}
          {promoError && <div className="alert alert--sm">{promoError}</div>}

          <hr className="sum-hr" />

          {summary ? (
            <>
              <div className="sum-row" style={{ fontSize: 15 }}>
                <span>Ara toplam</span>
                <span>{formatTRY(summary.undiscountedSubtotal)}</span>
              </div>
              {summary.discount > 0 && (
                <div className="sum-row sum-row--discount" style={{ fontSize: 15 }}>
                  <span>İndirim{summary.discountName ? ` (${summary.discountName})` : ""}</span>
                  <span>−{formatTRY(summary.discount)}</span>
                </div>
              )}
              <div className="sum-row" style={{ fontSize: 15 }}>
                <span>
                  Soğuk zincir kargo
                  {summary.deliveryDays && <span className="muted"> · {summary.deliveryDays}</span>}
                </span>
                <span>{summary.shipping === null ? "—" : summary.shipping === 0 ? "Ücretsiz" : formatTRY(summary.shipping)}</span>
              </div>
              {summary.shipping !== null && summary.shipping > 0 && summary.freeShippingFrom && (
                <p className="muted small" style={{ margin: 0 }}>
                  {formatTRY(Math.max(0, summary.freeShippingFrom - summary.subtotal))} daha ekleyin, kargo ücretsiz olsun.
                </p>
              )}
              <div className="sum-row">
                <b>Toplam</b>
                <b>{formatTRY(summary.total)}</b>
              </div>
              <p className="muted small" style={{ margin: 0 }}>Fiyatlara KDV dahildir.</p>
            </>
          ) : (
            <>
              <div className="sum-row" style={{ fontSize: 15 }}>
                <span>Ara toplam</span>
                <span>{formatTRY(subtotal)}</span>
              </div>
              <p className="muted small">{syncError ? "" : "Kargo ve indirimler hesaplanıyor…"}</p>
            </>
          )}

          {summary?.problems.map((p) => (
            <div className="alert alert--sm" key={p}>
              {p} Sepetinizi güncelleyin.
            </div>
          ))}
          {syncError && (
            <div className="alert alert--sm">
              {syncError}{" "}
              <button type="button" className="link-btn" onClick={sync}>
                Tekrar dene
              </button>
              {wa && (
                <>
                  {" "}
                  veya{" "}
                  <a href={wa} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>
                    WhatsApp&apos;tan sipariş verin
                  </a>
                  .
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
