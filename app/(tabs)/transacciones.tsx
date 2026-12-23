/**
 * Propósito: Listado general de transacciones (Gastos, Ingresos, Ahorros) con filtros avanzados.
 * Ubicación: app/(tabs)/transacciones.tsx
 */

import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import TransaccionItem from '../../src/components/ui/TransaccionItem';
import CategoriaChip from '../../src/components/ui/CategoriaChip';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { StatusMessage } from '../../src/components/ui/StatusMessage';
import { TextField } from '../../src/components/ui/TextField';
import { useIsDesktop } from '../../src/components/layout/useIsDesktop';
import {
  DEFAULT_CATEGORIAS,
  normalizeCategoryKey,
  useFinanceStore,
} from '../../src/store/useFinanceStore';
import { TipoTransaccion } from '../../src/types';
import { useThemeColors } from '../../src/theme/useThemeColors';
import { formatPeriodo } from '../../src/utils/date';
import { confirmAction, notifyMessage } from '../../src/utils/platform';

const TIPOS = [
  { value: 'gasto', label: 'Gastos' },
  { value: 'ingreso', label: 'Ingresos' },
  { value: 'ahorro', label: 'Ahorros' },
] as const;

export default function TransaccionesScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const colors = useThemeColors();
  const gutter = useIsDesktop() ? 36 : 16;

  const transacciones = useFinanceStore((state) => state.transacciones) ?? [];
  const deleteTransaccion = useFinanceStore((state) => state.deleteTransaccion);
  const isLoading = useFinanceStore((state) => state.isLoading);
  const fetchDatos = useFinanceStore((state) => state.fetchDatos);
  const periodo = useFinanceStore((state) => state.periodo);
  const periodos = useFinanceStore((state) => state.periodos) ?? [];
  const storeCategorias = useFinanceStore((state) => state.categorias);

  // Tab activa: 'gasto' | 'ingreso' | 'ahorro'
  // The route param owns the filter: tabs stay mounted, so local state would ignore Inicio shortcuts
  const activeTab = TIPOS.find(({ value }) => value === params.tipo)?.value ?? 'gasto';

  // Filtros locales
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchDatos();
    }, [fetchDatos]),
  );

  const data = transacciones.filter((t) => t?.tipo === activeTab);

  // Combinar filtros
  let filteredData = data;

  if (searchQuery.trim()) {
    filteredData = filteredData.filter((t) =>
      t.descripcion.toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );
  }

  if (activeTab === 'gasto' && categoriaSeleccionada) {
    filteredData = filteredData.filter((g) => g?.categoria === categoriaSeleccionada);
  }

  if (fechaDesde.trim()) {
    filteredData = filteredData.filter((t) => t.fecha >= fechaDesde.trim());
  }

  if (fechaHasta.trim()) {
    filteredData = filteredData.filter((t) => t.fecha <= fechaHasta.trim());
  }

  const confirmDelete = (id: string) => {
    if (id.startsWith('i-') && !id.startsWith('i-db-')) {
      notifyMessage(
        'Acción no permitida',
        'No se puede eliminar la transacción virtual de dinero inicial.',
      );
      return;
    }

    confirmAction(
      'Eliminar registro',
      '¿Estás seguro de que querés eliminar este registro?',
      'Eliminar',
      async () => {
        try {
          await deleteTransaccion(id);
        } catch (err) {
          notifyMessage(
            'Error',
            err instanceof Error ? err.message : 'No se pudo eliminar la transacción.',
          );
        }
      },
    );
  };

  const selectTipo = (tipo: TipoTransaccion) => {
    router.setParams({ tipo });
    setCategoriaSeleccionada(null); // Resetear filtro de categoría
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      <View className="gap-4 pb-3 pt-4">
        <Text
          accessibilityRole="header"
          className="font-bold text-[28px] text-ink"
          style={{ paddingHorizontal: gutter }}
        >
          Movimientos
        </Text>

        {periodos.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: gutter }}
            className="grow-0"
          >
            {periodos.map((p) => (
              <CategoriaChip
                key={p.id}
                label={formatPeriodo(p)}
                activo={periodo?.id === p.id}
                onPress={() => fetchDatos(p.id)}
              />
            ))}
          </ScrollView>
        ) : null}

        <View className="gap-3" style={{ paddingHorizontal: gutter }}>
          <SegmentedControl options={TIPOS} value={activeTab} onChange={selectTipo} />
          <TextField
            label="Buscar por descripción"
            placeholder="Ej. Supermercado"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <TextField
                label="Desde"
                placeholder="AAAA-MM-DD"
                value={fechaDesde}
                onChangeText={setFechaDesde}
              />
            </View>
            <View className="flex-1">
              <TextField
                label="Hasta"
                placeholder="AAAA-MM-DD"
                value={fechaHasta}
                onChangeText={setFechaHasta}
              />
            </View>
          </View>
        </View>

        {activeTab === 'gasto' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: gutter }}
            className="grow-0"
          >
            <CategoriaChip
              label="Todos"
              activo={categoriaSeleccionada === null}
              onPress={() => setCategoriaSeleccionada(null)}
            />
            {(storeCategorias.length > 0 ? storeCategorias : DEFAULT_CATEGORIAS).map((cat) => {
              const catKey = normalizeCategoryKey(cat.nombre);
              return (
                <CategoriaChip
                  key={cat.id}
                  label={cat.nombre}
                  activo={categoriaSeleccionada === catKey}
                  onPress={() => setCategoriaSeleccionada(catKey)}
                />
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {/* Lista de Transacciones */}
      {isLoading && filteredData.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      ) : (
        <FlatList
          data={filteredData}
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
              onLongPress={() => confirmDelete(item.id)}
              className="active:opacity-70"
            >
              <TransaccionItem transaccion={item} />
            </Pressable>
          )}
          contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 24 }}
          ListEmptyComponent={
            <StatusMessage
              icon="receipt-outline"
              title="No hay movimientos"
              description="No encontramos registros con estos filtros."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
