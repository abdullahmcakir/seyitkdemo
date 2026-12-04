"use client";

import { saleorFetch, SALEOR_CHANNEL } from "./saleor";
import { SITE } from "./site";
import { formatTRY, type CartLine } from "./types";

/**
 * Ödeme akışı — tüm tutarlar (kampanya, kupon, kargo, toplam) Saleor'da hesaplanır.
 *
 * 1. syncCheckout(): sepet Saleor checkout'una aktarılır; kargo yöntemi seçilir, özet döner.
 * 2. applyPromo()/removePromo(): kupon kodu.
 * 3. placeOrder(): adres + fatura bilgileri yazılır, sipariş tamamlanır.
 *
 * Ödeme yöntemleri: şimdilik yalnızca kapıda ödeme ("allowUnpaidOrders" kanal ayarı).
 * Online ödeme eklenirken PAYMENT_METHODS'a yöntem eklenip placeOrder'da
 * Saleor Transactions API (transactionInitialize/transactionProcess) çağrılacak — bkz. docs/ENTEGRASYON-HAZIRLIK.md
 */

export type PaymentMethodId = "kapida_odeme";
export const PAYMENT_METHODS: { id: PaymentMethodId; label: string; description: string }[] = [
  { id: "kapida_odeme", label: "Kapıda ödeme", description: "Teslimatta nakit veya kartla ödeyin." },
];

export type CheckoutForm = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  streetAddress1: string;
  city: string; // il
  cityArea: string; // ilçe
  postalCode: string;
  note: string;
};

export type InvoiceInfo =
  | { type: "bireysel" }
  | { type: "kurumsal"; companyName: string; taxOffice: string; taxNumber: string };

export type SummaryLine = {
  variantId: string;
  quantity: number;
  unitPrice: number;
  undiscountedUnitPrice: number;
  total: number;
};

export type CheckoutSummary = {
  id: string;
  lines: SummaryLine[];
  undiscountedSubtotal: number;
  subtotal: number;
  shipping: number | null; // null: kargo yöntemi bulunamadı
  shippingName: string | null;
  deliveryDays: string | null; // "1–2 iş günü"
  freeShippingFrom: number | null; // ücretsiz kargo eşiği (Saleor kuralından)
  discount: number; // kampanya + kupon toplam indirimi
  discountName: string | null;
  voucherCode: string | null;
  total: number;
  problems: string[];
};

type Err = { field: string | null; message: string | null; code?: string };
type Money = { amount: number };

type RawShippingMethod = {
  id: string;
  name: string;
  active: boolean;
  price: Money;
  minimumDeliveryDays: number | null;
  maximumDeliveryDays: number | null;
};
/** Saleor 3.23+: checkout'a atanmış/atanabilir teslimat seçeneği (Delivery). */
type RawDelivery = { id: string; shippingMethod: RawShippingMethod | null };

type RawCheckout = {
  id: string;
  voucherCode: string | null;
  discountName: string | null;
  totalPrice: { gross: Money };
  subtotalPrice: { gross: Money };
  shippingPrice: { gross: Money };
  delivery: RawDelivery | null;
  lines: {
    quantity: number;
    variant: { id: string; name: string; product: { name: string } };
    unitPrice: { gross: Money };
    undiscountedUnitPrice: Money;
    totalPrice: { gross: Money };
    undiscountedTotalPrice: Money;
  }[];
  problems: { __typename: string; availableQuantity?: number; line?: { variant: { product: { name: string }; name: string } } }[] | null;
};

const DELIVERY_FIELDS = /* GraphQL */ `
  id
  shippingMethod { id name active price { amount } minimumDeliveryDays maximumDeliveryDays }
`;

const CHECKOUT_FIELDS = /* GraphQL */ `
  id
  voucherCode
  discountName
  totalPrice { gross { amount } }
  subtotalPrice { gross { amount } }
  shippingPrice { gross { amount } }
  delivery { ${DELIVERY_FIELDS} }
  lines {
    quantity
    variant { id name product { name } }
    unitPrice { gross { amount } }
    undiscountedUnitPrice { amount }
    totalPrice { gross { amount } }
    undiscountedTotalPrice { amount }
  }
  problems {
    __typename
    ... on CheckoutLineProblemInsufficientStock { availableQuantity line { variant { name product { name } } } }
    ... on CheckoutLineProblemVariantNotAvailable { line { variant { name product { name } } } }
  }
`;

