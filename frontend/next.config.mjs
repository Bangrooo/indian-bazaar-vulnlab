/** @type {import('next').NextConfig} */

// The browser uses same-origin /api/v1 paths. Next.js proxies them to the
// local Express backend without exposing the backend to another network.
const backendInternalUrl =
  process.env.BACKEND_INTERNAL_URL ?? 'http://127.0.0.1:4000';

const nextConfig = {
  reactStrictMode: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendInternalUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
