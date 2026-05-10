import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Kite Android palette (approximation)
        kite: {
          blue: '#387ED1',
          'blue-dark': '#2E68B0',
          'blue-soft': '#E8F2FC',
          buy: '#387ED1',
          sell: '#EB5B3C',
          green: '#0CA678',
          bg: '#F7F7F7',
          border: '#E5E7EB',
          text: '#111827',
          muted: '#6B7280',
          card: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.06)',
        bottom: '0 -2px 8px rgba(0,0,0,0.06)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-500px 0' },
          '100%': { backgroundPosition: '500px 0' },
        },
        pulseGreen: {
          '0%,100%': { backgroundColor: 'rgba(12,166,120,0.0)' },
          '50%': { backgroundColor: 'rgba(12,166,120,0.15)' },
        },
        pulseRed: {
          '0%,100%': { backgroundColor: 'rgba(235,91,60,0.0)' },
          '50%': { backgroundColor: 'rgba(235,91,60,0.15)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s infinite linear',
        'pulse-green': 'pulseGreen 0.5s ease-out',
        'pulse-red': 'pulseRed 0.5s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
