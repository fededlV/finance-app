/**
 * Propósito: Pantalla dedicada para el registro de nuevas transacciones.
 * Ubicación: app/agregar-transaccion.tsx
 */

import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { MovimientoForm, type MovimientoValues } from '../src/components/features/MovimientoForm';
import {
  DEFAULT_CATEGORIAS,
  getCategoriaIdByKey,
  resolveGastoNota,
  selectMostFrequentCategory,
  useFinanceStore,
} from '../src/store/useFinanceStore';
import { TipoTransaccion } from '../src/types';
import { parseArgentineToCents } from '../src/utils/currency';
import { notifyMessage } from '../src/utils/platform';

export default function AgregarTransaccionScreen() {
  const router = useRouter();
  const addTransaccion = useFinanceStore((state) => state.addTransaccion);
  const storeCategorias = useFinanceStore((state) => state.categorias);
  const mostFrequentCategory = useFinanceStore(selectMostFrequentCategory);
  const categoriasList = storeCategorias.length > 0 ? storeCategorias : DEFAULT_CATEGORIAS;

  // Estado del formulario
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tipo, setTipo] = useState<TipoTransaccion>('gasto');
  const [categoria, setCategoria] = useState(mostFrequentCategory || 'alimentacion');
  const [categoriaPersonalizada, setCategoriaPersonalizada] = useState('');
  const [moneda, setMoneda] = useState<'ARS' | 'USD'>('ARS');
  const [origen, setOrigen] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectTipo = (nextTipo: TipoTransaccion) => {
    setTipo(nextTipo);
    if (nextTipo === 'ahorro') {
      setCategoria('ahorro');
    } else if (nextTipo === 'ingreso') {
      setCategoria('otros');
    } else {
      setCategoria(mostFrequentCategory || 'alimentacion');
    }
  };

  const handleGuardar = async () => {
    const rawCents = parseArgentineToCents(monto.trim());
    if (!monto.trim() || isNaN(rawCents) || rawCents <= 0) {
      notifyMessage('Monto inválido', 'Por favor ingresa un monto válido (mayor a cero).');
      return;
    }

    const baseDescripcion = descripcion || tipo.charAt(0).toUpperCase() + tipo.slice(1);
    const fechaHoy = new Date().toISOString().split('T')[0];

    let gastoNota: string | null = null;
    if (tipo === 'gasto') {
      const notaResult = resolveGastoNota(categoria, categoriaPersonalizada);
      if (!notaResult.ok) {
        notifyMessage('Categoría requerida', notaResult.error);
        return;
      }
      gastoNota = notaResult.nota;
    }

    setIsSubmitting(true);

    try {
      if (tipo === 'gasto') {
        await addTransaccion('gasto', {
          categoria_id: getCategoriaIdByKey(categoria, categoriasList),
          descripcion: baseDescripcion,
          monto: rawCents,
          fecha: fechaHoy,
          nota: gastoNota,
        });
      } else if (tipo === 'ahorro') {
        await addTransaccion('ahorro', {
          descripcion: baseDescripcion,
          monto: rawCents,
          fecha: fechaHoy,
          moneda,
          ...(origen.trim() ? { origen: origen.trim() } : {}),
        });
      } else {
        await addTransaccion('ingreso', {
          descripcion: baseDescripcion,
          monto: rawCents,
          fecha: fechaHoy,
        });
      }

      setIsSubmitting(false);
      router.back();
    } catch (err) {
      setIsSubmitting(false);
      notifyMessage(
        'Error',
        err instanceof Error ? err.message : 'Error al registrar la transacción.',
      );
    }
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
      title="Nuevo movimiento"
      submitLabel="Guardar movimiento"
      values={values}
      categorias={categoriasList}
      isSubmitting={isSubmitting}
      autoFocus
      onChange={handleChange}
      onSelectTipo={handleSelectTipo}
      onSubmit={handleGuardar}
      onCancel={() => router.back()}
    />
  );
}
