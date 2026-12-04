import type { Product } from "./types";
import catalog from "./catalog.json";

/**
 * Yedek katalog: Saleor API'ye ulaşılamadığında site bu verilerle çalışır.
 * Aynı dosya backend/seed.py tarafından Saleor'a yüklenir; slug'lar eşleşir.
 * Ürün eklemek/düzenlemek için catalog.json'u güncelleyin.
 */
export const FALLBACK_PRODUCTS = catalog as Product[];
