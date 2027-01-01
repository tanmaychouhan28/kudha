/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 60% Neutral Paper
        paper: {
          DEFAULT: '#F4F1EA',
          sand: '#EBE6DC',
          border: '#D6CFC2',
          card: '#FFFFFF',
        },
        // 30% Brand Recycling Green
        brand: {
          dark: '#14452F',
          mid: '#227A4E',
          tint: '#E4F0E9',
          ink: '#1E2421',
          muted: '#5A635E',
        },
        // 10% Value / Cash Accent
        gold: {
          DEFAULT: '#D99B26',
          soft: '#FBF2DC',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Manrope"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(20, 69, 47, 0.06)',
        soft: '0 6px 20px rgba(20, 69, 47, 0.09)',
      },
    },
  },
  plugins: [],
};
