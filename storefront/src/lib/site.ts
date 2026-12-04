/**
 * Sitede görünen firma ve iletişim bilgileri — tek yer.
 * Boş bırakılan alanlar sitede gösterilmez (ör. sosyal medya linki yoksa ikon çıkmaz).
 *
 * Fatura/e-posta için kullanılan resmi firma bilgileri ise Saleor'dadır:
 * backend/magaza-ayarlari.json > firma  (bkz. docs/ENTEGRASYON-HAZIRLIK.md)
 */
type SiteConfig = {
  name: string;
  tagline: string;
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  legal: { title: string; mersis: string; taxOffice: string; taxNumber: string };
  socials: { instagram: string; facebook: string; x: string };
  freeShippingFrom: number;
  orderEmailsEnabled: boolean;
};

export const SITE: SiteConfig = {
  name: "Seyit Keçeci Süt Ürünleri",
  tagline: "Seyit Keçeci Süt Ürünleri — çiftlikten sofraya.",

  // TODO: gerçek iletişim bilgileri
  phone: "", // örn. "+90 (5xx) xxx xx xx"
  email: "", // örn. "siparis@alanadiniz.com"
  whatsapp: "", // ülke kodlu, sadece rakam: "905xxxxxxxxx"
  address: "", // açık adres (footer'da gösterilir)

  // Mesafeli satış / fatura için yasal bilgiler (footer altında gösterilir)
  legal: {
    title: "", // ticaret unvanı
    mersis: "",
    taxOffice: "",
    taxNumber: "",
  },

  socials: {
    instagram: "",
    facebook: "",
    x: "",
  },

  /** Sepet çubuğundaki "ücretsiz kargoya X TL kaldı" hesabı. Kesin ücreti ödeme sayfasında Saleor hesaplar;
   *  Dashboard'da kargo kuralını değiştirirseniz bu sayıyı da güncelleyin. */
  freeShippingFrom: 750,

  /** Müşteri e-postaları açıldığında true yapın (bkz. rehber, "E-posta" bölümü). */
  orderEmailsEnabled: false,
};

export const whatsappLink = (text?: string) =>
  SITE.whatsapp ? `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}` : "";
