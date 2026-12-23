import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { isOtrosCategory, normalizeCategoryKey } from '../../store/useFinanceStore';
import { useThemeColors } from '../../theme/useThemeColors';
import type { TipoTransaccion } from '../../types';
import type { Categoria, Moneda } from '../../types/finance';
import { getCurrencySymbol, maskArgentineInput } from '../../utils/currency';
import { Button } from '../ui/Button';
import { SegmentedControl } from '../ui/SegmentedControl';
import { TextField } from '../ui/TextField';

export interface MovimientoValues {
  monto: string;
  descripcion: string;
  tipo: TipoTransaccion;
  categoria: string;
  categoriaPersonalizada: string;
  moneda: Moneda;
  origen: string;
}

interface Props {
  title: string;
  submitLabel: string;
  values: MovimientoValues;
  categorias: Categoria[];
  isSubmitting: boolean;
  autoFocus?: boolean;
  onChange: (changes: Partial<MovimientoValues>) => void;
  onSelectTipo: (tipo: TipoTransaccion) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onDelete?: () => void;
}

const TIPOS = [
  { value: 'gasto', label: 'Gasto' },
  { value: 'ingreso', label: 'Ingreso' },
  { value: 'ahorro', label: 'Ahorro' },
] as const;

const MONEDAS = [
  { value: 'ARS', label: 'ARS' },
  { value: 'USD', label: 'USD' },
] as const;

const resolveIoniconName = (name: string): keyof typeof Ionicons.glyphMap =>
  name in Ionicons.glyphMap ? (name as keyof typeof Ionicons.glyphMap) : 'ellipsis-horizontal';

/** Fields shared by the new and edit screens; each screen owns its state and submit rules. */
export function MovimientoForm({
  title,
  submitLabel,
  values,
  categorias,
  isSubmitting,
  autoFocus = false,
  onChange,
  onSelectTipo,
  onSubmit,
  onCancel,
  onDelete,
}: Props) {
  const colors = useThemeColors();
  const symbol = getCurrencySymbol(values.tipo === 'ahorro' ? values.moneda : 'ARS');

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-xl flex-1 gap-5 self-center px-5 py-4">
            <View className="flex-row items-center justify-between gap-3">
              <Text accessibilityRole="header" className="flex-1 font-bold text-[28px] text-ink">
                {title}
              </Text>
              {onDelete ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar movimiento"
                  onPress={onDelete}
                  className="h-11 w-11 items-center justify-center rounded-[14px] bg-brand-subtle active:opacity-80"
                >
                  <Ionicons name="trash-outline" size={20} color={colors.brand} />
                </Pressable>
              ) : null}
            </View>

            <SegmentedControl options={TIPOS} value={values.tipo} onChange={onSelectTipo} />

            <View className="flex-row items-center justify-center gap-2 py-4">
              <Text className="font-bold text-[32px] text-ink-tertiary">{symbol}</Text>
              <TextInput
                accessibilityLabel="Monto"
                className="min-w-[150px] font-bold text-[40px] text-ink"
                placeholder="0"
                placeholderTextColor={colors['ink-tertiary']}
                keyboardType="numeric"
                value={values.monto}
                onChangeText={(text) => onChange({ monto: maskArgentineInput(text) })}
                autoFocus={autoFocus}
              />
            </View>

            <TextField
              label="Descripción"
              placeholder="Ej. Almuerzo, Sueldo, Ahorro mes..."
              value={values.descripcion}
              onChangeText={(descripcion) => onChange({ descripcion })}
            />

            {values.tipo === 'gasto' ? (
              <View className="gap-2">
                <Text className="font-semibold text-xs text-ink-secondary">Categoría</Text>
                <View className="flex-row flex-wrap justify-between gap-y-3">
                  {categorias.map((cat) => {
                    const catKey = normalizeCategoryKey(cat.nombre);
                    const isSelected = normalizeCategoryKey(values.categoria) === catKey;
                    return (
                      <Pressable
                        key={cat.id}
                        accessibilityRole="button"
                        accessibilityLabel={cat.nombre}
                        aria-selected={isSelected}
                        onPress={() => onChange({ categoria: catKey })}
                        className={`h-12 w-[48%] flex-row items-center gap-1.5 rounded-2xl border px-2.5 ${
                          isSelected ? 'border-brand bg-brand-subtle' : 'border-line bg-surface'
                        }`}
                      >
                        <Ionicons
                          name={resolveIoniconName(cat.icono)}
                          size={20}
                          color={isSelected ? colors.brand : colors.icon}
                        />
                        <Text
                          numberOfLines={1}
                          className={`flex-1 font-semibold text-[13px] ${
                            isSelected ? 'text-brand-text' : 'text-ink-secondary'
                          }`}
                        >
                          {cat.nombre}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {isOtrosCategory(values.categoria) ? (
                  <TextField
                    label="Especificar categoría"
                    placeholder="Ej. Mascotas, Regalos, Viajes..."
                    value={values.categoriaPersonalizada}
                    onChangeText={(categoriaPersonalizada) => onChange({ categoriaPersonalizada })}
                  />
                ) : null}
              </View>
            ) : null}

            {values.tipo === 'ahorro' ? (
              <>
                <SegmentedControl
                  options={MONEDAS}
                  value={values.moneda}
                  onChange={(moneda) => onChange({ moneda })}
                />
                <TextField
                  label="Origen"
                  placeholder="Ej. Sueldo, Regalo, Aguinaldo..."
                  value={values.origen}
                  onChangeText={(origen) => onChange({ origen })}
                />
              </>
            ) : null}

            <View className="mt-auto gap-3 pt-4">
              <Button label={submitLabel} onPress={onSubmit} loading={isSubmitting} />
              <Button label="Cancelar" variant="secondary" onPress={onCancel} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
