/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#06070d',
          dark: '#0e111a',
          card: 'rgba(16, 20, 35, 0.55)',
          border: 'rgba(255, 255, 255, 0.06)',
          blue: '#38bdf8',
          green: '#34d399',
          yellow: '#fbbf24',
          red: '#f87171',
          purple: '#a78bfa',
          grey: '#94a3b8'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'Courier New', 'monospace']
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.4)',
        'glow-blue': '0 0 12px rgba(56, 189, 248, 0.35)',
        'glow-green': '0 0 12px rgba(52, 211, 153, 0.35)',
        'glow-red': '0 0 12px rgba(248, 113, 113, 0.35)',
        'glow-yellow': '0 0 12px rgba(251, 191, 36, 0.35)',
        'glow-purple': '0 0 12px rgba(167, 139, 250, 0.35)'
      }
    },
  },
  plugins: [],
}
