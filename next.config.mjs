/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow accessing the dev server from other machines on the LAN
  // (Next.js 16 blocks cross-origin /_next/* dev resources by default).
  allowedDevOrigins: ["192.168.89.225", "192.168.89.*", "192.168.*.*"],
};

export default nextConfig;
