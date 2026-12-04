# Entegrasyon hazırlığı

Canlıya çıkmadan önce doldurulacak bilgiler ve ileride eklenecek entegrasyonların (ödeme, kargo, fatura, e-posta) nereye bağlanacağı.

Ayarların çoğu `backend/magaza-ayarlari.json` dosyasında durur. Doldurduktan sonra şu komutu çalıştırmanız yeterli:

```bash
cd backend
python seed.py --email <admin-email> --password <şifre>
```

Komut tekrar çalıştırılabilir. Boş alanları atlar, Dashboard'dan elle yaptığınız değişiklikleri (sayfa metinleri, koleksiyon, kupon) ezmez.

---

## 1. Şimdi doldurulabilecek bilgiler

| Ne | Nerede | Ne için |
|---|---|---|
| Firma unvanı, adres, telefon | `backend/magaza-ayarlari.json` → `firma` | Faturalar, müşteri e-postaları |
| Gönderen e-posta adresi | `backend/magaza-ayarlari.json` → `eposta.gonderenAdres` | Müşteri e-postalarının "kimden" alanı |
| KDV oranları | `backend/magaza-ayarlari.json` → `kdv.siniflar[].oran` | Faturadaki KDV ayrımı. Fiyatlar KDV dahil girildiği için satış fiyatı değişmez. Oranları mali müşavirinize onaylatın. |
| Sitedeki telefon, e-posta, WhatsApp, adres, sosyal medya | `storefront/src/lib/site.ts` | Footer ve ödeme sayfası. Boş olanlar sitede gösterilmez. |
| Ticaret unvanı, MERSİS, vergi dairesi/no | `storefront/src/lib/site.ts` → `legal` | Footer'ın alt satırı. Mesafeli satış için yasal zorunluluk. |
| KVKK, mesafeli satış, çerez, teslimat/iade metinleri | Dashboard → Modeling → Models | Şu an yer tutucu metin var. Hukuk danışmanıyla hazırlanmalı. |
| Ürün bilgileri (saklama, içindekiler, raf ömrü, katkı) | Dashboard → ürün → Attributes | Ürün sayfasındaki bilgi kutucukları. Boşsa genel varsayılan metin görünür. |

---

## 2. Panelde yapılmış ayarlar

- **Güvenlik:** Test amaçlı "Dummy" ödeme eklentisi kapatıldı. Bu eklenti parayı çekmeden siparişi "ödendi" sayıyordu. Kullanılmayan USD kanalı silindi.
- **Stok rezervasyonu:** Ödeme adımındaki ürünler 15 dakika müşteri adına ayrılır. Ürün başına en fazla 50 adet alınabilir.
- **Kargo:** Teslim süresi 1–2 iş günü olarak tanımlı. Ödeme sayfasında görünür.
- **Kupon:** `HOSGELDIN` (%15, her e-posta bir kez). Ana sayfada duyurulan kupon artık gerçekten çalışıyor.
- **Koleksiyon:** "Çok Satanlar" ana sayfayı besler. Dashboard → Katalog → Koleksiyonlar'dan değiştirilebilir.
- **Bilgi sayfaları:** KVKK, mesafeli satış ve diğerleri Dashboard → Modeling → Models'den düzenlenebilir.
- **Kategoriler:** Dashboard'da eklenen yeni kategori, ürünü olduğu anda sitedeki filtrelere ve ana sayfaya kendiliğinden gelir.
- **Zamanlayıcı:** `docker-compose.yml` içindeki `beat` servisi. Kampanya fiyatları, arama indeksi ve süresi dolan sepetlerin temizliği buna bağlı. Canlı sunucuda da mutlaka çalışmalı.

---

## 3. Siparişte toplanan ve entegrasyonlara aktarılacak bilgiler

Ödeme sayfası her siparişe şu bilgileri yazar (Dashboard → sipariş → Metadata):

| Anahtar | Örnek | Kullanacak entegrasyon |
|---|---|---|
| `odeme_yontemi` | `kapida_odeme` | Ödeme, muhasebe |
| `fatura_tipi` | `bireysel` / `kurumsal` | e-Arşiv / e-Fatura |
| `fatura_unvan`, `vergi_dairesi`, `vergi_no` | kurumsal ise | e-Fatura |
| `musteri_notu` | "Akşam teslim" | Kargo, operasyon |

Kurumsal siparişlerde firma unvanı ayrıca fatura adresinin "Company" alanına yazılır.

Adreslerde ilçe Saleor'un `city` alanında, il `countryArea` alanında durur. Bu Saleor'un Türkiye adres biçimidir ("06690 Çankaya/Ankara"). İl, ödeme sayfasında 81 ilden seçilir ve Saleor posta kodunun ille uyumunu denetler.

---

## 4. Gelecek entegrasyonlar

Saleor'da her entegrasyon bir **Saleor App** olarak yazılır: webhook'larla olayları dinleyen, API ile Saleor'a geri yazan küçük bir servis. Dashboard → Extensions → "Install external app" ile kurulur. Geliştirmede `backend/docker-compose.yml` dosyasına yeni bir servis olarak eklenir. Canlıda HTTPS adresi gerekir.

