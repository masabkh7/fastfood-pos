/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary:   '#E4002B',
        'primary-dark': '#B8001F',
        secondary: '#FFFFFF',
        accent:    '#E4002B',
        dark:      '#0D0D0D',
        darker:    '#111111',
        card:      '#1A1A1A',
        border:    '#2A2A2A',
        muted:     '#888888',
        'muted-light': '#555555',
      },
      fontFamily: {
        sans: ['"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card:  '0 2px 12px rgba(228,0,43,0.15)',
        'card-hover': '0 8px 30px rgba(228,0,43,0.25)',
        glow:  '0 0 20px rgba(228,0,43,0.30)',
        btn:   '0 4px 14px rgba(228,0,43,0.40)',
      },
      borderRadius: { xl: '12px', '2xl': '16px' },
    },
  },
  plugins: [],
};
