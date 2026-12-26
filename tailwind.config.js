// tailwind.config.js
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ultramarine: '#1a1a8c',   // your token
        vermilion:   '#e34234',   // your token
        pistachio:   '#c8d5b9',   // your token
        ultraviolet: '#8b00ff',   // your token
      },
      fontFamily: {
        heading: ['"Cormorant Garamond"', 'serif'],
        body:    ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};