// ---------------------------------------------------------------------------
// Yerel durum: aynı sepet için aynı Saleor checkout'unu kullan, kuponu hatırla

const STORE_KEY = "sk-checkout-v1";
type Stored = { id: string; key: string; promo?: string | null };

const linesKey = (lines: CartLine[]) =>
  lines
    .map((l) => `${l.variantId}:${l.quantity}`)
    .sort()
    .join("|");

function readStored(): Stored | null {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "null");
  } catch {
    return null;
  }
}
function writeStored(s: Stored | null) {
  try {
    if (s) localStorage.setItem(STORE_KEY, JSON.stringify(s));
    else localStorage.removeItem(STORE_KEY);
  } catch {}
}

// ---------------------------------------------------------------------------
// Hata mesajları

const ERROR_TR: Record<string, string> = {
  VOUCHER_NOT_APPLICABLE: "Bu kupon kodu sepetinize uygulanamıyor (kullanılmış, süresi dolmuş veya koşulları sağlanmıyor olabilir).",
  INVALID: "Girilen bilgilerden biri geçersiz.",
  NOT_FOUND: "Kupon kodu bulunamadı.",
  INSUFFICIENT_STOCK: "Sepetinizdeki bazı ürünler için yeterli stok kalmadı.",
  PRODUCT_UNAVAILABLE_FOR_PURCHASE: "Sepetinizdeki bir ürün şu an satışta değil.",
  UNAVAILABLE_VARIANT_IN_CHANNEL: "Sepetinizdeki bir ürün artık satılmıyor.",
  QUANTITY_GREATER_THAN_LIMIT: "Bir üründen izin verilenden fazla eklediniz.",
  SHIPPING_METHOD_NOT_APPLICABLE: "Seçilen kargo yöntemi bu adrese uygun değil.",
  DELIVERY_METHOD_NOT_APPLICABLE: "Seçilen kargo yöntemi bu adrese uygun değil.",
  SHIPPING_METHOD_NOT_SET: "Bu adrese uygun kargo yöntemi bulunamadı.",
  EMAIL_NOT_SET: "E-posta adresi gerekli.",
  REQUIRED: "Zorunlu bir alan eksik.",
};

const FIELD_TR: Record<string, string> = {
  postalCode: "Posta kodu",
  phone: "Telefon",
  city: "İl",
  cityArea: "İlçe",
  streetAddress1: "Adres",
  countryArea: "İl",
  email: "E-posta",
  promoCode: "Kupon kodu",
};

function check(errors: Err[] | undefined) {
  if (!errors?.length) return;
  const msgs = errors.map((e) => {
    if (e.field === "promoCode" && (e.code === "INVALID" || e.code === "NOT_FOUND")) return "Bu kupon kodu geçerli değil.";
    if (e.field === "postalCode" && e.code === "INVALID") return "Posta kodu seçilen ille uyuşmuyor; lütfen kontrol edin.";
    if (e.field === "phone" && e.code === "INVALID") return "Telefon numarası geçersiz (örn. 05xx xxx xx xx).";
    const field = e.field ? FIELD_TR[e.field] : null;
    const base = (e.code && ERROR_TR[e.code]) || e.message || "Beklenmeyen bir hata oluştu.";
    return field && (e.code === "INVALID" || e.code === "REQUIRED") ? `${field}: ${base}` : base;
  });
  throw new Error([...new Set(msgs)].join(" "));
}

// ---------------------------------------------------------------------------
// Saleor çağrıları

async function fetchCheckout(id: string): Promise<RawCheckout | null> {
  const d = await saleorFetch<{ checkout: RawCheckout | null }>(`query($id: ID!) { checkout(id: $id) { ${CHECKOUT_FIELDS} } }`, { id });
  return d.checkout;
}

