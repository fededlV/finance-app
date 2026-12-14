module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.test.(ts|tsx)'],
  clearMocks: true,
  // Cold-cache transforms of React Native / Expo Router screens (as in CI)
  // can push the first render of a suite past Jest's 5s default.
  testTimeout: 20000,
};
