/**
 * Görsel yer tutucu. `src` verilirse fotoğrafı gösterir; verilmezse
 * hangi görselin konacağını belirten nötr bir alan çizer.
 * Kendi fotoğraflarınızı public/img/ altına koyup src="/img/..." verin.
 */
export default function Ph({
  src,
  label,
  className,
  tone = "#d9d9d9",
  dark = false,
}: {
  src?: string;
  label: string;
  className?: string;
  tone?: string;
  dark?: boolean;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={label} className={`ph ${className ?? ""}`} />;
  }
  return (
    <div className={`ph ph--empty ${dark ? "ph--dark" : ""} ${className ?? ""}`} style={{ background: tone }} role="img" aria-label={label}>
      <span className="ph__label">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="9" cy="10" r="2" />
          <path d="M21 16l-5-5-9 8" />
        </svg>
        {label}
      </span>
    </div>
  );
}
