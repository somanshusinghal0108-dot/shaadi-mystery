module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    fontFamily: { display: ["var(--font-display)", "serif"], body: ["var(--font-body)", "system-ui", "sans-serif"] },
    colors: { maroon: "#4a0d2e", plum: "#2a0a24", gold: "#f6c453", marigold: "#ff9f1c", rani: "#e8368f", cream: "#fff4dd" },
  } },
  plugins: [],
};
