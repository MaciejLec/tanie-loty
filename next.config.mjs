// Produkcja działa pod prefiksem /tanieloty (proxy na leciej.com.pl). Build i start muszą używać tej samej wartości,
// więc prefiks jest domyślny dla NODE_ENV=production. APP_BASE_PATH="" wyłącza go, a deweloperski serwer go nie używa.
const basePath =
  process.env.APP_BASE_PATH !== undefined
    ? process.env.APP_BASE_PATH.trim()
    : process.env.NODE_ENV === "production"
      ? "/tanieloty"
      : "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Kursy i ceny nie powinny być cache'owane przez przeglądarkę w trybie dev.
  poweredByHeader: false,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
