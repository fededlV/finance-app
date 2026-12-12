import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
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
    <SafeAreaView className="flex-1 bg-black">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-md self-center bg-zinc-950 border border-zinc-800 rounded-3xl p-6">
            <Text className="text-white text-3xl font-extrabold tracking-tight">Crear cuenta</Text>
            <Text className="text-zinc-400 text-sm mt-1 mb-6">
              Empezá a organizar tus gastos, ingresos y ahorros.
            </Text>

            {displayError ? (
              <View
                testID="auth-error-banner"
                className="bg-red-950/60 border border-red-800 rounded-2xl p-3 mb-4"
              >
                <Text className="text-red-300 text-sm">{displayError}</Text>
              </View>
            ) : null}

            <Text className="text-zinc-400 text-xs font-semibold uppercase mb-2">Nombre</Text>
            <TextInput
              testID="register-name-input"
              value={nombre}
              onChangeText={setNombre}
              placeholder="Tu nombre"
              placeholderTextColor="#71717a"
              editable={!submitting}
              className="bg-zinc-900 text-white border border-zinc-800 rounded-2xl px-4 py-3.5 mb-4"
            />

            <Text className="text-zinc-400 text-xs font-semibold uppercase mb-2">Email</Text>
            <TextInput
              testID="register-email-input"
              value={email}
              onChangeText={setEmail}
              placeholder="tu@email.com"
              placeholderTextColor="#71717a"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              editable={!submitting}
              className="bg-zinc-900 text-white border border-zinc-800 rounded-2xl px-4 py-3.5 mb-4"
            />

            <Text className="text-zinc-400 text-xs font-semibold uppercase mb-2">Contraseña</Text>
            <TextInput
              testID="register-password-input"
              value={password}
              onChangeText={setPassword}
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor="#71717a"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              editable={!submitting}
              className="bg-zinc-900 text-white border border-zinc-800 rounded-2xl px-4 py-3.5 mb-4"
            />

            <Pressable
              testID="toggle-claim-token"
              onPress={() => setShowClaimToken((prev) => !prev)}
              className="mb-3"
            >
              <Text className="text-zinc-400 text-xs underline">
                {showClaimToken
                  ? 'Ocultar código de recuperación de datos'
                  : '¿Tenés código de recuperación de datos?'}
              </Text>
            </Pressable>

            {showClaimToken ? (
              <TextInput
                testID="register-claim-token-input"
                value={claimToken}
                onChangeText={setClaimToken}
                placeholder="Código de recuperación (opcional)"
                placeholderTextColor="#71717a"
                autoCapitalize="none"
                editable={!submitting}
                className="bg-zinc-900 text-white border border-zinc-800 rounded-2xl px-4 py-3.5 mb-4"
              />
            ) : null}

            <Pressable
              testID="register-submit-button"
              onPress={handleSubmit}
              disabled={submitting}
              className={`h-14 rounded-2xl items-center justify-center mt-2 ${
                submitting ? 'bg-emerald-900' : 'bg-[#2D6A4F] active:bg-emerald-800'
              }`}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-white font-bold text-base">Crear cuenta</Text>
              )}
            </Pressable>

            <View className="flex-row justify-center mt-6">
              <Text className="text-zinc-400 text-sm">¿Ya tenés cuenta? </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text className="text-emerald-400 font-semibold text-sm">Iniciá sesión</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
