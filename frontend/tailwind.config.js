/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Winter-celebration palette: deep spruce + warm ember accent,
        // cold slate for "cold-held" items, amber/red for alerts.
        spruce: "#1F3A3A",
        ember: "#C9622A",
        frost: "#EDF2F2",
        slate: "#4A5A66",
      },
    },
  },
  plugins: [],
};
