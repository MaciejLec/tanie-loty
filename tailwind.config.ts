import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef7ff",
          100: "#d9edff",
          500: "#1e7fd8",
          600: "#1668b8",
          700: "#14528f",
        },
        ok: "#15803d",
      },
    },
  },
  plugins: [],
};
export default config;
