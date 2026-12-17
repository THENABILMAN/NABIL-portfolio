import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101114",
        "ink-2": "#2d3036",
        muted: "#4b4f58",
        silver: "#d5d9df",
        "silver-2": "#c6cad2",
        line: "rgba(16, 17, 20, 0.16)",
        // The hero's midnight, and the bar over it.
        night: "#05070d",
        red: "#e2002f",
        // Red for text on silver, where the bright one is too light to read.
        "red-ink": "#a3001f",
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "sans-serif"],
        serif: ["var(--font-paper)", "Georgia", "serif"],
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.23, 1, 0.32, 1)",
      },
      maxWidth: {
        wrap: "1800px",
      },
    },
  },
  plugins: [],
};

export default config;
