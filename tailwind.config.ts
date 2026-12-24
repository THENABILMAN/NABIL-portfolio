import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Cool fog grey: the page.
        fog: "#e6e8ea",
        page: "#f1f2f3",
        ink: "#111012",
        "ink-2": "#4d4a4e",
        // The one accent. Shapes, labels and hover. Words on fog use the deeper cherry.
        cherry: "#e0313f",
        mark: "#e0313f",
        "mark-ink": "#b3202d",
        // Dark panels and the words on them.
        panel: "#1b1c1f",
        pale: "#e9eaec",
        line: "rgb(17 16 18 / 0.2)",
      },
      fontFamily: {
        sans: ["var(--font-sora)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      transitionTimingFunction: { out: "cubic-bezier(0.23, 1, 0.32, 1)" },
      maxWidth: { wrap: "1560px" },
    },
  },
  plugins: [],
};

export default config;
