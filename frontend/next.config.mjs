import bundleAnalyzer from '@next/bundle-analyzer';

/** @type {import('next').NextConfig} */
const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: false,
});
const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const apiOrigin = apiUrl.startsWith('/') ? "'self'" : new URL(apiUrl).origin;
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${apiOrigin}`,
  `connect-src 'self' ${apiOrigin}`,
  "font-src 'self' data:",
].join('; ');
const imageRemotePatterns = [
  {
    protocol: 'https',
    hostname: 'it-inventory-website.onrender.com',
    pathname: '/api/**',
  },
];

if (process.env.NODE_ENV !== 'production') {
  imageRemotePatterns.push({
    protocol: 'http',
    hostname: 'localhost',
    port: '5000',
    pathname: '/api/**',
  });
}

const nextConfig = {
  images: {
    remotePatterns: imageRemotePatterns,
  },
  async headers() {
    if (process.env.NODE_ENV !== 'production') return [];
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  allowedDevOrigins: [
    'spill-tutor-recoil.ngrok-free.dev',
    '*.ngrok-free.dev',
    '*.ngrok-free.app',
  ],
  experimental: {
    inlineCss: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withBundleAnalyzer(nextConfig);
