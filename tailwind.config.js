/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        base: v('bg'), panel: v('panel'), line: v('line'),
        accent: v('accent'), accent2: v('accent2'), ink: v('ink'), muted: v('muted'),
      },
      keyframes: {
        pop: { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.08)' } },
        fadeIn: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: { pop: 'pop 1.6s ease-in-out infinite', fadeIn: 'fadeIn .25s ease-out' },
    },
  },
  plugins: [],
}
