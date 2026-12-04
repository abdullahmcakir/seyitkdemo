# Seyit Keçeci Süt Ürünleri — E-ticaret

```
backend/     Saleor (GraphQL API + Dashboard) — Docker Compose
storefront/  Next.js 15 mağaza önyüzü
```

## 1. Backend (Saleor)

Docker Desktop açıkken:

```bash
cd backend
docker compose up -d
docker compose exec api python manage.py migrate
docker compose exec api python manage.py createsuperuser
python seed.py --email <admin-email> --password <admin-şifre>
```

- API: http://localhost:8000/graphql/
- Dashboard (ürün, stok, sipariş yönetimi): http://localhost:9000/

`seed.py`; "tr" kanalını (TRY, kapıda ödeme için ödemesiz sipariş açık), depoyu,
Türkiye kargo bölgesini (89 TL, 750 TL üzeri ücretsiz), kategorileri,
`storefront/src/lib/catalog.json` içindeki ürünleri ve fotoğraflarını yükler; ardından
`backend/magaza-ayarlari.json` (mağaza ayarları, kupon, koleksiyon, KDV, firma bilgileri) ve
`backend/sayfalar.json` (KVKK, mesafeli satış vb. sayfalar) dosyalarını uygular.
Tekrar çalıştırmak güvenlidir; Dashboard'dan yapılan içerik değişikliklerini ezmez.

`beat` servisi (zamanlanmış görevler) kampanya fiyatlarının hesaplanması için gereklidir;
`docker compose up -d` onu da başlatır.

Saleor sürümü: 3.23 (`docker-compose.yml` içinde `SALEOR_VERSION` / `DASHBOARD_VERSION`).
Panel Türkçesi `backend/panel-ceviri/` altındadır; ilk kurulumda `docker compose up`'tan önce
`node panel-ceviri/olustur.mjs` çalıştırın. Panelde: Hesap ayarları → Panel dili → Türkçe.
Yükseltme ve çeviri güncelleme adımları: [docs/ENTEGRASYON-HAZIRLIK.md](docs/ENTEGRASYON-HAZIRLIK.md).

## 2. Storefront

```bash
cd storefront
npm install
npm run dev     # http://localhost:3000
```

Ayarlar `.env.local` içinde (`NEXT_PUBLIC_SALEOR_API_URL`, `NEXT_PUBLIC_SALEOR_CHANNEL`).
Saleor kapalıyken site `catalog.json` ile gezilebilir; sipariş vermek için backend gerekir.

## Dokploy ile önizleme (yalnızca storefront)

- Build Type: **Dockerfile**, Build Path: **/storefront**, port **3000**.
- Backend olmadan site `catalog.json` ile gezilebilir; sipariş verilemez.
- İmaj varsayılan olarak `NOINDEX=1` ile derlenir (arama motorlarına kapalı). Canlıda Build Arg olarak `NOINDEX=0`
  ve `NEXT_PUBLIC_SALEOR_API_URL=https://<api-alan-adı>/graphql/` verin.
- `backend/docker-compose.yml` yalnızca yerel geliştirme içindir (DEBUG açık, varsayılan şifreler). Bu haliyle sunucuya kurmayın.

## Ürün görselleri

Dashboard'dan ürüne fotoğraf yüklendiğinde mağaza otomatik olarak fotoğrafı gösterir;
yüklenmemiş ürünlerde özgün SVG illüstrasyon kullanılır.

## Dashboard'dan yönetilenler

Ürün, fiyat, stok, fotoğraf, açıklama (biçimli), kategoriler, kampanyalar, kuponlar,
"Çok Satanlar" koleksiyonu, ürün özellikleri (saklama, içindekiler…), bilgi sayfaları
(KVKK, mesafeli satış, Hikâyemiz). Site değişiklikleri ~1 dakika içinde gösterir.

## Canlıya çıkmadan önce / entegrasyonlar

Doldurulacak bilgiler (firma, KDV, iletişim, yasal metinler), ödeme / kargo / fatura /
e-posta entegrasyonlarının nereye bağlanacağı ve canlıya çıkış kontrol listesi:
**[docs/ENTEGRASYON-HAZIRLIK.md](docs/ENTEGRASYON-HAZIRLIK.md)**
