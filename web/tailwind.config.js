/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        outline: '#918f9b',
        'on-primary-fixed-variant': '#0034c0',
        surface: '#131318',
        'tertiary-fixed-dim': '#3cd7ff',
        'primary-fixed-dim': '#b9c3ff',
        'on-primary': '#00228a',
        'inverse-primary': '#2d50d9',
        'on-surface': '#e4e1e9',
        'surface-tint': '#b9c3ff',
        'inverse-surface': '#e4e1e9',
        'surface-variant': '#35343a',
        'on-background': '#e4e1e9',
        'inverse-on-surface': '#303036',
        'surface-container-highest': '#35343a',
        'secondary-fixed-dim': '#bec2ff',
        'secondary-fixed': '#e0e0ff',
        'on-secondary-fixed': '#0d1253',
        'on-surface-variant': '#c7c5d1',
        'on-tertiary-container': '#009bbb',
        background: '#131318',
        'on-secondary-fixed-variant': '#3b4180',
        secondary: '#bec2ff',
        'on-tertiary-fixed': '#001f27',
        'primary-container': '#001b72',
        'primary-fixed': '#dde1ff',
        primary: '#b9c3ff',
        'on-tertiary-fixed-variant': '#004e5f',
        'on-primary-container': '#6a85ff',
        'outline-variant': '#464650',
        'surface-container-high': '#2a292f',
        error: '#ffb4ab',
        'surface-container-low': '#1b1b20',
        'error-container': '#93000a',
        'tertiary-fixed': '#b4ebff',
        'on-secondary': '#242968',
        'on-error': '#690005',
        'surface-dim': '#131318',
        tertiary: '#3cd7ff',
        'on-tertiary': '#003642',
        'secondary-container': '#3e4382',
        'surface-container': '#1f1f25',
        'on-primary-fixed': '#001257',
        'surface-bright': '#39383e',
        'on-secondary-container': '#aeb3fb',
        'tertiary-container': '#002b36',
        'surface-container-lowest': '#0e0e13',
        'on-error-container': '#ffdad6'
      },
      borderRadius: {
        DEFAULT: '0.125rem',
        lg: '0.25rem',
        xl: '0.5rem',
        full: '0.75rem'
      },
      fontFamily: {
        headline: ['Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        label: ['Inter', 'sans-serif']
      }
    }
  },
  plugins: [require('@tailwindcss/forms')]
}
