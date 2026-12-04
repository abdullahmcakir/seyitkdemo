import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page container success">
      <h1 className="display">
        404 <span className="serif">süt döküldü.</span>
      </h1>
      <p className="muted">Aradığınız sayfa bulunamadı.</p>
      <Link href="/" className="btn btn--accent">
        Ana sayfaya dön ↗
      </Link>
    </div>
  );
}
