import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { z } from 'zod';
import { WelcomeShell } from '../../src/components/features/WelcomeShell';
import { Button } from '../../src/components/ui/Button';
import { TextField } from '../../src/components/ui/TextField';
import { useAuthStore } from '../../src/store/useAuthStore';

const loginFormSchema = z.object({
  email: z.string().trim().email('Ingresá un email válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(128),
});

export default function LoginScreen() {
  const login = useAuthStore((s) => s.login);
  const submitting = useAuthStore((s) => s.submitting);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setValidationError(null);
    clearError();

    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Revisá los datos ingresados.');
      return;
    }

    try {
      await login(parsed.data);
    } catch {
      // Error surfaced via useAuthStore.error
    }
  };

  const displayError = validationError ?? apiError;

  return (
    <WelcomeShell
      title="¡Hola de nuevo!"
      subtitle="Ingresá para ver tus finanzas"
      error={displayError}
    >
      <TextField
        testID="login-email-input"
        label="Email"
        icon="mail"
        value={email}
        onChangeText={setEmail}
        placeholder="tu@email.com"
        editable={!submitting}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextField
        testID="login-password-input"
        label="Contraseña"
        icon="lock"
        value={password}
        onChangeText={setPassword}
        placeholder="Mínimo 8 caracteres"
        editable={!submitting}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password"
        onSubmitEditing={handleSubmit}
      />
      <Button
        testID="login-submit-button"
        label="Iniciar sesión"
        onPress={handleSubmit}
        loading={submitting}
      />
      <View className="flex-row items-center justify-center">
        <Text className="font-normal text-[13px] text-ink-secondary">¿No tenés cuenta? </Text>
        <Link href="/(auth)/register" asChild>
          <Pressable className="h-11 justify-center">
            <Text className="font-semibold text-[13px] text-brand-text">Registrate</Text>
          </Pressable>
        </Link>
      </View>
    </WelcomeShell>
  );
}
