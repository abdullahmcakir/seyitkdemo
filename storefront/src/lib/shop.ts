/** Mağaza (/urunler) filtre parametreleri — sunucu ve istemci tarafında ortak. */
export type ShopParams = { kategori?: string; ara?: string; sirala?: string; stok?: string; indirim?: string };

export const SORTS = [
  { value: "", label: "Önerilen" },
  { value: "fiyat-artan", label: "Fiyat: düşükten yükseğe" },
  { value: "fiyat-azalan", label: "Fiyat: yüksekten düşüğe" },
  { value: "indirim", label: "En yüksek indirim" },
  { value: "ad", label: "Ada göre (A–Z)" },
];

/** Verilen parametrelerle /urunler adresini kurar; boş değerleri atar. */
export function shopHref(params: ShopParams) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/urunler?${s}` : "/urunler";
}
