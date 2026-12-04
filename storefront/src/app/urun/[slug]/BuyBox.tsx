"use client";

import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import Price from "@/components/Price";
import type { Product } from "@/lib/types";

export default function BuyBox({ product }: { product: Product }) {
  const { add } = useCart();
  const [vi, setVi] = useState(0);
  const [qty, setQty] = useState(1);
  const v = product.variants[vi];

  return (
    <>
      <div className="pdp__price">
        <Price v={v} />
      </div>
      {product.variants.length > 1 && (
        <div className="chips chips--lg" role="radiogroup" aria-label="Gramaj">
          {product.variants.map((x, i) => (
            <button key={x.id} role="radio" aria-checked={i === vi} className={`chip ${i === vi ? "chip--on" : ""}`} onClick={() => setVi(i)} disabled={!x.inStock}>
              {x.name}
            </button>
          ))}
        </div>
      )}
      <div className="pdp__buy">
        <div className="qty qty--lg">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Azalt">
            −
          </button>
          <span>{qty}</span>
          <button onClick={() => setQty((q) => q + 1)} aria-label="Arttır">
            +
          </button>
        </div>
        <button
          className="btn btn--accent"
          disabled={!v?.inStock}
          onClick={() =>
            v &&
            add(
              {
                variantId: v.id,
                productSlug: product.slug,
                productName: product.name,
                variantName: v.name,
                price: v.price,
                art: product.art,
                tone: product.tone,
                imageUrl: product.imageUrl,
              },
              qty
            )
          }
        >
          {v?.inStock ? "Sepete ekle ↗" : "Stokta yok"}
        </button>
      </div>
    </>
  );
}
