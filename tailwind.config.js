/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        arcade: {
          sky: '#1a1c2c',
          deep: '#11121e',
          panel: '#29366f',
          parchment: '#f4f1de',
          parchmentDark: '#e3dec1',
          emerald: '#38b764',
          emeraldDark: '#257179',
          crimson: '#e43b44',
          crimsonDark: '#9e2835',
          gold: '#ffcd75',
          goldDark: '#ef7d57',
          ink: '#1a1c2c',
        },
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        retro: ['"Space Mono"', 'monospace'],
        vt: ['"VT323"', 'monospace'],
      },
      boxShadow: {
        pixel: '4px 4px 0px #000000',
        'pixel-lg': '6px 6px 0px #000000',
        'pixel-sm': '2px 2px 0px #000000',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-6px)' },
          '40%': { transform: 'translateX(6px)' },
          '60%': { transform: 'translateX(-4px)' },
          '80%': { transform: 'translateX(4px)' },
        },
        flashGreen: {
          '0%': { backgroundColor: '#a7f070' },
          '100%': { backgroundColor: '#38b764' },
        },
        pixelBounce: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-3px)' },
        },
        blink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
        popIn: {
          '0%': { transform: 'scale(0.85)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        shake: 'shake 0.35s ease-in-out',
        'flash-green': 'flashGreen 0.4s ease-out',
        'pixel-bounce': 'pixelBounce 1.4s steps(2, end) infinite',
        blink: 'blink 1s steps(1, end) infinite',
        'pop-in': 'popIn 0.16s steps(3, end) forwards',
      },
    },
  },
  plugins: [],
};
