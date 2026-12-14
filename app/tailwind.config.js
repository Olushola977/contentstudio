import forms from '@tailwindcss/forms';

// Theme colours are CSS variables (see src/index.css) so one class works in light and dark.
// Each variable holds "R G B" plus an optional alpha in --<name>-a (used by dark glass surfaces).
const v = (name) => `rgb(var(--${name}) / calc(var(--${name}-a, 1) * <alpha-value>))`;
const themed = [
  'surface', 'on-surface', 'on-surface-variant', 'surface-container-lowest', 'surface-container-low',
  'surface-container', 'surface-container-high', 'primary', 'on-primary', 'accent', 'on-accent',
  'outline', 'outline-variant', 'inverse', 'on-inverse',
];

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(themed.map((n) => [n, v(n)])),
        'brand-navy-deep': '#070A2E',
        'brand-navy': '#0B0F4A',
        'brand-blue': '#0E13AF',
        'brand-yellow': '#FFC20E',
        'brand-indigo': '#5A5FD6',
        'status-ready': '#17A663',
        'status-working': '#FFC20E',
        'status-attention': '#E5383B',
        // Fixed text colours for content that always sits on dark media.
        'media-on': '#FFFFFF',
        'media-on-variant': '#B8BCE0',
      },
      borderRadius: { sm: '4px', DEFAULT: '8px', md: '12px', lg: '20px', xl: '24px', full: '9999px' },
      spacing: {
        'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px',
        'gutter-xl': '32px', section: '32px', 'page-margin': '24px',
      },
      fontFamily: {
        display: ['Poppins', 'sans-serif'], headline: ['Poppins', 'sans-serif'], title: ['Poppins', 'sans-serif'],
        body: ['Poppins', 'sans-serif'], label: ['Poppins', 'sans-serif'],
        mono: ['"Source Code Pro"', 'Consolas', 'monospace'],
      },
      fontSize: {
        'display-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'headline-lg': ['28px', { lineHeight: '34px', letterSpacing: '-0.25px', fontWeight: '600' }],
        'headline-md': ['22px', { lineHeight: '28px', fontWeight: '600' }],
        'title-lg': ['18px', { lineHeight: '24px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '22px', fontWeight: '500' }],
        'body-md': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '18px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '500' }],
        'mono-md': ['13px', { lineHeight: '18px', fontWeight: '500' }],
        'mono-sm': ['11px', { lineHeight: '16px', letterSpacing: '0.1px', fontWeight: '500' }],
      },
      transitionDuration: { 'state-change': '150ms', 'card-hover': '200ms', 'surface-enter': '250ms' },
      transitionTimingFunction: { 'state-change': 'ease-out', 'card-hover': 'ease-out', 'surface-enter': 'ease-out' },
      keyframes: {
        'surface-enter': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
        'toast-in': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        'surface-enter': 'surface-enter 250ms ease-out both',
        'toast-in': 'toast-in 200ms ease-out both',
      },
    },
  },
  plugins: [forms({ strategy: 'base' })],
};
