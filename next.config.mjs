/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["jimp", "@prisma/client", "bcryptjs", "web-push"],
};

export default nextConfig;
