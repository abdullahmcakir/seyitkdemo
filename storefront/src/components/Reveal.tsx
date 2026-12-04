"use client";

import { useEffect } from "react";

/**
 * [data-reveal] öğelerini görünür olduklarında yumuşakça belirginleştirir.
 * Layout'ta bir kez çalışır; sayfa geçişlerinde (client-side navigation) DOM'a sonradan
 * eklenen öğeleri de MutationObserver ile yakalar.
 */
export default function Reveal() {
  useEffect(() => {
    const SEL = "[data-reveal]:not(.is-in)";
    if (!("IntersectionObserver" in window)) {
      const showAll = () => document.querySelectorAll<HTMLElement>(SEL).forEach((e) => e.classList.add("is-in"));
      showAll();
      const mo = new MutationObserver(showAll);
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" }
    );
    const watched = new WeakSet<Element>();
    const scan = () =>
      document.querySelectorAll<HTMLElement>(SEL).forEach((e) => {
        if (watched.has(e)) return;
        watched.add(e);
        io.observe(e);
      });

    scan();
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      io.disconnect();
    };
  }, []);
  return null;
}
