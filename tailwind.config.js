/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pergament: {
          bg: '#FAF6EE',
          card: '#FFFFFF',
          surface: '#F3ECE0',
          border: '#E5DCCB',
          text: '#1F1B16',
          muted: '#665C4E',
          accent: '#8B1E24',
          gold: '#B68D40',
        },
        nocturn: {
          bg: '#0B0C10',
          card: '#141720',
          elevated: '#1C202E',
          border: '#272C3D',
          text: '#F1EFEA',
          muted: '#9CA3AF',
          accent: '#D1495B',
          gold: '#E5B85C',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        serif: ['Lora', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
