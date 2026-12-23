# Pajarito - Frontend Core

Aplicación mobile y web de gestión de finanzas personales (**Pajarito**, antes MisFinanzas) construida con React Native, Expo y `react-native-web`, conectada a la API REST autenticada `finance-api`.

## 🎯 Objetivo del Proyecto

Proporcionar una **interfaz intuitiva y de alto rendimiento** para la gestión de finanzas personales:

1. **Carga ágil de movimientos**: Registrar, editar y eliminar ingresos, gastos y ahorros (ARS/USD) por período mensual.
2. **Visualización inteligente**: Resumen de saldos, distribución de gastos por categoría, comparativa intermensual y exportación a Excel (`.xlsx`).
3. **Experiencia mobile (UX)**: Barra inferior en mobile y barra lateral en Web desde 1024 px, con tema Claro/Oscuro/Sistema.

---

## 🚀 Características Técnicas

- **Framework**: React Native `0.81` con **Expo SDK 54**.
- **Lenguaje**: TypeScript (tipado estricto).
- **Navegación**: **Expo Router v6** (file-based routing).
- **Estilos**: **NativeWind v4** (Tailwind CSS) con tokens semánticos Light/Dark y tipografía Plus Jakarta Sans.
- **Gráficos**: **Victory Native XL** con aceleración por hardware vía **Skia** en iOS/Android; en Web se usa SVG (`src/components/features/charts/AnalysisCharts.web.tsx`), porque Skia requiere CanvasKit.
- **Estado Global**: **Zustand 5** respaldado por la API REST (`src/services/api.ts`).
- **Calidad y Tests**: `oxlint`, `oxfmt`, Jest (`jest-expo`) y React Native Testing Library.

---

## 🧩 Arquitectura de Módulos

### 1. Sistema de Rutas (`app/`)

- **`_layout.tsx`**: Root Stack con `Stack.Protected` (Expo Router v6), hidratación de sesión, pantalla offline con reintento, tema y SafeArea.
- **`(auth)/`**: Flujo de autenticación responsive Mobile + Web (`login.tsx`, `register.tsx` con validación Zod y campo opcional de `claim_token`).
- **`(tabs)/`**: Navegación por pestañas protegida (`index.tsx` Inicio, `transacciones.tsx` Movimientos, `billeteras.tsx` y `nueva-billetera.tsx` Billeteras con datos de demostración, `resumen.tsx` Análisis + exportación `.xlsx` Mobile/Web, `configuracion.tsx` Perfil + Apariencia + Seguridad + Cerrar Sesión / Cerrar en todos los dispositivos).
- **`agregar-transaccion.tsx`** y **`editar-transaccion.tsx`**: Pantallas de alta y edición de movimientos (incluye categoría personalizada en `nota` para gastos en `"Otros"`).

### 2. Capa de Datos y Estado (`src/services/`, `src/store/`)

- **`src/services/tokenStorage.ts`** + **`refreshStore.ts`** / **`refreshStore.web.ts`**: `access_token` y `authEpoch` estrictamente en memoria; `refresh_token` en `expo-secure-store` (iOS/Android) y `window.sessionStorage` (Web).
- **`src/services/api.ts`**: Cliente HTTP autenticado contra `EXPO_PUBLIC_API_URL` con `authorizedFetch` compartido, refresh single-flight ante `401` y soporte para períodos, categorías, gastos, ingresos, ahorros, presupuestos, resumen, comparativa y exportación `.xlsx`.
- **`src/store/useAuthStore.ts`** y **`src/store/useFinanceStore.ts`**: Stores globales Zustand con `reset()` completo al cerrar sesión y guardas `authEpoch` contra respuestas stale.
- **`src/store/useSecurityStore.ts`**: Bloqueo biométrico opcional (solo iOS/Android, vía `expo-local-authentication`), con desbloqueo al abrir la app y al volver tras 30 s en segundo plano, y Modo Privacidad (iOS/Android/Web). El bloqueo se desactiva al cerrar sesión; el Modo Privacidad se conserva por dispositivo.
- **`src/services/screenCapture.ts`** / **`screenCapture.web.ts`**: Protección global contra capturas y grabaciones de pantalla en iOS/Android (`FLAG_SECURE` en Android + blur nativo del App Switcher en iOS vía `expo-screen-capture`), activa desde `RootLayout` incluyendo login/registro; no-op en Web.
- **`src/store/useThemeStore.ts`**: Preferencia de tema persistida por dispositivo.
- **`src/services/wallets/`** + **`src/store/useWalletsStore.ts`**: Billeteras detrás de `WalletsRepository`. Hoy usa un mock en memoria, sin red ni persistencia; `createWalletsRepository()` es el único punto a cambiar cuando `finance-api` las soporte ([ADR 0004](docs/adr/0004-design-tokens-and-wallets-adapter.md)).
- **`src/utils/platform.ts`** y **`src/utils/currency.ts`**: Helpers Mobile+Web (`confirmAction`, `notifyMessage`, `exportXlsxBase64`) y formateo de centavos enteros (`MONEY_FACTOR = 100`).

### 3. Componentes y Tipos (`src/components/`, `src/types/`)

- **`src/theme/palette.json`**: Fuente de los colores. Las pantallas usan clases semánticas (`bg-canvas`, `text-ink`, `text-brand-text`) o `useThemeColors()`, nunca colores fijos. `global.css` repite los valores y un test verifica que coincidan.
- **`src/components/layout/`**: `WebSidebar`, `MobileTabBar` y la lista de rutas (`navigation.ts`).
- **`src/components/ui/`**: Componentes reutilizables (`Button`, `TextField`, `SegmentedControl`, `StatusMessage`, `TransaccionItem`, etc.).
- **`src/components/ui/MoneyText.tsx`**: Único componente que muestra montos; los oculta en Modo Privacidad. No usar `formatMoney` directamente en pantallas.
- **`src/components/features/AppLockOverlay.tsx`**: Pantalla de bloqueo sobre el contenido. Las pantallas no deben usar `Modal` ni `presentation: 'modal'`, porque se muestran por encima del bloqueo. La única excepción es el diálogo de nueva billetera, que solo existe en Web de escritorio, donde no hay bloqueo.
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
make build     # Dry-run offline bundles Android + Web (expo export)
```

### Variables de entorno y EAS
- `expo-local-authentication` y `expo-screen-capture` son módulos nativos: requieren un nuevo build (no OTA) y un development build para probar Face ID y protección de capturas, que Expo Go no soporta completamente.
- Copiar `.env.example` a `.env.development` / `.env.production` localmente (`.env*` está ignorado por Git).
- Para builds en EAS cloud, aprovisionar `EXPO_PUBLIC_API_URL` mediante `eas env:create --name EXPO_PUBLIC_API_URL --value <url> --environment production`.
- Para desplegar Web, incluir el origen exacto en `ALLOWED_ORIGINS` de `finance-api`.

---

**Estado Actual**: Integrado con `finance-api` (REST API con persistencia en Cloudflare D1) y cubierto por tests automatizados y CI.
