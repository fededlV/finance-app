import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import LoginScreen from '../app/(auth)/login';
import RegisterScreen from '../app/(auth)/register';
import { useAuthStore } from '../src/store/useAuthStore';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('Auth screens validation & submission (S5)', () => {
  const loginMock = jest.fn();
  const registerMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      status: 'unauthenticated',
      user: null,
      error: null,
      submitting: false,
      login: loginMock,
      register: registerMock,
    });
  });

  it('shows inline Zod validation error on invalid login inputs without calling login()', async () => {
    const { getByTestId } = await render(<LoginScreen />);

    await fireEvent.changeText(getByTestId('login-email-input'), 'not-an-email');
    await fireEvent.changeText(getByTestId('login-password-input'), '123');
    await fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(getByTestId('auth-error-banner')).toBeTruthy();
    });
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('calls login() on valid credentials and renders API errors', async () => {
    loginMock.mockResolvedValueOnce(undefined);
    const { getByTestId, rerender } = await render(<LoginScreen />);

    await fireEvent.changeText(getByTestId('login-email-input'), 'fede@example.com');
    await fireEvent.changeText(getByTestId('login-password-input'), 'Password123!');
    await fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'fede@example.com',
        password: 'Password123!',
      });
    });

    await act(async () => {
      useAuthStore.setState({ error: 'Credenciales invalidas.' });
    });
    await rerender(<LoginScreen />);
    expect(getByTestId('auth-error-banner').props.children.props.children).toBe(
      'Credenciales invalidas.',
    );
  });

  it('validates RegisterScreen and passes optional claim_token when provided', async () => {
    registerMock.mockResolvedValueOnce(undefined);
    const { getByTestId } = await render(<RegisterScreen />);

    // Short password blocked inline
    await fireEvent.changeText(getByTestId('register-name-input'), 'Fede');
    await fireEvent.changeText(getByTestId('register-email-input'), 'fede@example.com');
    await fireEvent.changeText(getByTestId('register-password-input'), 'short');
    await fireEvent.press(getByTestId('register-submit-button'));
    await waitFor(() => {
      expect(getByTestId('auth-error-banner')).toBeTruthy();
    });
    expect(registerMock).not.toHaveBeenCalled();

    // Valid submit with optional claim_token
    await fireEvent.changeText(getByTestId('register-password-input'), 'Password123!');
    await fireEvent.press(getByTestId('toggle-claim-token'));
    await fireEvent.changeText(getByTestId('register-claim-token-input'), 'claim-123');
    await fireEvent.press(getByTestId('register-submit-button'));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        nombre: 'Fede',
        email: 'fede@example.com',
        password: 'Password123!',
        claim_token: 'claim-123',
      });
    });
  });
});
