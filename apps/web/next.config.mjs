// Keep the browser on the site's origin. Vercel forwards API requests to the
// Proxmox backend, including when this app is embedded under the main website.
const apiOrigin = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_SERVER_URL ||
  "http://localhost:3001"
).trim().replace(/\/+$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: "/games/design-dash",
  transpilePackages: ["@design-dash/shared"],
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/games/:path*",
        destination: `${apiOrigin}/api/games/:path*`,
      },
    ];
  },
};

export default nextConfig;
