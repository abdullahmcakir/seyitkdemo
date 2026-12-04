"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { SORTS, shopHref, type ShopParams } from "@/lib/shop";
import type { Category } from "@/lib/types";

/** URL parametrelerini güncelleyen ortak kanca (sayfayı kaydırmadan). */
function useShopNav(params: ShopParams) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (patch: Partial<ShopParams>) =>
    startTransition(() => router.replace(shopHref({ ...params, ...patch }), { scroll: false }));
  return { go, pending };
}

/** Mağaza sayfasının solundaki filtre çubuğu: arama, kategoriler, hızlı filtreler. */
export function ShopSidebar({ params, categories }: { params: ShopParams; categories: Category[] }) {
  const { go, pending } = useShopNav(params);
  const [query, setQuery] = useState(params.ara ?? "");
  const first = useRef(true);

  // Aramayı yazarken her tuşta değil, kısa bir duraklamadan sonra uygula
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      if ((params.ara ?? "") !== query.trim()) go({ ara: query.trim() || undefined });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const hasRefine = Boolean(params.ara || params.stok || params.indirim || params.kategori);

  return (
    <aside className="shopside" aria-label="Filtreler" data-pending={pending || undefined}>
      <label className="shopside__search">
        <span className="sr-only">Ürün ara</span>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input type="search" placeholder="Ürün ara…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>

      <section className="shopside__group">
        <h2 className="shopside__title">Kategoriler</h2>
        <nav className="shopside__cats" aria-label="Kategoriler">
          <Link href={shopHref({ ...params, kategori: undefined })} className={!params.kategori ? "on" : ""} scroll={false}>
            Tümü
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={shopHref({ ...params, kategori: c.slug })}
              className={params.kategori === c.slug ? "on" : ""}
              scroll={false}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      </section>

      <section className="shopside__group">
        <h2 className="shopside__title">Göster</h2>
        <div className="shopside__checks">
          <label>
            <input type="checkbox" checked={params.stok === "1"} onChange={(e) => go({ stok: e.target.checked ? "1" : undefined })} />
            Stokta olanlar
          </label>
          <label>
            <input
              type="checkbox"
              checked={params.indirim === "1"}
              onChange={(e) => go({ indirim: e.target.checked ? "1" : undefined })}
            />
            İndirimli ürünler
          </label>
        </div>
      </section>

      {hasRefine && (
        <button
          type="button"
          className="shopside__clear"
          onClick={() => {
            setQuery("");
            go({ kategori: undefined, ara: undefined, stok: undefined, indirim: undefined });
          }}
        >
          Filtreleri temizle
        </button>
      )}
    </aside>
  );
}

/** Ürün listesinin üstündeki sonuç sayısı + sıralama. */
export function ShopSort({ params, resultCount }: { params: ShopParams; resultCount: number }) {
  const { go, pending } = useShopNav(params);
  return (
    <div className="shophead" data-pending={pending || undefined}>
      <p className="muted" aria-live="polite">
        {resultCount} ürün
      </p>
      <label className="shophead__sort">
        <span className="muted">Sırala</span>
        <select value={params.sirala ?? ""} onChange={(e) => go({ sirala: e.target.value || undefined })}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