async function createCheckout(lines: CartLine[]): Promise<RawCheckout> {
  const d = await saleorFetch<{ checkoutCreate: { checkout: RawCheckout | null; errors: Err[] } }>(
    `mutation($input: CheckoutCreateInput!) {
      checkoutCreate(input: $input) { checkout { ${CHECKOUT_FIELDS} } errors { field message code } }
    }`,
    {
      input: {
        channel: SALEOR_CHANNEL,
        lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        // Adres henüz bilinmiyor: yalnızca ülke ile kargo seçenekleri/tutarları hesaplanır
        shippingAddress: { country: "TR" },
        validationRules: { shippingAddress: { checkRequiredFields: false, checkFieldsFormat: false } },
      },
    }
  );
  check(d.checkoutCreate.errors);
  return d.checkoutCreate.checkout!;
}

const DELIVERY_PROBLEMS = new Set(["CheckoutProblemDeliveryMethodStale", "CheckoutProblemDeliveryMethodInvalid"]);

/**
 * Teslimat seçeneklerini Saleor'a hesaplatır ve en ucuz geçerli olanı seçer
 * (750 TL üzeri ücretsiz kural Saleor'da tanımlı). Saleor 3.23+ akışı:
 * deliveryOptionsCalculate → Delivery listesi → checkoutDeliveryMethodUpdate(Delivery ID).
 * Sepet, kupon veya adres değiştikten sonra çağrılmalıdır.
 */
async function ensureDelivery(c: RawCheckout): Promise<RawCheckout> {
  const calc = await saleorFetch<{ deliveryOptionsCalculate: { deliveries: RawDelivery[] | null; errors: Err[] } }>(
    `mutation($id: ID!) {
      deliveryOptionsCalculate(id: $id) { deliveries { ${DELIVERY_FIELDS} } errors { field message code } }
    }`,
    { id: c.id }
  );
  check(calc.deliveryOptionsCalculate.errors);
  const best = (calc.deliveryOptionsCalculate.deliveries ?? [])
    .filter((d) => d.shippingMethod && d.shippingMethod.active !== false)
    .sort((a, b) => a.shippingMethod!.price.amount - b.shippingMethod!.price.amount)[0];
  if (!best) return c;

  const needsAttention = (c.problems ?? []).some((p) => DELIVERY_PROBLEMS.has(p.__typename));
  if (c.delivery?.shippingMethod?.id === best.shippingMethod!.id && !needsAttention) return c;

  const d = await saleorFetch<{ checkoutDeliveryMethodUpdate: { checkout: RawCheckout | null; errors: Err[] } }>(
    `mutation($id: ID!, $m: ID!) {
      checkoutDeliveryMethodUpdate(id: $id, deliveryMethodId: $m) { checkout { ${CHECKOUT_FIELDS} } errors { field message code } }
    }`,
    { id: c.id, m: best.id }
  );
  check(d.checkoutDeliveryMethodUpdate.errors);
  return d.checkoutDeliveryMethodUpdate.checkout!;
}

function toSummary(c: RawCheckout): CheckoutSummary {
  const undiscountedSubtotal = c.lines.reduce((s, l) => s + l.undiscountedTotalPrice.amount, 0);
  const dm = c.delivery?.shippingMethod ?? null;
  const hasDelivery = !!dm;
  const shipping = hasDelivery ? c.shippingPrice.gross.amount : null;
  const total = c.totalPrice.gross.amount;
  const days =
    dm?.minimumDeliveryDays && dm?.maximumDeliveryDays
      ? dm.minimumDeliveryDays === dm.maximumDeliveryDays
        ? `${dm.minimumDeliveryDays} iş günü`
        : `${dm.minimumDeliveryDays}–${dm.maximumDeliveryDays} iş günü`
      : null;
  // "X TL daha ekleyin" ipucu. Saleor 3.23 kargo kurallarının fiyat aralığını mağaza API'sinde
  // vermediği için eşik site.ts'ten okunur (Saleor'daki kural ile aynı tutulmalı: seed.py FREE_SHIPPING_FROM).
  // Kargo ücretinin kendisi her zaman Saleor'dan gelir.
  const freeFrom = shipping && shipping > 0 && SITE.freeShippingFrom ? SITE.freeShippingFrom : null;
  const discount = Math.max(0, Math.round((undiscountedSubtotal + (shipping ?? 0) - total) * 100) / 100);

  // Teslimat sorunları kullanıcıya gösterilmez; ensureDelivery() bunları kendisi düzeltir
  const problems = (c.problems ?? []).filter((p) => !DELIVERY_PROBLEMS.has(p.__typename)).map((p) => {
    const name = p.line ? `${p.line.variant.product.name} (${p.line.variant.name})` : "Bir ürün";
    return p.__typename === "CheckoutLineProblemInsufficientStock"
      ? `${name}: stokta yalnızca ${p.availableQuantity ?? 0} adet kaldı.`
      : `${name} artık satışta değil.`;
  });

  return {
    id: c.id,
    lines: c.lines.map((l) => ({
      variantId: l.variant.id,
      quantity: l.quantity,
      unitPrice: l.unitPrice.gross.amount,
      undiscountedUnitPrice: l.undiscountedUnitPrice.amount,
      total: l.totalPrice.gross.amount,
    })),
    undiscountedSubtotal,
    subtotal: c.subtotalPrice.gross.amount,
    shipping,
    shippingName: dm?.name ?? null,
    deliveryDays: days,
    freeShippingFrom: freeFrom,
    discount: discount >= 0.01 ? discount : 0,
    discountName: c.discountName,
    voucherCode: c.voucherCode,
    total,
    problems,
  };
}

