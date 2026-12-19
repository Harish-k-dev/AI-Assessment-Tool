import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './status.ts'],
  theme: {
    extend: {
      colors: {
        'primary': 'hsl(var(--primary))',
        'primary-hover': 'hsl(var(--primary-hover))',
        'primary-fg': 'hsl(var(--primary-fg))',
        'secondary': 'hsl(var(--secondary))',
        'secondary-fg': 'hsl(var(--secondary-fg))',
        'accent': 'hsl(var(--accent))',
        'accent-fg': 'hsl(var(--accent-fg))',
        'bg': 'hsl(var(--bg))',
        'surface': 'hsl(var(--surface))',
        'border': 'hsl(var(--border))',
        'fg': 'hsl(var(--fg))',
        'muted-fg': 'hsl(var(--muted-fg))',
        'success': 'hsl(var(--success))',
        'success-fg': 'hsl(var(--success-fg))',
        'warning': 'hsl(var(--warning))',
        'warning-fg': 'hsl(var(--warning-fg))',
        'danger': 'hsl(var(--danger))',
        'danger-fg': 'hsl(var(--danger-fg))',
        'ring': 'hsl(var(--ring))',
      },
      borderRadius: { lg: 'var(--radius)', md: 'calc(var(--radius) - 2px)', sm: 'calc(var(--radius) - 4px)' },
      fontFamily: {
        heading: ['var(--font-heading)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
