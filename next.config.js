/** @type {import('next').NextConfig} */
const backendTarget =
  process.env.API_PROXY_TARGET ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendTarget}/api/:path*`,
      },
      {
        source: "/storage/:path*",
        destination: `${backendTarget}/storage/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
