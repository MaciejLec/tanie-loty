/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Kursy i ceny nie powinny być cache'owane przez przeglądarkę w trybie dev.
  poweredByHeader: false,
};

export default nextConfig;
