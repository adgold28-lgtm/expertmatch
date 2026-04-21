import type { NextConfig } from "next";

// Security headers applied to every response
const securityHeaders = [
  // Prevent MIME-type sniffing
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Disallow framing (clickjacking protection)
  { key: "X-Frame-Options", value: "DENY" },
  // Modern referrer policy
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Disable browser features we don't use
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // HSTS — force HTTPS for 1 year once deployed
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // CSP — allows Next.js inline hydration scripts + Google Fonts + Walmart images
  // unsafe-inline is required for Next.js App Router hydration without nonce infrastructure
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      // Only allow images from the specific Walmart CDN host, not all *.walmart.com subdomains
      "img-src 'self' data: https://i5.walmartimages.com",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: "/(.*)",
      headers: securityHeaders,
    },
  ],
  images: {
    remotePatterns: [
      // Specific CDN hostname only — not the broad **.walmart.com wildcard
      { protocol: "https", hostname: "i5.walmartimages.com" },
    ],
  },
};

export default nextConfig;
