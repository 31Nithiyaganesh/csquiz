/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        arena: {
          bg: '#080D0B',
          secondary: '#101813',
          card: '#121C16',
          neon: '#39FF14',
          neonSoft: '#9AFF80',
          text: '#E8F5E9',
          muted: '#84958A',
          error: '#FF5252',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        neon: '0 0 16px rgba(57, 255, 20, 0.22)',
        'neon-strong': '0 0 24px rgba(57, 255, 20, 0.35)',
      },
    },
  },
  plugins: [],
};
