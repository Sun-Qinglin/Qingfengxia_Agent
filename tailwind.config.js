/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./frontend/index.html",
    "./frontend/src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#165DFF',
        credible: '#00B42A',
        questionable: '#FF7D00',
        rumor: '#F53F3F',
        'bg-light': '#F7F8FA',
        'bg-dark': '#1A1A1A'
      },
      spacing: {
        '8px': '8px'
      }
    },
  },
  plugins: [],
}
