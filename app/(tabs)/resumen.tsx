/**
 * Propósito: Estadísticas adaptadas a Expo Router con cálculo de evolución de ahorros.
 * Ubicación: app/(tabs)/resumen.tsx
 */

import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PolarChart, Pie, CartesianChart, Bar } from 'victory-native';
import {
  getCategoriaDisplay,
  getCategoriaKeyById,
  useFinanceStore,
} from '../../src/store/useFinanceStore';
import ComparacionMensualCard from '../../src/components/features/ComparacionMensualCard';
import { api } from '../../src/services/api';
import { useIsDesktop } from '../../src/components/layout/useIsDesktop';
import { Button } from '../../src/components/ui/Button';
import { MoneyText } from '../../src/components/ui/MoneyText';
import { useThemeColors } from '../../src/theme/useThemeColors';
import { MESES, formatPeriodo } from '../../src/utils/date';
import { exportXlsxBase64, notifyMessage } from '../../src/utils/platform';
import { Ahorro } from '../../src/types/finance';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="rounded-[20px] border border-line bg-surface p-5">
      <Text accessibilityRole="header" className="mb-4 font-semibold text-[17px] text-ink">
        {title}
      </Text>
      {children}
    </View>
  );
}

function EmptyText({ children }: { children: string }) {
  return (
    <Text className="py-4 text-center font-normal text-[15px] text-ink-secondary">{children}</Text>
  );
}

function PercentCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <View className="flex-1 rounded-[20px] border border-line bg-surface p-4">
      <Text className="font-normal text-[13px] text-ink-secondary">{label}</Text>
      <Text className={`font-bold text-xl ${tone}`}>{value.toFixed(1)}%</Text>
    </View>
  );
}

