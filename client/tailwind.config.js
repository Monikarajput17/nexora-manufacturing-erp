/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        nexora: {
          navy: '#0B1220',
          slate: '#111A2E',
          teal: '#0D9488',
          cyan: '#14B8A6',
          ochre: '#D97706',
        },
      },
    },
  },
  plugins: [],
};
