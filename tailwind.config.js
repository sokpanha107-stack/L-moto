/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Khmer first so Khmer glyphs never fall back to a clipped system font.
        sans: [
          '"Noto Sans Khmer"',
          '"Khmer OS Battambang"',
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        shop: {
          bg: "#0f172a",
          panel: "#1e293b",
          line: "#334155",
          accent: "#f59e0b",
        },
      },
    },
  },
  plugins: [],
};
