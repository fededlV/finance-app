/**
 * Propósito: Pantalla principal adaptada a Expo Router.
 * Ubicación: app/(tabs)/index.tsx
 */

import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import SaldoCard from '../../src/components/features/SaldoCard';
import { WalletsHomeCard } from '../../src/components/features/wallets/WalletsHomeCard';
import { useIsDesktop } from '../../src/components/layout/useIsDesktop';
import { Button } from '../../src/components/ui/Button';
import { Icon, type IconName } from '../../src/components/ui/Icon';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { StatusMessage } from '../../src/components/ui/StatusMessage';
import { TextField } from '../../src/components/ui/TextField';
import TransaccionItem from '../../src/components/ui/TransaccionItem';
import { useDashboard } from '../../src/hooks/useDashboard';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useFinanceStore } from '../../src/store/useFinanceStore';
import { useSecurityStore } from '../../src/store/useSecurityStore';
import { api, NetworkError } from '../../src/services/api';
import { useThemeColors } from '../../src/theme/useThemeColors';
import type { TipoTransaccion } from '../../src/types';
import type { Periodo } from '../../src/types/finance';
import { maskArgentineInput, parseArgentineToCents } from '../../src/utils/currency';
import { formatPeriodo } from '../../src/utils/date';
import { notifyMessage } from '../../src/utils/platform';

type Balance = ReturnType<typeof useDashboard>['balance'];

interface PillProps {
  label: string;
  monto: number;
  icon: IconName;
  onPress: () => void;
}

function BalancePill({ label, monto, icon, onPress }: PillProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-1 rounded-2xl bg-on-brand/[0.08] px-3 py-2.5 active:opacity-80"
    >
      <View className="flex-row items-center gap-1.5">
        <Icon name={icon} size={16} color={colors['on-brand']} />
        <Text className="font-normal text-[13px] text-on-brand">{label}</Text>
      </View>
      {/* Web ignores adjustsFontSizeToFit, so the amount gets the full width */}
      <MoneyText
        cents={monto}
        numberOfLines={1}
        adjustsFontSizeToFit
        className="font-medium text-[15px] text-on-brand"
      />
    </Pressable>
  );
}

function PrivacyToggle() {
  const colors = useThemeColors();
  const privacyMode = useSecurityStore((state) => state.privacyMode);
  const togglePrivacyMode = useSecurityStore((state) => state.togglePrivacyMode);
  return (
    <Pressable
      testID="privacy-toggle"
      accessibilityRole="button"
      accessibilityLabel={privacyMode ? 'Mostrar montos' : 'Ocultar montos'}
      onPress={togglePrivacyMode}
      className="h-11 w-11 items-center justify-center active:opacity-70"
    >
      <Ionicons
        name={privacyMode ? 'eye-off-outline' : 'eye-outline'}
        size={20}
        color={colors['on-brand']}
      />
    </Pressable>
  );
}

function ListHeader({ balance, periodo }: { balance: Balance; periodo: Periodo | null }) {
  const router = useRouter();
  const isDesktop = useIsDesktop();
  const nombre = useAuthStore((state) => state.user?.nombre.trim());
  const ahorroUsd = useFinanceStore((state) => state.resumen?.total_ahorrado_usd);
  const openMovements = (tipo: TipoTransaccion) =>
    router.push({ pathname: '/transacciones', params: { tipo } });

  return (
    <View className="gap-4 pb-1 pt-4">
      <View>
        <Text
          accessibilityRole="header"
          className={`text-ink ${isDesktop ? 'font-bold text-[28px]' : 'font-semibold text-[17px]'}`}
        >
          {nombre ? `Hola, ${nombre}` : 'Hola'}
        </Text>
        {periodo ? (
          <Text className="font-normal text-[13px] text-ink-secondary">
            {formatPeriodo(periodo)}
          </Text>
        ) : null}
      </View>

      <View className={isDesktop ? 'flex-row gap-4' : 'gap-4'}>
        <View className={isDesktop ? 'flex-1' : ''}>
          <SaldoCard
            titulo="Saldo disponible"
            monto={balance.total}
            tipo="principal"
            accion={<PrivacyToggle />}
          >
            <View className="flex-row gap-2.5">
              <BalancePill
                label="Ingresos"
                monto={balance.ingresos}
                icon="income"
                onPress={() => openMovements('ingreso')}
              />
              <BalancePill
                label="Gastos"
                monto={balance.egresos}
                icon="expense"
                onPress={() => openMovements('gasto')}
              />
            </View>
          </SaldoCard>
        </View>
        <View className={`flex-row gap-3 ${isDesktop ? 'flex-1' : ''}`}>
          <SaldoCard
            titulo="Ahorros"
            monto={balance.ahorros}
            onPress={() => openMovements('ahorro')}
          />
          {ahorroUsd === undefined ? null : (
            <SaldoCard
              titulo="Dólares"
              monto={ahorroUsd}
              moneda="USD"
              icon="briefcase"
              tone="usd"
            />
          )}
        </View>
      </View>

      <WalletsHomeCard />

      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-semibold text-[17px] text-ink">
          Últimos movimientos
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/transacciones')}
          className="h-11 justify-center active:opacity-70"
        >
          <Text className="font-semibold text-[13px] text-brand-text">Ver todo</Text>
        </Pressable>
      </View>
    </View>
  );
}

