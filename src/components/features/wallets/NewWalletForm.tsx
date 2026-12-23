import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useWalletsStore } from '../../../store/useWalletsStore';
import { useThemeColors } from '../../../theme/useThemeColors';
import { maskArgentineInput } from '../../../utils/currency';
import { estimateYield, formatTna } from '../../../utils/yield';
import { Button } from '../../ui/Button';
import CategoriaChip from '../../ui/CategoriaChip';
import { Icon } from '../../ui/Icon';
import { MoneyText } from '../../ui/MoneyText';
import { TextField } from '../../ui/TextField';
import { DemoBadge } from './DemoBadge';
import { parseWalletForm, type WalletFormErrors, type WalletFormValues } from './walletForm';

const POPULAR_WALLETS = ['Naranja X', 'Mercado Pago', 'Ualá', 'Personal Pay', 'Cocos'];
const EMPTY: WalletFormValues = { nombre: '', saldo: '', tna: '', tope: '' };
const maskAmount = (text: string) => (text ? maskArgentineInput(text) : '');

export function NewWalletForm({ onClose }: { onClose: () => void }) {
  const colors = useThemeColors();
  const create = useWalletsStore((state) => state.create);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<WalletFormErrors>({});
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);

  const { input } = parseWalletForm(values);
  const estimate = estimateYield(input);

  const change = (field: keyof WalletFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSave = async () => {
    const parsed = parseWalletForm(values);
    setErrors(parsed.errors);
    setSaveError(false);
    if (Object.keys(parsed.errors).length > 0) {
      return;
    }
    setSaving(true);
    try {
      await create(parsed.input);
      onClose();
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text accessibilityRole="header" className="flex-1 font-bold text-xl text-ink">
          Nueva billetera
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          onPress={onClose}
          className="h-11 w-11 items-center justify-center rounded-xl border border-line bg-raised active:opacity-80"
        >
          <Icon name="x" size={20} color={colors.icon} />
        </Pressable>
      </View>
      <DemoBadge />

      <View className="flex-row flex-wrap gap-y-2">
        {POPULAR_WALLETS.map((nombre) => (
          <CategoriaChip
            key={nombre}
            label={nombre}
            activo={values.nombre === nombre}
            onPress={() => change('nombre', nombre)}
          />
        ))}
      </View>

      <TextField
        label="Nombre de la billetera"
        icon="wallet"
        placeholder="Ej. Naranja X"
        value={values.nombre}
        onChangeText={(text) => change('nombre', text)}
        error={errors.nombre}
      />
      <TextField
        label="Saldo actual (ARS)"
        icon="wallet"
        placeholder="Ej. 350.000,00"
        keyboardType="numeric"
        value={values.saldo}
        onChangeText={(text) => change('saldo', maskAmount(text))}
        error={errors.saldo}
      />
      <TextField
        label="TNA anual (%)"
        icon="percent"
        placeholder="Ej. 38,0"
        keyboardType="numeric"
        value={values.tna}
        onChangeText={(text) => change('tna', maskAmount(text))}
        error={errors.tna}
      />
      <TextField
        label="Tope remunerado (opcional)"
        icon="landmark"
        placeholder="Ej. 600.000,00"
        keyboardType="numeric"
        value={values.tope}
        onChangeText={(text) => change('tope', maskAmount(text))}
        error={errors.tope}
      />

      <View className="gap-2 rounded-2xl bg-income-subtle p-4">
        <Text className="font-semibold text-xs text-income-text">
          Rendimiento estimado ({formatTna(input.tna_bps)} TNA)
        </Text>
        <View className="flex-row flex-wrap gap-x-6 gap-y-2">
          {(
            [
              ['Diario', estimate.diario],
              ['Mensual (30 días)', estimate.mensual],
              ['Anual', estimate.anual],
            ] as const
          ).map(([label, cents]) => (
            <View key={label}>
              <Text className="font-normal text-[13px] text-income-text">{label}</Text>
              <MoneyText
                cents={cents}
                prefix="+"
                className="font-bold text-[17px] text-income-text"
              />
            </View>
          ))}
        </View>
      </View>

      {saveError ? (
        <Text accessibilityRole="alert" className="font-medium text-[13px] text-brand-text">
          No se pudo guardar la billetera.
        </Text>
      ) : null}
      <Button label="Guardar billetera" onPress={() => void handleSave()} loading={saving} />
    </View>
  );
}
