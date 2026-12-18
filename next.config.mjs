/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // /_next/image returns 404 when the site is deployed as a Vercel Service, so serve public/ directly.
  images: { unoptimized: true },
  // JARVIS-MAN became Talisman Agent.
  redirects: async () => [{ source: "/work/jarvis-man", destination: "/work/talisman", permanent: true }],
};

export default nextConfig;
