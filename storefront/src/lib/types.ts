export type ArtKind =
  | "bottle"
  | "jar"
  | "tray"
  | "cheese"
  | "wheel"
  | "lor"
  | "butter"
  | "cream"
  | "cup"
  | "basket"
  | "board"
  | "crate";

export type Variant = {
  id: string;
  name: string; // örn. "500 g", "1 kg"
  price: number; // TRY, kampanya varsa indirimli fiyat
  priceUndiscounted?: number; // kampanya öncesi fiyat (yalnızca indirim varsa dolu)
  inStock: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  description: string; // düz metin (meta açıklaması vb.)
  descriptionHtml?: string; // biçimlendirilmiş, temizlenmiş HTML (Saleor'dan); yoksa description kullanılır
  imageUrl?: string | null;
  art: ArtKind;
  tone: string; // illüstrasyon arka plan rengi
  tag?: string; // illüstrasyondaki etiketin alt yazısı (örn. "MANDA")
  variants: Variant[];
  badge?: string;
  /** Dashboard'daki ürün özellikleri (slug → değer): saklama, icindekiler, raf-omru, katki */
  facts?: Record<string, string>;
};

/** Kategori slug'ı. Kategoriler Saleor'dan gelir; aşağıdaki liste yalnızca yedektir. */
export type CategorySlug = string;

export type Category = { slug: string; name: string; blurb: string };

/** Yedek kategori listesi (Saleor'a ulaşılamazsa). Asıl liste Dashboard > Katalog > Kategoriler. */
export const CATEGORIES: Category[] = [
  { slug: "sut", name: "Süt", blurb: "Her sabah sağılan, aynı gün şişelenen." },
  { slug: "yogurt-ayran", name: "Yoğurt & Ayran", blurb: "Ev mayası, bol kaymak, ekşi tadında." },
  { slug: "peynir", name: "Peynir", blurb: "Taze beyazdan dinlenmiş kaşara." },
  { slug: "tereyagi-kaymak", name: "Tereyağı & Kaymak", blurb: "Yayıkta çalkalanan, kat kat kaymak." },
  { slug: "kahvalti-setleri", name: "Kahvaltı Setleri", blurb: "Tek kutuda eksiksiz bir sofra." },
];

export type CartLine = {
  variantId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  price: number;
  quantity: number;
  art: ArtKind;
  tone: string;
  imageUrl?: string | null;
};

export const formatTRY = (n: number) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n);

/** Kampanya varsa indirim yüzdesi (yuvarlanmış), yoksa 0. */
export const discountPercent = (v?: Pick<Variant, "price" | "priceUndiscounted">) =>
  v?.priceUndiscounted && v.priceUndiscounted > v.price ? Math.round((1 - v.price / v.priceUndiscounted) * 100) : 0;
