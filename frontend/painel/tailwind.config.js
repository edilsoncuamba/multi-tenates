/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0A0A0A',
          surface: '#111111',
          surface2: '#1A1A1A',
        },
        primary: {
          DEFAULT: '#FF6B1A',
          hover: '#FF8C42',
        },
      },
      fontFamily: {
        title: ['Syne', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
      },
      borderRadius: {
        'custom': '12px',
      },
      borderWidth: {
        'thin': '1px',
      },
      transitionDuration: {
        '200': '200ms',
      },
    },
  },
  plugins: [],
}
