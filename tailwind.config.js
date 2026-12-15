/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2f9', 100: '#dbe3f1', 200: '#b7c6e2', 300: '#8aa2cc',
          400: '#5b7bb0', 500: '#3b5c92', 600: '#2b4777', 700: '#223a63',
          800: '#1b2f52', 900: '#12203a',
        },
        surface: '#f3f5f9',
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'system-ui', '-apple-system', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
