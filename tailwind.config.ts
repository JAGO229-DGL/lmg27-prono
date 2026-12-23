import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        stadium: {
          950: "#050A14",
          900: "#08101D",
          850: "#0C1729",
          800: "#101E36",
          700: "#182C4D",
        },
        albiceleste: {
          300: "#9BD0F7",
          400: "#6CB4EE",
          500: "#3B93DF",
          600: "#1D63B8",
          700: "#13478A",
        },
        vip: {
          300: "#FCE18A",
          400: "#F5C451",
          500: "#E0A82E",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(108, 180, 238, 0.35)",
        "glow-vip": "0 0 40px -10px rgba(245, 196, 81, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
