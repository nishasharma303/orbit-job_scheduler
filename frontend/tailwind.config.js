/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#0a0a0b',
          soft: '#111113',
          panel: '#17171a',
          border: '#26262b',
        },
        ink: {
          DEFAULT: '#ededef',
          muted: '#9a9aa2',
          faint: '#66666f',
        },
        accent: {
          DEFAULT: '#5b8cff',
          soft: '#26314f',
        },
        success: '#3ecf8e',
        warning: '#f5a623',
        danger: '#f2545b',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.03)',
      },
      borderRadius: {
        xl: '0.85rem',
        '2xl': '1.15rem',
      },
    },
  },
  plugins: [],
};
