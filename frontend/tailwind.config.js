/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        paper: '#f7f7f4',
        ink: '#111111',
        muted: '#6b6b66',
        line: '#deded8',
        panel: '#ffffff',
        charcoal: '#252521',
        private: '#eef0ec',
        veil: '#e3e7e1',
      },
      boxShadow: {
        soft: '0 18px 60px rgba(17, 17, 17, .08)',
        lift: '0 24px 70px rgba(17, 17, 17, .12)',
        private: '0 24px 80px rgba(0, 0, 0, .28)',
      },
    },
  },
  plugins: [],
};
