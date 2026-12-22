/**
 * Propósito: Configuración adaptada a Expo Router.
 * Ubicación: app/(tabs)/configuracion.tsx
 */

import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from 'nativewind';
import { SecuritySettings } from '../../src/components/features/SecuritySettings';
import { useAuthStore } from '../../src/store/useAuthStore';
import { confirmAction } from '../../src/utils/platform';

type ThemeValue = 'light' | 'dark' | 'system';

interface ThemeOptionProps {
  title: string;
  value: ThemeValue;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  selectedScheme: 'light' | 'dark' | undefined;
  onSelect: (value: ThemeValue) => void;
}

function ThemeOption({ title, value, icon, selectedScheme, onSelect }: ThemeOptionProps) {
  const isSelected = selectedScheme === value;
  return (
    <TouchableOpacity
      onPress={() => onSelect(value)}
      className={`flex-row items-center justify-between p-4 rounded-2xl mb-2 border ${
        isSelected
          ? 'bg-[#2D6A4F]/10 border-[#2D6A4F]'
          : 'bg-gray-50 dark:bg-zinc-900 border-transparent'
      }`}
    >
      <View className="flex-row items-center">
        <View
          className={`w-10 h-10 rounded-full items-center justify-center ${isSelected ? 'bg-[#2D6A4F]' : 'bg-gray-200 dark:bg-zinc-800'}`}
        >
          <Ionicons name={icon} size={20} color={isSelected ? '#FFF' : '#666'} />
        </View>
        <Text
          className={`ml-3 font-semibold ${isSelected ? 'text-[#2D6A4F]' : 'text-gray-700 dark:text-zinc-300'}`}
        >
          {title}
        </Text>
      </View>
      {isSelected && <Ionicons name="checkmark-circle" size={24} color="#2D6A4F" />}
    </TouchableOpacity>
  );
}

export default function ConfiguracionScreen() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const logoutAll = useAuthStore((s) => s.logoutAll);

  const displayName = user?.nombre?.trim() || 'Usuario';
  const displayEmail = user?.email ?? '';
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = () => {
    confirmAction('Cerrar Sesión', '¿Estás seguro de que deseas salir?', 'Cerrar Sesión', logout);
  };

  const handleLogoutAll = () => {
    confirmAction(
      'Cerrar en todos los dispositivos',
      'Se cerrará tu sesión activa en todos los dispositivos conectados.',
      'Cerrar todas',
      logoutAll,
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-black" edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Configuración</Text>

        {/* Sección de Perfil */}
        <View className="bg-gray-50 dark:bg-zinc-900 p-5 rounded-[24px] mb-6 flex-row items-center shadow-sm border border-gray-100 dark:border-zinc-800">
          <View className="w-16 h-16 rounded-full bg-[#2D6A4F] items-center justify-center shadow-md">
            <Text className="text-white text-2xl font-bold">{initial}</Text>
          </View>
          <View className="ml-4 flex-1">
            <Text className="text-lg font-bold text-gray-900 dark:text-white">{displayName}</Text>
            {displayEmail ? (
              <Text className="text-gray-500 dark:text-zinc-400 text-xs">{displayEmail}</Text>
            ) : null}
          </View>
        </View>

        {/* Sección de Tema */}
        <Text className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase mb-3 ml-1 tracking-widest">
          APARIENCIA
        </Text>
        <View className="mb-6">
          <ThemeOption
            title="Modo Claro"
            value="light"
            icon="sunny-outline"
            selectedScheme={colorScheme}
            onSelect={setColorScheme}
          />
          <ThemeOption
            title="Modo Oscuro"
            value="dark"
            icon="moon-outline"
            selectedScheme={colorScheme}
            onSelect={setColorScheme}
          />
          <ThemeOption
            title="Sistema"
            value="system"
            icon="settings-outline"
            selectedScheme={colorScheme}
            onSelect={setColorScheme}
          />
        </View>

        {/* Sección de Seguridad */}
        <Text className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase mb-3 ml-1 tracking-widest">
          SEGURIDAD
        </Text>
        <SecuritySettings />

        {/* Sección de Cuenta */}
        <Text className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase mb-3 ml-1 tracking-widest">
          CUENTA
        </Text>
        <TouchableOpacity
          onPress={handleLogout}
          className="flex-row items-center p-4 rounded-2xl bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 mb-3"
        >
          <Ionicons name="log-out-outline" size={22} color="#791F1F" />
          <Text className="ml-3 font-bold text-[#791F1F]">Cerrar Sesión</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleLogoutAll}
          className="flex-row items-center p-4 rounded-2xl bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800"
        >
          <Ionicons name="phone-portrait-outline" size={22} color="#a1a1aa" />
          <Text className="ml-3 font-semibold text-gray-700 dark:text-zinc-300">
            Cerrar sesión en todos los dispositivos
          </Text>
        </TouchableOpacity>

        <View className="mt-12 items-center">
          <Text className="text-gray-400 dark:text-zinc-600 text-[10px] tracking-widest font-bold">
            FINANCEAPP v1.0.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
