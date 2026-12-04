/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#f2f5f9",
          100: "#e2e8f0",
          200: "#cbd5e1",
          600: "#0e7a3d",
          700: "#0a5c2e",
          800: "#062e1a",
          900: "#062e1a",
          950: "#0a0a0a",
        },
        gold: {
          300: "#f3d27a",
          400: "#e9c15a",
          500: "#d4a017",
          600: "#b8860b",
        },
      },
      fontFamily: {
        sans: ["ui-sans-system", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
