const palette = require('./src/theme/palette.json');

const colors = Object.fromEntries(
  Object.keys(palette.light).map((token) => [token, `rgb(var(--color-${token}) / <alpha-value>)`]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    // React Native picks a weight through the font family, so font-bold must not set fontWeight
    fontWeight: {},
    fontFamily: {
      normal: ['PlusJakartaSans_400Regular'],
      medium: ['PlusJakartaSans_500Medium'],
      semibold: ['PlusJakartaSans_600SemiBold'],
      bold: ['PlusJakartaSans_700Bold'],
    },
    extend: { colors },
  },
  plugins: [],
};
