/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pergament: {
          bg: '#F7F3EA',
          card: '#FFFFFF',
          surface: '#EFE9DC',
          border: '#DFD6C3',
          text: '#241D18',
          muted: '#61564A',
          accent: '#8F1D21',
          gold: '#9C7A3C',
        },
        nocturn: {
          bg: '#111214',
          card: '#181A1F',
          elevated: '#22252C',
          border: '#2F333D',
          text: '#ECE6DA',
          muted: '#A1A6B0',
          accent: '#F06A7B',
          gold: '#DFB664',
        },
      },
      // Readability floor for elderly users: the smallest UI text is 14px (xs), labels 15px (sm).
      fontSize: {
        xs: ['0.875rem', { lineHeight: '1.25rem' }],
        sm: ['0.9375rem', { lineHeight: '1.375rem' }],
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
