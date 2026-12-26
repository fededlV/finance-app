import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { NewWalletForm } from '../../src/components/features/wallets/NewWalletForm';

export default function NuevaBilleteraScreen() {
  const router = useRouter();
  // Tabs keep this screen mounted, so a new key clears the form for the next wallet
  const [formKey, setFormKey] = useState(0);

  const handleClose = () => {
    setFormKey((key) => key + 1);
    router.navigate('/billeteras');
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView keyboardShouldPersistTaps="handled">
          <View className="w-full max-w-xl self-center p-5">
            <NewWalletForm key={formKey} onClose={handleClose} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
