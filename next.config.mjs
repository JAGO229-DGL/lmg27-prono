/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["jimp", "@prisma/client", "bcryptjs"],
};

export default nextConfig;