function InicializarPeriodoForm({
  periodoId,
  mes,
  anio,
  onComplete,
}: {
  periodoId: number;
  mes: number;
  anio: number;
  onComplete: () => void;
}) {
  const [dineroInicial, setDineroInicial] = useState('');
  const [tipoCambioUsd, setTipoCambioUsd] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setValidationError(null);
    const rawCents = parseArgentineToCents(dineroInicial.trim());
    if (!dineroInicial.trim() || isNaN(rawCents) || rawCents < 0) {
      setValidationError('Por favor ingresa un dinero inicial válido (mayor o igual a 0).');
      return;
    }

    const tc = tipoCambioUsd.trim() ? Number(tipoCambioUsd.trim()) : null;
    if (tc !== null && (isNaN(tc) || tc <= 0)) {
      setValidationError('Por favor ingresa un tipo de cambio de USD válido (mayor a 0).');
      return;
    }

    setIsSubmitting(true);
    try {
      if (periodoId === 0) {
        await api.crearPeriodo({
          mes,
          anio,
          dinero_inicial: rawCents,
          tipo_cambio_usd: tc,
        });
      } else {
        await api.actualizarPeriodo(periodoId, {
          dinero_inicial: rawCents,
          tipo_cambio_usd: tc,
        });
      }
      onComplete();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Error al inicializar el período.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 justify-center bg-canvas px-5" edges={['top']}>
      <View className="w-full max-w-md gap-5 self-center rounded-[28px] border border-line bg-surface p-6">
        <View>
          <Text accessibilityRole="header" className="font-bold text-[28px] text-ink">
            Configurar período
          </Text>
          <Text className="mt-1 font-normal text-[15px] text-ink-secondary">
            Comenzá {formatPeriodo({ mes, anio })} ingresando tus fondos iniciales.
          </Text>
        </View>
        <TextField
          label="Dinero inicial (ARS)"
          icon="wallet"
          placeholder="Ej. 500.000,00"
          keyboardType="numeric"
          value={dineroInicial}
          onChangeText={(text) => setDineroInicial(maskArgentineInput(text))}
        />
        <TextField
          label="Tipo de cambio USD (opcional)"
          icon="briefcase"
          placeholder="Ej. 1200"
          keyboardType="numeric"
          value={tipoCambioUsd}
          onChangeText={setTipoCambioUsd}
          error={validationError}
        />
        <Button label="Iniciar período" onPress={handleSubmit} loading={isSubmitting} />
      </View>
    </SafeAreaView>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const isDesktop = useIsDesktop();
  const { isLoading, error, balance, periodo, ultimasTransacciones, refetch } = useDashboard();

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  if (isLoading && ultimasTransacciones.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-canvas" edges={['top']}>
        <ActivityIndicator size="large" color={colors.brand} />
        <Text className="mt-4 font-medium text-[15px] text-ink-secondary">
          Cargando finanzas...
        </Text>
      </SafeAreaView>
    );
  }

  if (periodo && periodo.dinero_inicial === 0) {
    return (
      <InicializarPeriodoForm
        periodoId={periodo.id}
        mes={periodo.mes}
        anio={periodo.anio}
        onComplete={refetch}
      />
    );
  }

  if (error && ultimasTransacciones.length === 0) {
    const isNetworkError = error instanceof NetworkError;
    return (
      <SafeAreaView className="flex-1 justify-center bg-canvas" edges={['top']}>
        <StatusMessage
          icon={isNetworkError ? 'cloud-offline-outline' : 'alert-circle-outline'}
          title={isNetworkError ? 'Sin conexión' : 'Error del sistema'}
          description={
            isNetworkError
              ? 'No pudimos conectarnos al servidor. Por favor, verificá tu conexión de red.'
              : 'Ocurrió un error al procesar la información. Volvé a intentarlo en unos momentos.'
          }
          actionLabel="Reintentar"
          onAction={refetch}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      <FlatList
        data={ultimasTransacciones}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              if (item.id.startsWith('i-') && !item.id.startsWith('i-db-')) {
                notifyMessage(
                  'Información',
                  'El dinero inicial se edita configurando el período desde la pantalla de inicio.',
                );
                return;
              }
              router.push({ pathname: '/editar-transaccion', params: { id: item.id } });
            }}
            className="active:opacity-75"
          >
            <TransaccionItem transaccion={item} />
          </Pressable>
        )}
        contentContainerStyle={{ paddingHorizontal: isDesktop ? 36 : 16 }}
        ListHeaderComponent={<ListHeader balance={balance} periodo={periodo} />}
        ListFooterComponent={<View className="h-6" />}
        ListEmptyComponent={
          <StatusMessage
            icon="receipt-outline"
            title="No hay movimientos"
            description={
              'Todavía no agregaste movimientos a este período. Empezá con "Nuevo movimiento".'
            }
          />
        }
        showsVerticalScrollIndicator={false}
        initialNumToRender={5}
        windowSize={5}
        onRefresh={refetch}
        refreshing={isLoading}
      />
    </SafeAreaView>
  );
}
