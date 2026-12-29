/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#0B1437", 800: "#121D4A", 700: "#1C2A63" },
        mist: "#F3F5FC",
        line: "#E1E5F2",
        muted: "#545E82",
        violet: { DEFAULT: "#6244E8", soft: "#EEEAFF", deep: "#4A2FC4" },
        azure: "#2F6FEB",
        loss: { DEFAULT: "#C9363F", soft: "#FDECEE" },
        gain: { DEFAULT: "#0E7A5A", soft: "#E4F6EF" },
        warn: { DEFAULT: "#9A5B00", soft: "#FFF3DC" },
      },
      fontFamily: { sans: ["Manrope", "system-ui", "sans-serif"] },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        drip: { "0%": { transform: "translateY(0)", opacity: "0" }, "20%": { opacity: "1" }, "100%": { transform: "translateY(26px)", opacity: "0" } },
      },
      animation: { rise: "rise .3s ease-out both", drip: "drip 1.8s ease-in infinite" },
    },
  },
  plugins: [],
};
