"use client";

import Link from "next/link";
import { useState } from "react";
import { discountPercent, type Product } from "@/lib/types";
import { useCart } from "./CartProvider";
import Price from "./Price";
import ProductArt from "./ProductArt";

export function ProductVisual({ product, className }: { product: Product; className?: string }) {
  if (product.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={product.imageUrl} alt={product.name} className={`${className ?? ""} is-photo`} loading="lazy" />;
  }
  return <ProductArt kind={product.art} tag={product.tag} tone="#ffffff" label={product.name} className={className} />;
}

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const [vi, setVi] = useState(0);
  const v = product.variants[vi] ?? product.variants[0];
  const maxOff = Math.max(0, ...product.variants.map((x) => discountPercent(x)));

  return (
    <article className="pcard">
      <Link href={`/urun/${product.slug}`} className="pcard__media" aria-label={product.name}>
        <ProductVisual product={product} className="pcard__img" />
        {(product.badge || maxOff > 0) && (
          <span className="pcard__badges">
            {maxOff > 0 && <span className="pcard__badge pcard__badge--sale">%{maxOff} indirim</span>}
            {product.badge && <span className="pcard__badge">{product.badge}</span>}
          </span>
        )}
        <span className="pcard__arrow" aria-hidden>
          ↗
        </span>
      </Link>
      <div className="pcard__body">
        <div className="pcard__row">
          <Link href={`/urun/${product.slug}`} className="pcard__name">
            {product.name}
          </Link>
          <span className="swatches" aria-hidden>
            <i style={{ background: product.tone, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.2)" }} />
          </span>
        </div>
        <Price v={v} className="pcard__price" />
        <div className="pcard__row">
          <div className="chips" role="radiogroup" aria-label="Gramaj">
            {product.variants.map((x, i) => (
              <button
                key={x.id}
                role="radio"
                aria-checked={i === vi}
                className={`chip ${i === vi ? "chip--on" : ""}`}
                onClick={() => setVi(i)}
                disabled={!x.inStock}
              >
                {x.name}
              </button>
            ))}
          </div>
          <button
            className="add-btn"
            disabled={!v?.inStock}
            onClick={() =>
              v &&
              add({
                variantId: v.id,
                productSlug: product.slug,
                productName: product.name,
                variantName: v.name,
                price: v.price,
                art: product.art,
                tone: product.tone,
                imageUrl: product.imageUrl,
              })
            }
            aria-label={`${product.name} sepete ekle`}
          >
            + Sepet
          </button>
        </div>
      </div>
    </article>
  );
}
