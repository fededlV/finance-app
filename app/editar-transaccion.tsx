/**
 * Propósito: Pantalla dedicada para la edición y actualización de transacciones existentes.
 * Ubicación: app/editar-transaccion.tsx
 */

import React, { useState, useMemo } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MovimientoForm, type MovimientoValues } from '../src/components/features/MovimientoForm';
import {
  DEFAULT_CATEGORIAS,
  getCategoriaIdByKey,
  normalizeCategoryKey,
  resolveGastoNota,
  useFinanceStore,
} from '../src/store/useFinanceStore';
import { TipoTransaccion } from '../src/types';
import { parseArgentineToCents, formatArgentineNumber } from '../src/utils/currency';
import { useThemeColors } from '../src/theme/useThemeColors';
import { confirmAction, notifyMessage } from '../src/utils/platform';

export default function EditarTransaccionScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();

  const transacciones = useFinanceStore((state) => state.transacciones);
  const storeCategorias = useFinanceStore((state) => state.categorias);
  const updateTransaccion = useFinanceStore((state) => state.updateTransaccion);
  const deleteTransaccion = useFinanceStore((state) => state.deleteTransaccion);
  const categoriasList = storeCategorias.length > 0 ? storeCategorias : DEFAULT_CATEGORIAS;

  // Buscar transacción
  const transaccion = useMemo(() => {
    return transacciones.find((t) => t.id === id);
  }, [transacciones, id]);

  // Estado del formulario
  const [syncedId, setSyncedId] = useState<string | null>(null);
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tipo, setTipo] = useState<TipoTransaccion>('gasto');
  const [categoria, setCategoria] = useState('alimentacion');
  const [categoriaPersonalizada, setCategoriaPersonalizada] = useState('');
  const [moneda, setMoneda] = useState<'ARS' | 'USD'>('ARS');
  const [origen, setOrigen] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sincronizar valores iniciales cuando llega o cambia la transacción
  if (transaccion && transaccion.id !== syncedId) {
    const displayCents =
      transaccion.tipo === 'ahorro' &&
      transaccion.moneda === 'USD' &&
      transaccion.montoOriginal !== undefined
        ? transaccion.montoOriginal
        : transaccion.monto;

    setSyncedId(transaccion.id);
    setMonto(formatArgentineNumber(displayCents));
    setDescripcion(transaccion.descripcion);
    setTipo(transaccion.tipo);
    setCategoria(normalizeCategoryKey(transaccion.categoria));
    setCategoriaPersonalizada(transaccion.nota ?? '');
    setMoneda(transaccion.moneda || 'ARS');
    setOrigen(transaccion.origen || '');
  }

  if (!transaccion) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator size="large" color={colors.brand} />
        <Text className="mt-4 font-medium text-[15px] text-ink-secondary">
          Cargando transacción...
        </Text>
      </SafeAreaView>
    );
  }

  const handleSelectTipo = (nextTipo: TipoTransaccion) => {
    setTipo(nextTipo);
    if (nextTipo === 'ahorro') {
      setCategoria('ahorro');
    } else if (nextTipo === 'ingreso') {
      setCategoria('trabajo');
    } else if (categoria === 'trabajo' || categoria === 'ahorro') {
      const firstExpenseCat = categoriasList[0];
      setCategoria(firstExpenseCat ? normalizeCategoryKey(firstExpenseCat.nombre) : 'alimentacion');
    }
  };

  const handleGuardar = async () => {
    const rawCents = parseArgentineToCents(monto.trim());
    if (!monto.trim() || isNaN(rawCents) || rawCents <= 0) {
      notifyMessage('Monto inválido', 'Por favor ingresa un monto válido (mayor a cero).');
      return;
    }

    const baseDescripcion = descripcion || tipo.charAt(0).toUpperCase() + tipo.slice(1);

    let gastoNota: string | null = null;
    if (tipo === 'gasto') {
      const notaResult = resolveGastoNota(
        categoria,
        categoriaPersonalizada,
        transaccion.categoria,
        transaccion.nota,
      );
      if (!notaResult.ok) {
        notifyMessage('Categoría requerida', notaResult.error);
        return;
      }
      gastoNota = notaResult.nota;
    }

    setIsSubmitting(true);

    try {
      if (tipo === 'gasto') {
        await updateTransaccion(transaccion.id, {
          tipo: 'gasto',
          data: {
            categoria_id: getCategoriaIdByKey(categoria, categoriasList),
            descripcion: baseDescripcion,
            monto: rawCents,
            fecha: transaccion.fecha,
            nota: gastoNota,
          },
        });
      } else if (tipo === 'ahorro') {
        await updateTransaccion(transaccion.id, {
          tipo: 'ahorro',
          data: {
            descripcion: baseDescripcion,
            monto: rawCents,
            fecha: transaccion.fecha,
            moneda,
            origen: origen.trim() ? origen.trim() : null,
          },
        });
      } else {
        await updateTransaccion(transaccion.id, {
          tipo: 'ingreso',
          data: {
            descripcion: baseDescripcion,
            monto: rawCents,
            fecha: transaccion.fecha,
          },
        });
      }

      setIsSubmitting(false);
      router.back();
    } catch (err) {
      setIsSubmitting(false);
      notifyMessage(
        'Error',
        err instanceof Error ? err.message : 'Error al actualizar la transacción.',
      );
    }
  };

  const handleEliminar = () => {
    confirmAction(
      'Eliminar registro',
      '¿Estás seguro de que querés eliminar este registro?',
      'Eliminar',
      async () => {
        setIsSubmitting(true);
        try {
          await deleteTransaccion(transaccion.id);
          setIsSubmitting(false);
          router.back();
        } catch (err) {
          setIsSubmitting(false);
          notifyMessage(
            'Error',
            err instanceof Error ? err.message : 'No se pudo eliminar la transacción.',
          );
        }
      },
    );
  };

  const values = {
    monto,
    descripcion,
    tipo,
    categoria,
    categoriaPersonalizada,
    moneda,
    origen,
  };

  const handleChange = (changes: Partial<MovimientoValues>) => {
    if (changes.monto !== undefined) setMonto(changes.monto);
    if (changes.descripcion !== undefined) setDescripcion(changes.descripcion);
    if (changes.categoria !== undefined) setCategoria(changes.categoria);
    if (changes.categoriaPersonalizada !== undefined) {
      setCategoriaPersonalizada(changes.categoriaPersonalizada);
    }
    if (changes.moneda !== undefined) setMoneda(changes.moneda);
    if (changes.origen !== undefined) setOrigen(changes.origen);
  };

  return (
    <MovimientoForm
      title="Editar movimiento"
      submitLabel="Guardar cambios"
      values={values}
      categorias={categoriasList}
      isSubmitting={isSubmitting}
      onDelete={handleEliminar}
      onChange={handleChange}
      onSelectTipo={handleSelectTipo}
      onSubmit={handleGuardar}
      onCancel={() => router.back()}
    />
  );
}
