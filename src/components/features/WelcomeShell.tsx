import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsDesktop } from '../layout/useIsDesktop';
import { PajaritoLogo } from '../ui/PajaritoLogo';

interface Props {
  title: string;
  subtitle: string;
  error: string | null;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  'Privacidad con ocultamiento de montos y bloqueo biométrico en el celular',
  'Exportación a Excel y presupuestos mensuales',
];

function DesktopPanel() {
  return (
    <View className="w-[43%] justify-between bg-brand-fill p-16">
      <View className="gap-6">
        <View className="self-start">
          <PajaritoLogo inverse markOnly height={54} />
        </View>
        <Text className="font-bold text-[40px] leading-[48px] text-on-brand">
          Tus finanzas,{'\n'}más livianas.
        </Text>
        <Text className="font-normal text-[15px] leading-[22px] text-on-brand">
          Controlá tus gastos, ingresos y ahorros en ARS y USD.
        </Text>
      </View>
      <View className="gap-4">
        {HIGHLIGHTS.map((highlight) => (
          <View key={highlight} className="rounded-2xl bg-on-brand/[0.08] px-4 py-3">
            <Text className="font-medium text-[15px] text-on-brand">{highlight}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Layout shared by the login and register screens. It holds no form or session logic. */
export function WelcomeShell({ title, subtitle, error, children }: Props) {
  const isDesktop = useIsDesktop();

  const form = (
    <View
      className={`w-full max-w-md gap-4 self-center ${
        isDesktop ? 'rounded-[28px] border border-line bg-surface p-9' : 'p-6'
      }`}
    >
      {isDesktop ? (
        <View className="self-start">
          <PajaritoLogo height={36} />
        </View>
      ) : null}
      <View>
        <Text accessibilityRole="header" className="font-bold text-[28px] text-ink">
          {title}
        </Text>
        <Text className="mt-1 font-normal text-[15px] text-ink-secondary">{subtitle}</Text>
      </View>
      {error ? (
        <View
          testID="auth-error-banner"
          accessibilityRole="alert"
          className="rounded-2xl border border-brand bg-brand-subtle p-3"
        >
          <Text className="font-medium text-sm text-brand-text">{error}</Text>
        </View>
      ) : null}
      {children}
    </View>
  );

  return (
    <View className={`flex-1 bg-canvas ${isDesktop ? 'flex-row' : ''}`}>
      {isDesktop ? <DesktopPanel /> : null}
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: isDesktop ? 'center' : 'flex-start',
          }}
          keyboardShouldPersistTaps="handled"
        >
          {isDesktop ? null : (
            <View className="rounded-b-[36px] bg-brand-fill">
              <SafeAreaView edges={['top']}>
                <View className="items-center gap-3 px-6 pb-9 pt-10">
                  <PajaritoLogo inverse height={44} />
                  <Text className="font-normal text-[15px] text-on-brand">
                    Tu plata, liviana y en orden.
                  </Text>
                </View>
              </SafeAreaView>
            </View>
          )}
          {form}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