// ---------------------------------------------------------------------------
// Dışa açık işlevler

/** Sepeti Saleor'a aktarır (değişmediyse mevcut checkout'u kullanır) ve özet döner. */
export async function syncCheckout(lines: CartLine[]): Promise<CheckoutSummary> {
  const key = linesKey(lines);
  const stored = readStored();
  let c: RawCheckout | null = null;

  if (stored?.id && stored.key === key) {
    c = await fetchCheckout(stored.id).catch(() => null); // süresi dolmuş/tamamlanmış olabilir
  }
  if (!c) {
    c = await createCheckout(lines);
    // Sepet değişince yeni checkout açılır; daha önce girilen kuponu tekrar uygula
    if (stored?.promo) {
      const r = await addPromo(c.id, stored.promo).catch(() => null);
      if (r) c = r;
    }
  }
  c = await ensureDelivery(c);
  writeStored({ id: c.id, key, promo: c.voucherCode ?? null });
  return toSummary(c);
}

async function addPromo(id: string, code: string): Promise<RawCheckout> {
  const d = await saleorFetch<{ checkoutAddPromoCode: { checkout: RawCheckout | null; errors: Err[] } }>(
    `mutation($id: ID!, $code: String!) {
      checkoutAddPromoCode(id: $id, promoCode: $code) { checkout { ${CHECKOUT_FIELDS} } errors { field message code } }
    }`,
    { id, code }
  );
  check(d.checkoutAddPromoCode.errors);
  return d.checkoutAddPromoCode.checkout!;
}

export async function applyPromo(summary: CheckoutSummary, code: string): Promise<CheckoutSummary> {
  let c = await addPromo(summary.id, code.trim().toUpperCase());
  c = await ensureDelivery(c); // indirim sonrası ücretsiz kargo eşiği değişebilir
  const s = readStored();
  if (s) writeStored({ ...s, promo: c.voucherCode });
  return toSummary(c);
}

export async function removePromo(summary: CheckoutSummary): Promise<CheckoutSummary> {
  if (!summary.voucherCode) return summary;
  const d = await saleorFetch<{ checkoutRemovePromoCode: { checkout: RawCheckout | null; errors: Err[] } }>(
    `mutation($id: ID!, $code: String!) {
      checkoutRemovePromoCode(id: $id, promoCode: $code) { checkout { ${CHECKOUT_FIELDS} } errors { field message code } }
    }`,
    { id: summary.id, code: summary.voucherCode }
  );
  check(d.checkoutRemovePromoCode.errors);
  const c = await ensureDelivery(d.checkoutRemovePromoCode.checkout!);
  const s = readStored();
  if (s) writeStored({ ...s, promo: null });
  return toSummary(c);
}

