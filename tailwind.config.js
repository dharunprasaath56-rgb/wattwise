/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'pw-blue': {
          50: '#e6f6ff',
          100: '#b3e0ff',
          200: '#80ccff',
          300: '#4db8ff',
          400: '#1aa4ff',
          500: '#00aaff',
          600: '#0089e6',
          700: '#0066ff',
          800: '#004db3',
          900: '#003380',
        },
        'pw-bg': {
          900: '#000000',
          800: '#050508',
          700: '#0a0a0f',
          600: '#101018',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