### Ödeme (iyzico, PayTR vb.)
- **Saleor tarafı:** Transactions API (`TRANSACTION_INITIALIZE_SESSION` / `TRANSACTION_PROCESS_SESSION` webhook'ları).
- **Site tarafı:** `storefront/src/lib/checkout.ts`
  - `PAYMENT_METHODS` listesine yeni yöntem eklenir.
  - `placeOrder` içinde `checkoutComplete`'ten önce `transactionInitialize` çağrılıp sağlayıcının 3D Secure formu açılır.
  - Ödeme sayfası (`app/odeme/page.tsx`) yöntem listesini zaten bu diziden çiziyor.
- **Kapıda ödeme** seçenek olarak kalabilir.
- **Sizden gerekecek:** sağlayıcıyla üye işyeri anlaşması, API anahtarı ve gizli anahtar (önce sandbox / test).

### Kargo
- **Saleor tarafı:** `ORDER_FULFILLED` / `FULFILLMENT_CREATED` webhook'u → uygulama kargo firmasında gönderi ve barkod oluşturur → `fulfillmentUpdateTracking` ile takip numarasını siparişe yazar.
- İsterseniz sepette canlı kargo ücreti: `SHIPPING_LIST_METHODS_FOR_CHECKOUT` webhook'u.
- **Sizden gerekecek:** kargo firmasıyla kurumsal anlaşma ve API bilgileri. Soğuk zincir gönderiminin API'den desteklendiğini teyit edin.

### Fatura (e-Arşiv / e-Fatura)
- **Saleor tarafı:** `INVOICE_REQUESTED` webhook'u → uygulama entegratörde faturayı keser → `invoiceUpdate` ile numara ve PDF linkini siparişe ekler → `INVOICE_SENT`.
- Fatura tipi ve vergi bilgileri yukarıdaki metadata'dan okunur.
- Saleor'un yerleşik "Invoicing" eklentisi yalnızca basit PDF üretir, yasal e-Arşiv değildir. Entegrasyon gelince kapatılmalı.
- **Sizden gerekecek:** GİB e-Arşiv / e-Fatura kaydı, entegratör anlaşması (Paraşüt, Logo vb.) ve API bilgileri.

### E-posta (sipariş onayı vb.)
- Dashboard → Configuration → Plugins → "User emails" → kanal "Türkiye" → SMTP bilgilerini girip etkinleştirin. Alternatif olarak Saleor'un SMTP veya SendGrid uygulaması kullanılabilir.
- Ardından `storefront/src/lib/site.ts` içinde `orderEmailsEnabled: true` yapın. Sipariş onay ekranındaki metin buna göre değişir.
- **Sizden gerekecek:** SMTP sunucusu (alan adınızın e-postası veya bir e-posta servisi).

---

## 5. Saleor sürümü ve yükseltme

Şu an **3.23** kullanılıyor (çekirdek 3.23.49, panel 3.23.44). Sürüm `backend/docker-compose.yml` içinde tek yerde tanımlı (`SALEOR_VERSION`, `DASHBOARD_VERSION`).

Yükseltme adımları (3.20 → 3.23 bu şekilde yapıldı):

1. **Yedek alın:**
   ```bash
   docker compose exec -T db pg_dump -U saleor -d saleor --no-owner > yedek/oncesi.sql
   ```
2. **Ara sürümleri atlamayın:** her küçük sürüme sırayla geçin (3.23 → 3.24 → …). Her adımda:
   ```bash
   SALEOR_VERSION=3.24.x docker compose up -d --no-deps api worker
   docker compose exec api python manage.py migrate
   ```
   **Worker'ı açık tutun.** Saleor bazı veri geçişlerini arka plan göreviyle yapar. Görevler bitmeden bir sonraki sürüme geçilirse geçiş yarıda hata verir (3.21 → 3.22'de `lines_count` hatası bu yüzden çıktı).
3. **Sürüm notlarındaki "Breaking changes" bölümünü okuyun.** Özellikle ödeme sayfasının kullandığı checkout/teslimat API'sine bakın (`storefront/src/lib/checkout.ts`).
4. Bittiğinde `docker-compose.yml` içindeki varsayılan sürümleri güncelleyin ve panel çevirisini yenileyin (aşağıda).

## 6. Panel Türkçesi

Saleor'un resmi Türkçe çevirisi yaklaşık %6 olduğu için panelin çevirisi bizde tutuluyor: `backend/panel-ceviri/`. Panelin ~%99'u Türkçe; kalan birkaç ifade SKU, URL, SEO gibi zaten aynı kalanlar.

- Her kullanıcı bir kez seçer: panelde sol alttaki menü → Hesap ayarları → Panel dili → **Türkçe**.
- Çevirilerin asıl kaynağı `ceviri.json`. Bir çeviriyi değiştirmek için oradaki metni düzenleyin, sonra:
  ```bash
  node panel-ceviri/olustur.mjs        # dist/tr.js'i üretir, biçim hatalarını raporlar
  docker compose restart dashboard
  ```
- Panel yükseltildiğinde aynı komut yeni sürümün metinlerini indirir. Yeni eklenen metinler İngilizce kalır; listesini almak için:
  ```bash
  node panel-ceviri/olustur.mjs --eksikler
  ```
  Bu komut eksikleri `eksikler.json` dosyasına yazar. `ceviri-araci.mjs` ile parçalara bölünüp çevrilir ve `ceviri.json`'a eklenir.
- Tarayıcı eski çeviriyi önbellekte tutarsa sayfayı **Ctrl+Shift+R** ile yenileyin.

## 7. Canlıya çıkış kontrol listesi

- [x] Saleor'u desteklenen sürüme yükselt (3.20 → 3.23 yapıldı).
- [ ] `SALEOR_SECRET_KEY` ve `RSA_PRIVATE_KEY` ayarlayın, `DEBUG=False` yapın, alan adı ve HTTPS'i yapılandırın.
- [ ] Yerel test admin hesabını (`admin@example.com`) silin, gerçek personel hesapları açın (Configuration → Staff Members).
- [ ] Bölüm 1'deki bilgileri doldurun.
- [ ] Yasal metinleri girin.
- [ ] Test siparişlerini iptal edin (geliştirmede #1 numaralı test siparişi var).
