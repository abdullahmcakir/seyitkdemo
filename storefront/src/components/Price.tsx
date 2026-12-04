import { discountPercent, formatTRY, type Variant } from "@/lib/types";

/** Fiyat: kampanya varsa eski fiyatın üstü çizili ve indirim yüzdesiyle gösterilir. */
export default function Price({ v, className = "" }: { v?: Pick<Variant, "price" | "priceUndiscounted">; className?: string }) {
  if (!v) return <span className={`price ${className}`}>—</span>;
  const off = discountPercent(v);
  return (
    <span className={`price ${off ? "price--sale" : ""} ${className}`}>
      <span className="price__now">{formatTRY(v.price)}</span>
      {off > 0 && (
        <>
          <s className="price__was" aria-label={`İndirimsiz fiyat ${formatTRY(v.priceUndiscounted!)}`}>
            {formatTRY(v.priceUndiscounted!)}
          </s>
          <span className="price__off">%{off} indirim</span>
        </>
      )}
    </span>
  );
}
