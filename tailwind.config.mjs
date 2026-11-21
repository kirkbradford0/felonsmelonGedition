/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Onboarding entrance ramp tokens (matches Tesla intro design)
        "fm-green": "#39FF14",
        "fm-green-dim": "#1a7a09",
        "fm-bg-deep": "#0a0a0f",
        "fm-card": "#14141a",
        "fm-card-border": "#2a2a35",
        "fm-text": "#f0f0f0",
        "fm-muted-cool": "#888899",
      },
      boxShadow: {
        "fm-glow": "0 0 18px 4px #39FF1455",
        "fm-glow-lg": "0 0 40px 10px #39FF1477",
        "fm-card-hover": "0 0 24px 6px #39FF1433",
      },
    },
  },
  plugins: [],
}
