/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        court: {
          orange: '#F97316',
          'orange-dark': '#EA580C',
          dark: 'var(--bg)',
          'dark-card': 'var(--bg-card)',
          'dark-border': 'var(--bg-border)',
          muted: 'var(--text-muted)',
          light: 'var(--text)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

