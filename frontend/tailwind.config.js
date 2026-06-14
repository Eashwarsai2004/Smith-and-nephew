/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Custom Harmonious Premium Palettes
        brand: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae2fd',
          300: '#7cc8fb',
          400: '#38a7f8',
          500: '#0e8ce4', // Primary brand color (Sleek Blue)
          600: '#026fc3',
          700: '#03589e',
          800: '#074c82',
          900: '#0c406d',
          950: '#082949',
        },
        darkbg: {
          50: '#1e293b',  // Slate-800
          100: '#0f172a', // Slate-900 (Main dark background)
          200: '#020617', // Slate-950 (Darker cards/headers)
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
