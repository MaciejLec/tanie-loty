/**
 * Prefiks ścieżki aplikacji (np. "/tanieloty" na produkcji za proxy).
 * Pusty w trybie deweloperskim. Next.js wstawia wartość z NEXT_PUBLIC_BASE_PATH podczas builda.
 * Używaj go przy każdym ręcznym adresie w fetch(), bo Next dokleja basePath tylko do Link i router.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
