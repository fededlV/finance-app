# FinanceApp - Frontend Core

Aplicación mobile de gestión de finanzas personales (MisFinanzas) construida con React Native y Expo, conectada a la API REST `finance-api`.

## 🎯 Objetivo del Proyecto

Proporcionar una **interfaz intuitiva y de alto rendimiento** para la gestión de finanzas personales:

1. **Carga ágil de movimientos**: Registrar, editar y eliminar ingresos, gastos y ahorros (ARS/USD) por período mensual.
2. **Visualización inteligente**: Resumen de saldos, distribución de gastos por categoría, comparativa intermensual y exportación a Excel (`.xlsx`).
3. **Experiencia mobile (UX)**: Diseño basado en principios de **One UI**, optimizado para uso con una sola mano y soporte de tema Claro/Oscuro/Sistema.

---

## 🚀 Características Técnicas

- **Framework**: React Native `0.81` con **Expo SDK 54**.
- **Lenguaje**: TypeScript (tipado estricto).
- **Navegación**: **Expo Router v6** (file-based routing).
- **Estilos**: **NativeWind v4** (Tailwind CSS) con soporte para Modo Oscuro dinámico.
- **Gráficos**: **Victory Native XL** con aceleración por hardware vía **Skia**.
- **Estado Global**: **Zustand 5** respaldado por la API REST (`src/services/api.ts`).
- **Calidad y Tests**: `oxlint`, `oxfmt`, Jest (`jest-expo`) y React Native Testing Library.

---

## 🧩 Arquitectura de Módulos

### 1. Sistema de Rutas (`app/`)

- **`_layout.tsx`**: Root Stack, tema y contexto de SafeArea.
- **`(tabs)/`**: Navegación por pestañas (`index.tsx` Inicio, `transacciones.tsx` Transacciones, `resumen.tsx` Resumen, `configuracion.tsx` Configuración).
- **`agregar-transaccion.tsx`** y **`editar-transaccion.tsx`**: Pantallas de alta y edición de movimientos (incluye categoría personalizada en `nota` para gastos en `"Otros"`).

### 2. Capa de Datos y Estado (`src/services/`, `src/store/`)

- **`src/services/api.ts`**: Cliente HTTP tipado contra `EXPO_PUBLIC_API_URL` (períodos, categorías dinámicas, gastos, ingresos, ahorros, presupuestos, resumen, comparativa y exportación `.xlsx`).
- **`src/store/useFinanceStore.ts`**: Store global Zustand que sincroniza los datos del período activo, categorías dinámicas y edición segura ante cambios de tipo de transacción.
- **`src/utils/currency.ts`**: Formateo y parseo de montos en centavos enteros (`MONEY_FACTOR = 100`, formato argentino `4.320,50` ↔ `432050`).

### 3. Componentes y Tipos (`src/components/`, `src/types/`)

- **`src/components/ui/`**: Componentes reutilizables (`SaldoCard`, `TransaccionItem`, `ComparacionMensualCard`, `CategoriaChip`, `PeriodoSelector`, etc.).
- **`src/types/`**: Contratos de dominio de la API (`finance.ts`) y modelos de UI (`index.ts`).

---

## 🛠️ Comandos de Desarrollo

```bash
make setup     # Instalar dependencias (npm ci)
npm start      # Levantar Expo dev server
make fmt       # Verificar formato (oxfmt --check; make fmt-fix para corregir)
make lint      # oxlint + tsc --noEmit
make test      # Suite Jest + RNTL
make scan      # Auditoría SCA contra .github/sca-baseline.json
make build     # Dry-run offline bundle Android (expo export)
```

---

**Estado Actual**: Integrado con `finance-api` (REST API con persistencia en Cloudflare D1) y cubierto por tests automatizados y CI.
