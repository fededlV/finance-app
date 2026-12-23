import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DemoBadge } from '../../src/components/features/wallets/DemoBadge';
import { NewWalletForm } from '../../src/components/features/wallets/NewWalletForm';
import { useLoadedWallets } from '../../src/components/features/wallets/useLoadedWallets';
import { WalletCard } from '../../src/components/features/wallets/WalletCard';
import { WalletsSummary } from '../../src/components/features/wallets/WalletsSummary';
import { useIsDesktop } from '../../src/components/layout/useIsDesktop';
import { Button } from '../../src/components/ui/Button';
import { StatusMessage } from '../../src/components/ui/StatusMessage';
import { useThemeColors } from '../../src/theme/useThemeColors';

export default function BilleterasScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const isDesktop = useIsDesktop();
  const { status, wallets, load } = useLoadedWallets();
  const [dialogOpen, setDialogOpen] = useState(false);

  // A native Modal would draw above the app lock, so only desktop Web uses a dialog
  const openForm = () => (isDesktop ? setDialogOpen(true) : router.push('/nueva-billetera'));

  const renderContent = () => {
    if (status === 'error') {
      return (
        <StatusMessage
          icon="alert-circle-outline"
          title="No pudimos cargar tus billeteras"
          description="Volvé a intentarlo en unos momentos."
          actionLabel="Reintentar"
          onAction={() => void load()}
        />
      );
    }
    if (status !== 'ready') {
      return (
        <View testID="wallets-loading" className="py-16">
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      );
    }
    if (wallets.length === 0) {
      return (
        <StatusMessage
          icon="wallet-outline"
          title="Todavía no tenés billeteras"
          description="Agregá una para estimar cuánto rinde tu dinero."
        />
      );
    }
    return (
      <>
        <WalletsSummary wallets={wallets} />
        <Text accessibilityRole="header" className="font-semibold text-[17px] text-ink">
          Tus billeteras ({wallets.length})
        </Text>
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {wallets.map((wallet, index) => (
            <View key={wallet.id} style={{ width: isDesktop ? '49%' : '100%' }}>
              <WalletCard wallet={wallet} index={index} />
            </View>
          ))}
        </View>
      </>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: isDesktop ? 36 : 16, paddingVertical: 16 }}
      >
        <View className="gap-4">
          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <Text accessibilityRole="header" className="font-bold text-[28px] text-ink">
              Billeteras
            </Text>
            <Button label="Agregar billetera" onPress={openForm} className="h-11" />
          </View>
          <DemoBadge />
          {renderContent()}
        </View>
      </ScrollView>

      {isDesktop && dialogOpen ? (
        <Modal transparent animationType="fade" onRequestClose={() => setDialogOpen(false)}>
          <View
            testID="new-wallet-dialog"
            className="flex-1 items-center justify-center bg-scrim/50 p-6"
          >
            <ScrollView
              className="w-full max-w-xl grow-0 rounded-[28px] bg-surface"
              contentContainerStyle={{ padding: 28 }}
            >
              <NewWalletForm onClose={() => setDialogOpen(false)} />
            </ScrollView>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}
