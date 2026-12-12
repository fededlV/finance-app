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
            <Text className="text-white text-3xl font-extrabold tracking-tight">MisFinanzas</Text>
            <Text className="text-zinc-400 text-sm mt-1 mb-6">
              Iniciá sesión para acceder a tus finanzas personales.
            </Text>

            {displayError ? (
              <View
                testID="auth-error-banner"
                className="bg-red-950/60 border border-red-800 rounded-2xl p-3 mb-4"
              >
                <Text className="text-red-300 text-sm">{displayError}</Text>
              </View>
            ) : null}

            <Text className="text-zinc-400 text-xs font-semibold uppercase mb-2">Email</Text>
            <TextInput
              testID="login-email-input"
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
              testID="login-password-input"
              value={password}
              onChangeText={setPassword}
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor="#71717a"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              editable={!submitting}
              onSubmitEditing={handleSubmit}
              className="bg-zinc-900 text-white border border-zinc-800 rounded-2xl px-4 py-3.5 mb-6"
            />

            <Pressable
              testID="login-submit-button"
              onPress={handleSubmit}
              disabled={submitting}
              className={`h-14 rounded-2xl items-center justify-center ${
                submitting ? 'bg-emerald-900' : 'bg-[#2D6A4F] active:bg-emerald-800'
              }`}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-white font-bold text-base">Iniciar sesión</Text>
              )}
            </Pressable>

            <View className="flex-row justify-center mt-6">
              <Text className="text-zinc-400 text-sm">¿No tenés cuenta? </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable>
                  <Text className="text-emerald-400 font-semibold text-sm">Registrate</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
