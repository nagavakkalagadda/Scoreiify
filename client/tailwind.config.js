/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bgMain: '#101418',
        cardDark: '#171E24',
        cardBorder: '#232c34',
        primaryEmerald: '#00D68F',
        accentLime: '#B8FF5A',
        secondaryWhite: '#F5F7FA',
        mutedGray: '#8A99A8',
        dangerRed: '#EF4444',
        warningGold: '#F59E0B'
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.45)',
        'neon': '0 0 15px rgba(0, 214, 143, 0.35)',
        'limeGlow': '0 0 15px rgba(184, 255, 90, 0.4)'
      }
    },
  },
  plugins: [],
}
