/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effcf6',
          100: '#d8f8e8',
          600: '#159663',
          700: '#117750',
          900: '#104b38',
        },
      },
    },
  },
  plugins: [],
};
