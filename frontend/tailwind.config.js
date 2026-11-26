/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        canvas: "#070A0F",
        background: {
          DEFAULT: "#0B0F17",
          subtle: "#0F1623",
          card: "#131C2C",
          elevated: "#182337",
          hover: "#1E2B42",
          active: "#243450",
        },
        surface: {
          DEFAULT: "#0F1623",
          card: "#131C2C",
          elevated: "#182337",
          hover: "#1E2B42",
          active: "#243450",
          border: "rgba(255, 255, 255, 0.07)",
        },
        border: {
          DEFAULT: "rgba(255, 255, 255, 0.07)",
          subtle: "rgba(255, 255, 255, 0.04)",
          strong: "rgba(255, 255, 255, 0.12)",
          highlight: "rgba(59, 130, 246, 0.35)",
          active: "rgba(59, 130, 246, 0.6)",
        },
        accent: {
          DEFAULT: "#3987FF",
          hover: "#5B9CFF",
          active: "#2563EB",
          glow: "rgba(57, 135, 255, 0.18)",
          subtle: "rgba(57, 135, 255, 0.10)",
          muted: "rgba(57, 135, 255, 0.06)",
        },
        text: {
          primary: "#F3F6FC",
          secondary: "#94A3B8",
          muted: "#64748B",
          dim: "#475569",
          accent: "#5B9CFF",
        },
        status: {
          success: "#10B981",
          warning: "#F59E0B",
          error: "#EF4444",
          info: "#3987FF",
          review: "#8B5CF6",
        }
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Courier New", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px -4px rgba(57, 135, 255, 0.22)",
        surface: "0 4px 20px -2px rgba(0, 0, 0, 0.45)",
        card: "0 2px 10px -1px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.05)",
        command: "0 12px 40px -8px rgba(0, 0, 0, 0.6), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
        inset: "inset 0 1px 0 0 rgba(255, 255, 255, 0.06)",
        "inset-accent": "inset 0 1px 0 0 rgba(57, 135, 255, 0.2)",
      },
    },
  },
  plugins: [],
}
