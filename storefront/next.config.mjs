/** @type {import('next').NextConfig} */

// NOINDEX=1 ile derlenirse arama motorları siteyi dizine eklemez (önizleme/demo ortamı için).
const noindex = process.env.NOINDEX === "1";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(noindex ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
];

const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // next/image kullanılmıyor; uzak görsel optimizasyonu kapalı kalsın
  // (açık bir remotePatterns "**" ayarı /_next/image'ı herkese açık bir proxy'ye çevirir).
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
export default nextConfig;
