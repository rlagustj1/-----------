/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  compiler: {
    styledComponents: true,
  },
  reactCompiler: true,
  serverExternalPackages: ["@prisma/client"],
  output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
