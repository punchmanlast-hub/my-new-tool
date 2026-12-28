import type { Config } from "tailwindcss"

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#15231e",
        accent: "#cefa72",
        border: "#dee5de",
        muted: "#5f6e65",
        surface: "#f5f7f3",
      },
      fontFamily: { sans: ["Arial", "Helvetica Neue", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config
