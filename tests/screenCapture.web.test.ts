import * as webScreenCapture from '../src/services/screenCapture.web';

jest.mock('expo-screen-capture', () => {
  throw new Error('expo-screen-capture must never be imported by screenCapture.web.ts');
});

describe('screenCapture Web adapter (S2.3)', () => {
  it('exports the same constants and resolves no-op promises without importing native module', async () => {
    expect(webScreenCapture.SCREEN_CAPTURE_KEY).toBe('misfinanzas-app-wide');
    expect(webScreenCapture.APP_SWITCHER_BLUR_INTENSITY).toBe(1);
    await expect(webScreenCapture.enableScreenCaptureProtection()).resolves.toBeUndefined();
    await expect(webScreenCapture.disableScreenCaptureProtection()).resolves.toBeUndefined();
  });
});