/** Adres ve fatura bilgilerini yazar, siparişi tamamlar. */
export async function placeOrder(
  summary: CheckoutSummary,
  f: CheckoutForm,
  invoice: InvoiceInfo,
  payment: PaymentMethodId
): Promise<{ orderNumber: string }> {
  const id = summary.id;
  // Saleor'un Türkiye adres formatı "06690 Çankaya/Ankara": ilçe → city, il → countryArea.
  // (cityArea TR formatında yok; oraya yazılan ilçe Saleor tarafından silinir.)
  const address = {
    firstName: f.firstName.trim(),
    lastName: f.lastName.trim(),
    phone: f.phone.trim(),
    streetAddress1: f.streetAddress1.trim(),
    city: f.cityArea.trim(),
    countryArea: f.city.trim(),
    postalCode: f.postalCode.trim(),
    country: "TR",
  };
  const billing = invoice.type === "kurumsal" ? { ...address, companyName: invoice.companyName.trim() } : address;

  const r = await saleorFetch<{
    checkoutEmailUpdate: { errors: Err[] };
    checkoutShippingAddressUpdate: { errors: Err[] };
    checkoutBillingAddressUpdate: { errors: Err[] };
  }>(
    `mutation($id: ID!, $email: String!, $ship: AddressInput!, $bill: AddressInput!) {
      checkoutEmailUpdate(id: $id, email: $email) { errors { field message code } }
      checkoutShippingAddressUpdate(id: $id, shippingAddress: $ship) { errors { field message code } }
      checkoutBillingAddressUpdate(id: $id, billingAddress: $bill) { errors { field message code } }
    }`,
    { id, email: f.email.trim(), ship: address, bill: billing }
  );
  check(r.checkoutEmailUpdate.errors);
  check(r.checkoutShippingAddressUpdate.errors);
  check(r.checkoutBillingAddressUpdate.errors);

  // Tam adres girildikten sonra kargo yöntemini tekrar doğrula
  const fresh = await fetchCheckout(id);
  if (!fresh) throw new Error("Sepetin süresi doldu, lütfen sayfayı yenileyin.");
  const final = toSummary(await ensureDelivery(fresh));

  // Müşterinin onayladığı tutar ile Saleor'un son tutarı aynı olmalı. Saleor, e-posta/adres girilince
  // uygulanamayan kuponu (ör. "her müşteri bir kez" ve bu e-posta daha önce kullanmış) SESSİZCE kaldırır;
  // bu durumda siparişi tamamlamayıp müşteriyi bilgilendiriyoruz (sayfa özeti tazeler).
  if (summary.voucherCode && !final.voucherCode) {
    throw new Error(
      `${summary.voucherCode} kuponu bu e-posta adresiyle daha önce kullanılmış ya da bu siparişe uygulanamıyor; indirim kaldırıldı. ` +
        `Yeni tutar ${formatTRY(final.total)}. Kontrol edip siparişi tekrar onaylayın.`
    );
  }
  if (Math.abs(final.total - summary.total) > 0.009) {
    throw new Error(
      `Sipariş tutarı güncellendi (${formatTRY(summary.total)} → ${formatTRY(final.total)}). Kontrol edip siparişi tekrar onaylayın.`
    );
  }

  // Sipariş üzerinde Dashboard'da görünecek ek bilgiler (fatura entegrasyonu da bunları okuyacak)
  const metadata = [
    { key: "odeme_yontemi", value: payment },
    { key: "fatura_tipi", value: invoice.type },
    ...(invoice.type === "kurumsal"
      ? [
          { key: "fatura_unvan", value: invoice.companyName.trim() },
          { key: "vergi_dairesi", value: invoice.taxOffice.trim() },
          { key: "vergi_no", value: invoice.taxNumber.trim() },
        ]
      : []),
    ...(f.note.trim() ? [{ key: "musteri_notu", value: f.note.trim() }] : []),
  ];

  const done = await saleorFetch<{ checkoutComplete: { order: { number: string } | null; errors: Err[] } }>(
    `mutation($id: ID!, $metadata: [MetadataInput!]) {
      checkoutComplete(id: $id, metadata: $metadata) { order { number } errors { field message code } }
    }`,
    { id, metadata }
  );
  check(done.checkoutComplete.errors);
  writeStored(null);
  return { orderNumber: done.checkoutComplete.order!.number };
}
