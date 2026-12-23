const palette = require('./src/theme/palette.json');

const colors = Object.fromEntries(
  Object.keys(palette.light).map((token) => [token, `rgb(var(--color-${token}) / <alpha-value>)`]),
);

// Browsers use these when the font is missing. Native only reads the first name of each family
const SYSTEM_FONTS = ['system-ui', 'sans-serif'];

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
      normal: ['PlusJakartaSans_400Regular', ...SYSTEM_FONTS],
      medium: ['PlusJakartaSans_500Medium', ...SYSTEM_FONTS],
      semibold: ['PlusJakartaSans_600SemiBold', ...SYSTEM_FONTS],
      bold: ['PlusJakartaSans_700Bold', ...SYSTEM_FONTS],
    },
    extend: { colors },
  },
  plugins: [],
};
