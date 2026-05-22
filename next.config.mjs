import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development", // Evita cache chato enquanto você programa
  register: true,
  skipWaiting: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // 🔥 ADICIONE ESTAS LINHAS AQUI PARA SILENCIAR O ERRO:
  experimental: {
    turbopack: {},
  },
};

export default withPWA(nextConfig);