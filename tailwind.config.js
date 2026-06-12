/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#ffffff',
        canvas: '#e9ecf1',
        ink: '#1f2430',
        accent: {
          50: '#eef4ff',
          100: '#dbe7ff',
          200: '#b8cfff',
          300: '#8ab1ff',
          400: '#5b8fff',
          500: '#3868f6',
          600: '#284bd6',
          700: '#213aac',
          800: '#1f3389',
          900: '#1d2e6e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans', 'Noto Sans Devanagari', 'Noto Sans Oriya', 'Noto Sans Bengali', 'Noto Sans Tamil', 'Noto Sans Telugu', 'Noto Sans Malayalam', 'Noto Sans Kannada', 'Noto Nastaliq Urdu', 'sans-serif'],
        serif: ['Lora', 'Noto Serif', 'serif'],
      },
      boxShadow: {
        page: '0 2px 10px rgba(20, 30, 60, 0.08), 0 12px 40px rgba(20, 30, 60, 0.06)',
        panel: '0 1px 2px rgba(20,30,60,0.04)',
      },
    },
  },
  plugins: [],
}
