/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: '#C5A059',
        'gold-light': '#D4BC84',
        'gold-dark': '#A68545',
        dark: '#111111',
        ink: '#111111',
        'warm-gray': '#5C5C5C',
        cream: '#F8F7F4',
        sand: '#F6F6F6',
        'accent-gray': '#E7E5E0',
      },
      fontFamily: {
        serif: ['Cormorant Garamond', 'Playfair Display', 'serif'],
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      },
      letterSpacing: {
        editorial: '0.28em',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        soft: '0 8px 24px rgba(17, 17, 17, 0.08)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}
