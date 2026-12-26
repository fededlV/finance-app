import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { z } from 'zod';
import { WelcomeShell } from '../../src/components/features/WelcomeShell';
import { Button } from '../../src/components/ui/Button';
import { TextField } from '../../src/components/ui/TextField';
import { useAuthStore } from '../../src/store/useAuthStore';

const registerFormSchema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá tu nombre.').max(100),
  email: z.string().trim().email('Ingresá un email válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(128),
  claim_token: z.string().trim().optional(),
});

export default function RegisterScreen() {
  const register = useAuthStore((s) => s.register);
  const submitting = useAuthStore((s) => s.submitting);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showClaimToken, setShowClaimToken] = useState(false);
  const [claimToken, setClaimToken] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setValidationError(null);
    clearError();

    const parsed = registerFormSchema.safeParse({
      nombre,
      email,
      password,
      claim_token: claimToken.trim() ? claimToken.trim() : undefined,
    });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Revisá los datos ingresados.');
      return;
    }

    try {
      await register(parsed.data);
    } catch {
      // Error surfaced via useAuthStore.error
    }
  };

  const displayError = validationError ?? apiError;

  return (
    <WelcomeShell
      title="Crear cuenta"
      subtitle="Empezá a organizar tus gastos, ingresos y ahorros."
      error={displayError}
    >
      <TextField
        testID="register-name-input"
        label="Nombre"
        value={nombre}
        onChangeText={setNombre}
        placeholder="Tu nombre"
        editable={!submitting}
      />
      <TextField
        testID="register-email-input"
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
        testID="register-password-input"
        label="Contraseña"
        icon="lock"
        value={password}
        onChangeText={setPassword}
        placeholder="Mínimo 8 caracteres"
        editable={!submitting}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <Pressable
        testID="toggle-claim-token"
        accessibilityRole="button"
        onPress={() => setShowClaimToken((prev) => !prev)}
        className="min-h-11 justify-center"
      >
        <Text className="font-medium text-[13px] text-ink-secondary underline">
          {showClaimToken
            ? 'Ocultar código de recuperación de datos'
            : '¿Tenés código de recuperación de datos?'}
        </Text>
      </Pressable>
      {showClaimToken ? (
        <TextField
          testID="register-claim-token-input"
          label="Código de recuperación (opcional)"
          value={claimToken}
          onChangeText={setClaimToken}
          placeholder="Pegá tu código"
          editable={!submitting}
          autoCapitalize="none"
        />
      ) : null}
      <Button
        testID="register-submit-button"
        label="Crear cuenta"
        onPress={handleSubmit}
        loading={submitting}
      />
      <View className="flex-row items-center justify-center">
        <Text className="font-normal text-[13px] text-ink-secondary">¿Ya tenés cuenta? </Text>
        <Link href="/(auth)/login" asChild>
          <Pressable className="h-11 justify-center">
            <Text className="font-semibold text-[13px] text-brand-text">Iniciá sesión</Text>
          </Pressable>
        </Link>
      </View>
    </WelcomeShell>
  );
}