export default function ResumenScreen() {
  const transacciones = useFinanceStore((state) => state.transacciones);
  const periodos = useFinanceStore((state) => state.periodos);
  const fetchDatos = useFinanceStore((state) => state.fetchDatos);
  const comparativa = useFinanceStore((state) => state.comparativa);
  const categorias = useFinanceStore((state) => state.categorias);
  const resumen = useFinanceStore((state) => state.resumen);
  const periodo = useFinanceStore((state) => state.periodo);
  const colors = useThemeColors();
  const isDesktop = useIsDesktop();

  const [ahorros, setAhorros] = useState<Ahorro[]>([]);
  const [loading, setLoading] = useState(true);
  const [historicoGastos, setHistoricoGastos] = useState<{ mes: string; monto: number }[]>([]);
  const [exporting, setExporting] = useState(false);

  const handleExportExcel = async () => {
    if (!periodo?.id) {
      notifyMessage('Error', 'No hay un período activo para exportar.');
      return;
    }

    try {
      setExporting(true);
      const base64Data = await api.exportarPeriodoExcel(periodo.id);
      await exportXlsxBase64(base64Data, `Resumen_Periodo_${periodo.id}.xlsx`);
    } catch (error) {
      console.error('Error al exportar Excel:', error);
      const errMsg =
        error instanceof Error ? error.message : 'No se pudo exportar el archivo Excel.';
      notifyMessage('Error', errMsg);
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    async function loadHistoricalData() {
      try {
        setLoading(true);
        await fetchDatos();
        const list = await api.getAhorros();
        setAhorros(list);
      } catch (err) {
        console.warn('Failed to load savings history:', err);
      } finally {
        setLoading(false);
      }
    }
    loadHistoricalData();
  }, [fetchDatos]);

  const balance = useMemo(() => {
    const safeTrans = transacciones ?? [];
    const ingresos = safeTrans
      .filter((x) => x?.tipo === 'ingreso')
      .reduce((a, b) => a + (b?.monto ?? 0), 0);
    const egresos = safeTrans
      .filter((x) => x?.tipo === 'gasto')
      .reduce((a, b) => a + (b?.monto ?? 0), 0);
    const ahorrosTotal = safeTrans
      .filter((x) => x?.tipo === 'ahorro')
      .reduce((a, b) => a + (b?.monto ?? 0), 0);
    return { total: ingresos - egresos, ingresos, egresos, ahorros: ahorrosTotal };
  }, [transacciones]);

  const dataPie = useMemo(() => {
    const list = resumen?.gastos_por_categoria ?? [];
    const colorScale = [
      colors['brand-fill'],
      colors.savings,
      colors.usd,
      colors.income,
      colors.expense,
      colors.icon,
      colors['ink-tertiary'],
    ];

    return list.map((g, index) => ({
      x: g.nombre,
      y: g.total,
      porcentaje: g.porcentaje,
      color: colorScale[index % colorScale.length],
    }));
  }, [resumen, colors]);

  const percentageAhorro =
    (balance?.ingresos ?? 0) > 0 ? ((balance?.ahorros ?? 0) / (balance?.ingresos ?? 1)) * 100 : 0;
  const eficiencia =
    (balance?.ingresos ?? 0) > 0
      ? (1 - (balance?.egresos ?? 0) / (balance?.ingresos ?? 1)) * 100
      : 0;

  // Ordenar periodos de forma cronológica ascendente
  const periodosOrdenados = useMemo(() => {
    return [...periodos].sort((a, b) => {
      if (a.anio !== b.anio) return a.anio - b.anio;
      return a.mes - b.mes;
    });
  }, [periodos]);

  useEffect(() => {
    async function loadGastosHistoricos() {
      if (periodosOrdenados.length === 0) return;
      try {
        const last3 = periodosOrdenados.slice(-3);
        const data = await Promise.all(
          last3.map(async (p) => {
            const res = await api.getResumen(p.id);
            return {
              mes: MESES[p.mes - 1]?.slice(0, 3) ?? 'Mes',
              monto: res.total_gastado,
            };
          }),
        );
        setHistoricoGastos(data);
      } catch (err) {
        console.warn('Failed to load historical expenses:', err);
      }
    }
    loadGastosHistoricos();
  }, [periodosOrdenados]);

  // Calcular crecimiento acumulado de ahorros en ARS y USD
  const evolucionAhorros = useMemo(() => {
    let acumuladoArs = 0;
    let acumuladoUsd = 0;

    return periodosOrdenados.map((p) => {
      const ahorrosDelPeriodo = ahorros.filter((a) => a && a.periodo_id === p.id);

      const totalArsDelPeriodo = ahorrosDelPeriodo
        .filter((a) => a.moneda === 'ARS')
        .reduce((sum, curr) => sum + (curr.monto ?? 0), 0);

      const totalUsdDelPeriodo = ahorrosDelPeriodo
        .filter((a) => a.moneda === 'USD')
        .reduce((sum, curr) => sum + (curr.monto ?? 0), 0);

      acumuladoArs += totalArsDelPeriodo;
      acumuladoUsd += totalUsdDelPeriodo;

      return {
        periodoId: p.id,
        mes: p.mes,
        anio: p.anio,
        montoArs: acumuladoArs,
        montoUsd: acumuladoUsd,
      };
    });
  }, [periodosOrdenados, ahorros]);

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: isDesktop ? 36 : 16, paddingVertical: 16 }}
        contentContainerClassName="gap-4"
      >
        <View className="flex-row items-center justify-between gap-3">
          <Text accessibilityRole="header" className="font-bold text-[28px] text-ink">
            Análisis
          </Text>
          {periodo && periodo.id > 0 ? (
            <Button
              label="Exportar Excel"
              variant="secondary"
              onPress={handleExportExcel}
              loading={exporting}
              className="h-11"
            />
          ) : null}
        </View>

        <View className={isDesktop ? 'flex-row gap-4' : 'gap-4'}>
          <ComparacionMensualCard
            titulo="Gastos del mes"
            actual={comparativa?.periodo_actual?.total_gastado ?? balance.egresos}
            anterior={comparativa?.periodo_anterior?.total_gastado}
            tipo="gasto"
          />
          <ComparacionMensualCard
            titulo="Ahorro del mes"
            actual={comparativa?.periodo_actual?.total_ahorrado_ars ?? balance.ahorros}
            anterior={comparativa?.periodo_anterior?.total_ahorrado_ars}
            tipo="ahorro"
          />
        </View>

        <View className="flex-row gap-4">
          <PercentCard label="% Ahorro" value={percentageAhorro} tone="text-savings-text" />
          <PercentCard label="Eficiencia" value={eficiencia} tone="text-income-text" />
        </View>

        <Section title="Gastos por categoría">
          {dataPie.length > 0 ? (
            <>
              <View style={{ height: 260, width: '100%' }}>
                <PolarChart data={dataPie} labelKey="x" valueKey="y" colorKey="color">
                  <Pie.Chart />
                </PolarChart>
              </View>
              <View className="mt-4 flex-row flex-wrap justify-center gap-x-4 gap-y-2">
                {dataPie.map((item) => (
                  <View key={item.x} className="flex-row items-center gap-2">
                    <View
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <Text className="font-normal text-[13px] text-ink-secondary">
                      {item.x}: {item.porcentaje.toFixed(1)}%
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <EmptyText>No hay gastos registrados en este período.</EmptyText>
          )}
        </Section>

        {/* Evolución Histórica de Ahorros (US-15) */}
        <Section title="Evolución de ahorros acumulados">
          {loading ? (
            <ActivityIndicator size="small" color={colors.brand} />
          ) : evolucionAhorros.length > 0 ? (
            <View className="gap-2">
              {evolucionAhorros.map((item) => (
                <View
                  key={item.periodoId}
                  className="flex-row items-center justify-between rounded-2xl bg-raised p-4"
                >
                  <Text className="font-medium text-[15px] text-ink">{formatPeriodo(item)}</Text>
                  <View className="items-end">
                    <MoneyText
                      cents={item.montoArs}
                      prefix="ARS: "
                      className="font-semibold text-[13px] text-ink"
                    />
                    <MoneyText
                      cents={item.montoUsd}
                      currency="USD"
                      prefix="USD: "
                      className="font-semibold text-[13px] text-usd-text"
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <EmptyText>No hay ahorros históricos registrados.</EmptyText>
          )}
        </Section>

        {/* Estado de Presupuestos (US-18) */}
        <Section title="Presupuestos">
          {resumen?.presupuestos_estado && resumen.presupuestos_estado.length > 0 ? (
            <View className="gap-2">
              {resumen.presupuestos_estado.map((item) => {
                const catKey = getCategoriaKeyById(item.categoria_id, categorias);
                const isCritical = item.porcentaje_usado >= 80;
                const porcentaje = Math.round(item.porcentaje_usado);

                return (
                  <View key={item.categoria_id} className="gap-2 rounded-2xl bg-raised p-4">
                    <View className="flex-row items-center justify-between">
                      <Text className="font-medium text-[15px] text-ink">
                        {getCategoriaDisplay(catKey, categorias).nombre}
                      </Text>
                      <Text
                        className={`font-semibold text-xs ${
                          isCritical ? 'text-expense-text' : 'text-ink-secondary'
                        }`}
                      >
                        {isCritical ? `Crítico · ${porcentaje}%` : `${porcentaje}% usado`}
                      </Text>
                    </View>
                    <View className="h-2 w-full overflow-hidden rounded-full bg-line">
                      <View
                        className={`h-full rounded-full ${isCritical ? 'bg-expense' : 'bg-income'}`}
                        style={{ width: `${Math.min(item.porcentaje_usado, 100)}%` }}
                      />
                    </View>
                    {/* Siblings, not nested: native ignores accessibilityLabel on nested Text */}
                    <View className="flex-row justify-end">
                      <MoneyText
                        cents={item.gastado}
                        suffix=" / "
                        className="font-medium text-[13px] text-ink-secondary"
                      />
                      <MoneyText
                        cents={item.limite}
                        className="font-semibold text-[13px] text-ink"
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <EmptyText>No hay presupuestos configurados en este período.</EmptyText>
          )}
        </Section>

        <Section title="Histórico de gastos">
          {historicoGastos.length > 0 ? (
            <View style={{ height: 180, width: '100%' }}>
              <CartesianChart
                data={historicoGastos}
                xKey="mes"
                yKeys={['monto']}
                domainPadding={{ left: 50, right: 50, top: 30 }}
              >
                {({ points, chartBounds }) => (
                  <Bar
                    points={points.monto}
                    chartBounds={chartBounds}
                    color={colors['brand-fill']}
                    roundedCorners={{ topLeft: 8, topRight: 8 }}
                  />
                )}
              </CartesianChart>
            </View>
          ) : loading ? (
            <ActivityIndicator size="small" color={colors.brand} />
          ) : (
            <EmptyText>No hay gastos históricos para mostrar.</EmptyText>
          )}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}
