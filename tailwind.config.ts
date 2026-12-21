import type { Config } from 'tailwindcss';

const c = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Paliers absents de Tailwind 3.3 mais utilisés dans les composants
      opacity: { 15: '0.15', 35: '0.35', 65: '0.65', 85: '0.85' },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      // Valeurs définies une seule fois dans app/globals.css (:root)
      colors: {
        background: c('white'), foreground: c('ink'),
        card: { DEFAULT: c('white'), foreground: c('ink') },
        popover: { DEFAULT: c('white'), foreground: c('ink') },
        primary: { DEFAULT: c('gold'), foreground: c('ink') },
        secondary: { DEFAULT: c('gray'), foreground: c('ink') },
        muted: { DEFAULT: c('gray'), foreground: c('steel') },
        accent: { DEFAULT: c('mist'), foreground: c('navy') },
        destructive: { DEFAULT: c('danger'), foreground: c('white') },
        border: c('line'), input: c('line'), ring: c('royal'),
        chart: { '1': c('navy'), '2': c('royal'), '3': c('gold'), '4': c('steel'), '5': c('navy-deep') },
        ink: c('ink'), white: c('white'), royal: c('royal'), mist: c('mist'), steel: c('steel'),
        brand: c('navy'), paper: c('white'),
        navy: { DEFAULT: c('navy'), deep: c('navy-deep') },
        gold: { DEFAULT: c('gold'), light: c('gold-light') },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-up': 'fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
