/**
 * Türkiye illeri — Saleor'un adres doğrulamasında (i18naddress, TR) kullandığı yazımla BİREBİR aynı.
 * Saleor bu listede olmayan yazımı reddeder (ör. "izmir", "Afyonkarahisar"); bu yüzden il serbest metin değil seçim.
 * Kaynak: docker compose exec api python -c "from i18naddress import load_validation_data; print(load_validation_data('TR')['TR']['sub_keys'])"
 */
export const TR_ILLER = [
  "Adana", "Adıyaman", "Afyon", "Ağrı", "Aksaray", "Amasya", "Ankara", "Antalya", "Ardahan", "Artvin", "Aydın",
  "Balıkesir", "Bartın", "Batman", "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale",
  "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir",
  "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir", "Kahramanmaraş",
  "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri", "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli",
  "Konya", "Kütahya", "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu",
  "Osmaniye", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat",
  "Trabzon", "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak",
] as const;

/** Görünen ad (Saleor "Afyon" bekler; müşteriye resmi adı gösteriyoruz). */
export const ilLabel = (il: string) => (il === "Afyon" ? "Afyonkarahisar" : il);
