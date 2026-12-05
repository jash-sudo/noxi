import type { Config } from 'tailwindcss';
export default {
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: { ocean: '#1769aa', sky: '#5bb6e8', ink: '#25384a' },
      boxShadow: { panel: '0 2px 5px #132b431c' },
    },
  },
  plugins: [],
} satisfies Config;
