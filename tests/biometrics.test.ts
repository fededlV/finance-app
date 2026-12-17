import * as LocalAuthentication from 'expo-local-authentication';
import { getBiometricAvailability, promptBiometric } from '../src/services/biometrics';
import * as webBiometrics from '../src/services/biometrics.web';

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

const hasHardware = jest.mocked(LocalAuthentication.hasHardwareAsync);
const isEnrolled = jest.mocked(LocalAuthentication.isEnrolledAsync);
const authenticate = jest.mocked(LocalAuthentication.authenticateAsync);

const NONE = { hasHardware: false, isEnrolled: false, available: false };

describe('biometrics native adapter (S8)', () => {
  it.each([
    { hw: false, enrolled: false, available: false },
    { hw: true, enrolled: false, available: false },
    { hw: true, enrolled: true, available: true },
  ])('reports hardware=$hw enrolled=$enrolled', async ({ hw, enrolled, available }) => {
    hasHardware.mockResolvedValueOnce(hw);
    isEnrolled.mockResolvedValueOnce(enrolled);
    await expect(getBiometricAvailability()).resolves.toEqual({
      hasHardware: hw,
      isEnrolled: enrolled,
      available,
    });
  });

  it('reports nothing available when a check throws', async () => {
    hasHardware.mockResolvedValueOnce(true);
    isEnrolled.mockRejectedValueOnce(new Error('native failure'));
    await expect(getBiometricAvailability()).resolves.toEqual(NONE);
  });

  it('prompts with device-credential fallback and resolves true only on success', async () => {
    authenticate.mockResolvedValueOnce({ success: true });
    await expect(promptBiometric('x')).resolves.toBe(true);
    expect(authenticate).toHaveBeenCalledWith({
      promptMessage: 'x',
      cancelLabel: 'Cancelar',
      disableDeviceFallback: false,
    });

    authenticate.mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    await expect(promptBiometric('x')).resolves.toBe(false);

    authenticate.mockRejectedValueOnce(new Error('native failure'));
    await expect(promptBiometric('x')).resolves.toBe(false);
  });
});

describe('biometrics Web adapter (S8)', () => {
  it('is never available and never authenticates', async () => {
    await expect(webBiometrics.getBiometricAvailability()).resolves.toEqual(NONE);
    await expect(webBiometrics.promptBiometric('x')).resolves.toBe(false);
    expect(authenticate).not.toHaveBeenCalled();
  });
});
