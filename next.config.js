/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  basePath: "/admin",
  reactStrictMode: false,
  swcMinify: true,
  env: {
    // For Local Server
    API_PROD_URL: "https://mstore.bismihypermall.com/api/",
    IS_BISMI: "true",
    // Labm API v2 (Node): sellers, group deals, deal orders
    API_V2_URL: "https://apiv2.labm.in/api/",
    // API_PROD_URL: "http://127.0.0.1:8000/api",
    // API_PROD_URL: "https://laravel.pixelstrap.net/Mstore/api/",
  },
  redirects: async () => {
    return [
      {
        source: "/",
        destination: "/en/dashboard",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
      },
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
      },
      {
        protocol: "http",
        hostname: "10.0.2.2",
        port: "8000",
      },
      {
        protocol: "http",
        hostname: "10.0.2.2",
      },
      {
        protocol: "https",
        hostname: "laravel.pixelstrap.net",
      },
      {
        protocol: "https",
        hostname: "mstore.primeads.ai",
      },
      {
        protocol: "https",
        hostname: "mstore.bismihypermall.com",
      },
    ],
  },
  devIndicators: {
    buildActivity: false,
  },
};

module.exports = nextConfig;
