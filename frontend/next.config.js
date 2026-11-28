/** @type {import('next').NextConfig} */
const path = require("node:path");
const apiProxyUrl = process.env.API_PROXY_URL?.replace(/\/+$/, "");

const nextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: path.resolve(__dirname)
  },
  async rewrites() {
    if (!apiProxyUrl) return [];
    return [{
      source: "/api/:path*",
      destination: `${apiProxyUrl}/api/:path*`
    }];
  }
};

module.exports = nextConfig;
