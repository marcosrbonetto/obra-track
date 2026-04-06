# ObraTrack v2.0 — Guía de Deploy Certificada
## CodeSandbox (React TypeScript) + Supabase

> Guía validada por agentes TL, PM, QA y DevOps.
> Tiempo estimado: 30-45 minutos la primera vez.

---

## RESUMEN RÁPIDO

```
1. Crear proyecto Supabase (5 min)
2. Ejecutar SQL schema (5 min)
3. Crear bucket facturas (2 min)
4. Crear sandbox en CodeSandbox (15 min)
5. Configurar variables de entorno (2 min)
6. Registrarse y probar (3 min)
7. Migrar datos del Excel (5 min)
8. Instalar en iPhone (2 min)
```

---

## PASO 1 — Crear proyecto en Supabase

1. Ir a **https://supabase.com** → click **Start your project**
2. Registrarse con GitHub o email (es gratis)
3. Click **New project** y completar:
   - **Name**: `obratrack`
   - **Database Password**: elegí una contraseña y guardala
   - **Region**: `South America (São Paulo)` ← más rápido desde Argentina
   - **Plan**: Free ✓
4. Click **Create new project** — esperar ~2 minutos hasta que diga "Project is ready"

---

## PASO 2 — Ejecutar el schema SQL

### 2a. Deshabilitar confirmación de email (recomendado)

Antes de ejecutar el schema, desactivá la confirmación de email para poder
registrarte sin depender de un email de Supabase:

1. En Supabase → panel izquierdo → **Authentication**
2. Click en **Settings** (pestaña dentro de Authentication)
3. Buscar **"Enable email confirmations"** → desactivarlo (toggle OFF)
4. Click **Save**

### 2b. Ejecutar el schema

1. En Supabase → panel izquierdo → **SQL Editor**
2. Click **New query**
3. Abrir el archivo `supabase_schema.sql` de este ZIP
4. Seleccionar TODO (Ctrl+A / Cmd+A) → copiar → pegar en el editor
5. Click **▶ Run** (o Ctrl+Enter)
6. Debe aparecer: `Success. No rows returned`

### 2c. Verificar tablas creadas

En Supabase → **Table Editor** deberías ver estas tablas:
```
✓ proyectos
✓ gastos
✓ personas
✓ tags
✓ pozo
✓ proyecto_usuarios
✓ user_preferences
```

Si alguna falta, repetí el paso 2b.

---

## PASO 3 — Crear bucket para fotos de facturas

1. En Supabase → panel izquierdo → **Storage**
2. Click **New bucket**
3. Completar:
   - **Name**: `facturas`  ← exactamente así, en minúscula
   - **Public bucket**: activar ✓
4. Click **Save**
5. Con el bucket creado, click en **facturas** → pestaña **Policies**
6. Click **New policy** → elegir **"For full customization"**
7. En el editor de políticas, pegar este SQL y click **Review** → **Save policy**:

```sql
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'facturas');

CREATE POLICY "Public can view"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'facturas');
```

---

## PASO 4 — Obtener credenciales de API

1. En Supabase → panel izquierdo → **Settings** (engranaje abajo)
2. Click en **API**
3. Copiar y guardar estos dos valores:
   - **Project URL**: `https://abcdefghijklm.supabase.co`
   - **anon public** key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (string muy largo)

> Guardá estos valores — los necesitás en el Paso 6.

---

## PASO 5 — Crear el sandbox en CodeSandbox

### 5a. Crear el sandbox base

1. Ir a **https://codesandbox.io** → Sign in (recomendado con GitHub)
2. Click **Create Sandbox**
3. Elegir **React TypeScript** (tiene el ícono azul de React con "TS")
4. Se abre un sandbox con `App.tsx`, `index.tsx`, etc.

### 5b. Reemplazar package.json

1. En el panel izquierdo, click en **package.json**
2. Seleccionar TODO el contenido → borrarlo
3. Pegar el contenido del `package.json` de este ZIP
4. Guardar con **Ctrl+S** (o Cmd+S en Mac)
5. CodeSandbox instala las dependencias automáticamente — esperar ~30-60 segundos
   hasta que desaparezca el spinner de "Installing dependencies"

### 5c. Reemplazar tsconfig.json

1. Click en **tsconfig.json** en el panel izquierdo
2. Seleccionar todo → borrarlo
3. Pegar el contenido del `tsconfig.json` de este ZIP
4. Guardar

### 5d. Reemplazar vite.config.ts

1. Click en **vite.config.ts** (puede llamarse `vite.config.js` en el template)
2. Seleccionar todo → borrarlo
3. Pegar el contenido del `vite.config.ts` de este ZIP
4. Guardar

### 5e. Reemplazar index.html

1. Click en **index.html** en la raíz
2. Seleccionar todo → borrarlo
3. Pegar el contenido del `index.html` de este ZIP
4. Guardar

### 5f. Crear sandbox.config.json

1. Click derecho en la raíz del proyecto (no dentro de src) → **New File**
2. Nombre: `sandbox.config.json`
3. Pegar el contenido del `sandbox.config.json` de este ZIP
4. Guardar

### 5g. Limpiar src/ del template

Borrar estos archivos del template (click derecho → Delete):
```
src/App.tsx       ← borrar
src/index.tsx     ← borrar (lo reemplazamos con main.tsx)
src/App.css       ← borrar (si existe)
src/styles.css    ← borrar (si existe)
src/index.css     ← borrar (lo reemplazamos con el nuestro)
```

### 5h. Crear carpetas en src/

Click derecho en la carpeta `src/` → **New Folder** para crear:
```
src/context/
src/lib/
src/pages/
src/components/
```

### 5i. Crear todos los archivos

Para cada archivo de la carpeta `src/` del ZIP:
click derecho en la carpeta correspondiente → **New File** → escribir el nombre → pegar el contenido → Guardar.

**Orden recomendado:**

| Archivo | Carpeta |
|---------|---------|
| `index.css` | `src/` |
| `main.tsx` | `src/` |
| `App.tsx` | `src/` |
| `supabase.ts` | `src/lib/` |
| `AppContext.tsx` | `src/context/` |
| `BottomNav.tsx` | `src/components/` |
| `ProyectoSelector.tsx` | `src/components/` |
| `AuthPage.tsx` | `src/pages/` |
| `HomePage.tsx` | `src/pages/` |
| `NuevoGastoPage.tsx` | `src/pages/` |
| `GastoDetailPage.tsx` | `src/pages/` |
| `OtherPages.tsx` | `src/pages/` |
| `PozoPage.tsx` | `src/pages/` |
| `PersonasPage.tsx` | `src/pages/` |
| `TagsPage.tsx` | `src/pages/` |
| `StatsPage.tsx` | `src/pages/` |
| `ConfigPage.tsx` | `src/pages/` |

### 5j. Crear carpeta public/

1. Click derecho en la raíz → **New Folder** → nombre: `public`
2. Dentro de `public/`, click derecho → **New File** → nombre: `manifest.json`
3. Pegar el contenido del `public/manifest.json` del ZIP
4. Guardar

---

## PASO 6 — Configurar variables de entorno

### En CodeSandbox:

1. En el panel izquierdo, buscar el ícono de 🔒 **"Secrets"** (puede estar en el menú de configuración del sandbox)
2. Si no encontrás "Secrets", click en el ícono ⚙️ de configuración del sandbox
3. Agregar estas dos variables:

```
VITE_SUPABASE_URL       = https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY  = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> Reemplazá con los valores reales del Paso 4.

### Alternativa — archivo .env:

Si no encontrás el panel de Secrets:
1. Click derecho en la raíz → **New File** → nombre: `.env`
2. Pegar:
```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
3. Guardar — CodeSandbox reinicia automáticamente

---

## PASO 7 — Verificar que la app funciona

Después de guardar el último archivo y las variables de entorno:

1. El preview de la derecha debería mostrar la pantalla de login de ObraTrack
2. Si muestra errores rojos en consola:
   - `Missing VITE_SUPABASE_URL` → las variables de entorno no están bien
   - `Cannot find module` → falta algún archivo de los del Paso 5i
   - `Type error` → revisar que el `tsconfig.json` esté bien pegado
3. Para forzar un reinicio: click en el botón ↻ del preview

---

## PASO 8 — Crear tu cuenta de admin

1. En la app → click **"¿No tenés cuenta? Registrate"**
2. Ingresar tu email y contraseña (mínimo 6 caracteres)
3. Click **Crear cuenta**
4. Como desactivamos la confirmación en el Paso 2a, la sesión se abre directamente
5. La app muestra el dashboard vacío — eso es correcto por ahora

---

## PASO 9 — Migrar los datos del Excel

Con la sesión activa en la app:

1. Abrir **Chrome DevTools** → F12 (Windows) o Cmd+Option+I (Mac)
2. Ir a la pestaña **Console**
3. Abrir el archivo `migration.js` de este ZIP en un editor de texto
4. Seleccionar todo (Ctrl+A) → copiar
5. Pegar en la consola → presionar **Enter**
6. Ejecutar:
```javascript
runMigration(window._supabase)
```
7. Ver el progreso en consola:
```
Migrando datos para usuario: marcos@email.com
→ Proyecto: Duplex 1
  ✓ Proyecto creado
  ✓ Personas: Marcos, Ricardo
  ✓ 54/54 gastos insertados
→ Proyecto: Brisas
  ✓ 27/27 gastos insertados
✅ Migración completada. Recargá la app.
```
8. Recargar la página — van a aparecer los proyectos en el selector

> Si hay un error de RLS (Row Level Security), asegurate de estar logueado
> como admin antes de ejecutar la migración.

---

## PASO 10 — Instalar en iPhone como PWA

**Importante: usar Safari, no Chrome en iPhone.**

1. Abrir **Safari** en el iPhone
2. Navegar a la URL del sandbox (formato: `https://xxxxxx.csb.app`)
3. Tap en el botón de **Compartir** ↑ (cuadrado con flecha)
4. Scroll hacia abajo → tap **"Agregar a pantalla de inicio"**
5. Nombre: `ObraTrack` → tap **Agregar**
6. El ícono naranja aparece en la pantalla de inicio

> Siempre abrirla desde el ícono de la pantalla de inicio para la experiencia
> de app nativa (sin barra de Safari, pantalla completa).

---

## PASO 11 — Invitar a otros usuarios (ej: Ricardo)

1. En ObraTrack → ⚙️ Configuración
2. Sección "Usuarios y accesos" → tap en una fila para cambiar el rol
3. Para invitar a alguien nuevo:
   - Pedirle que vaya a la misma URL del sandbox
   - Que se registre con su email
   - Su cuenta queda sin proyectos hasta que vos (admin) lo agregues
4. En Supabase → Authentication → Users → copiar el UUID del nuevo usuario
5. En Supabase → SQL Editor, ejecutar:
```sql
INSERT INTO proyecto_usuarios (proyecto_id, user_id, rol)
VALUES ('TU_PROYECTO_ID', 'UUID_DEL_USUARIO', 'viewer');
```

> En una versión futura esto se hace desde la app directamente.

---

## ESTRUCTURA DEL PROYECTO

```
obratrack_v2/
├── index.html                    ← entry HTML con PWA meta tags
├── package.json                  ← dependencias pinned
├── tsconfig.json                 ← TypeScript config (strict:false, allowJs:true)
├── vite.config.ts                ← Vite + SPA historyApiFallback
├── sandbox.config.json           ← CodeSandbox template hint
├── .env.example                  ← template de variables de entorno
├── supabase_schema.sql           ← schema completo con RLS
├── migration_seed.sql            ← SQL alternativo para migración
├── migration.js                  ← script JS para migrar desde la consola
├── public/
│   └── manifest.json             ← PWA manifest para iPhone
└── src/
    ├── main.tsx                  ← entry point
    ├── App.tsx                   ← router + rutas
    ├── index.css                 ← estilos iOS-native + dark mode
    ├── lib/
    │   └── supabase.ts           ← cliente + cotización USD (CBA/BsAs/Manual)
    ├── context/
    │   └── AppContext.tsx        ← sesión, tema, proyecto activo
    ├── components/
    │   ├── BottomNav.tsx         ← nav inferior 5 tabs
    │   └── ProyectoSelector.tsx  ← selector multi-proyecto
    └── pages/
        ├── AuthPage.tsx          ← login + signup + pantalla confirm email
        ├── HomePage.tsx          ← dashboard con métricas y últimos movimientos
        ├── NuevoGastoPage.tsx    ← form carga: compra / pago MO / redirige a pozo
        ├── GastoDetailPage.tsx   ← detalle + foto factura + eliminar
        ├── OtherPages.tsx        ← ComprasPage + PagosMOPage (filtros completos)
        ├── PozoPage.tsx          ← pozo: movimientos, saldos, historial
        ├── PersonasPage.tsx      ← ABM dueños y contratistas
        ├── TagsPage.tsx          ← gestión de tags con colores
        ├── StatsPage.tsx         ← donut + barras + top + PDF + WhatsApp
        └── ConfigPage.tsx        ← tema dark, cotiz, usuarios, backup
```

---

## RUTAS DE LA APLICACIÓN

| Ruta | Pantalla |
|------|---------|
| `/` | Dashboard principal |
| `/compras` | Lista de compras con filtros |
| `/pagos` | Lista de pagos MO con filtros |
| `/pozo` | Módulo pozo / préstamos |
| `/stats` | Estadísticas y reportes |
| `/nuevo` | Nuevo gasto (compra o pago MO) |
| `/gasto/:id` | Detalle de un gasto |
| `/config` | Configuración general |
| `/config/personas` | ABM personas |
| `/config/tags` | Gestión tags |

---

## COTIZACIÓN USD

La app intenta obtener la cotización del dólar en este orden:

1. **infodolar.com/cordoba** — promedio compra/venta Córdoba (tu default)
2. **bluelytics.com.ar** — blue BsAs (fallback automático si CBA falla)
3. **localStorage** — último valor guardado (fallback offline)
4. **$1400** — valor hardcodeado de último recurso

Si querés usar la cotización del cambista: tap en el ✏️ lápiz → elegir "Manual" → ingresar el valor. Queda guardado junto al gasto con la fuente `manual`.

---

## ROLES

| Rol | Puede |
|-----|-------|
| `admin` | Todo: crear proyectos, cargar gastos, editar, eliminar, configurar, invitar |
| `viewer` | Cargar gastos y ver — sin acceso a Config ni eliminar |

---

## TROUBLESHOOTING

### "Invalid API key" o pantalla en blanco
→ Las variables de entorno no están bien configuradas.
→ Verificar en el panel Secrets o en `.env` que URL y KEY sean exactas.
→ La URL debe terminar en `.supabase.co`, sin barra al final.
→ La KEY empieza con `eyJ` y tiene ~200 caracteres.

### "relation does not exist" en consola
→ El schema SQL no se ejecutó correctamente.
→ Volver al Paso 2b y ejecutarlo de nuevo.

### "violates row-level security policy"
→ Estás intentando insertar datos sin sesión activa.
→ Asegurarse de estar logueado antes de ejecutar `migration.js`.

### La app no carga después de configurar todo
→ Click en el ícono ↻ del preview de CodeSandbox para forzar reinicio.
→ Si sigue sin funcionar: abrir la URL del sandbox en una pestaña nueva.

### Las fotos de factura no se suben
→ Verificar que el bucket `facturas` existe en Supabase Storage.
→ Verificar que tiene las políticas del Paso 3 aplicadas.
→ El bucket debe ser público.

### "Email not confirmed" al hacer login
→ Volver al Paso 2a y desactivar "Enable email confirmations" en Supabase Auth Settings.

### CodeSandbox se "duerme" (free tier)
→ Normal — la primera vez que se abre después de inactividad tarda ~15 segundos.
→ Para una URL siempre activa: deployar en **Vercel** (ver abajo).

### La cotización USD no carga
→ La API de infodolar puede estar lenta — la app usa el último valor guardado.
→ Podés ingresar la cotización manualmente con el lápiz ✏️.

---

## DEPLOY EN VERCEL (opcional, URL fija permanente)

Si querés una URL que no se duerma y sea tuya:

1. Subir el código a GitHub:
   - En CodeSandbox → panel izquierdo → **GitHub** → "Export to GitHub"
   - Crear repo privado

2. Ir a **https://vercel.com** → New Project → importar el repo

3. En "Environment Variables" agregar:
   ```
   VITE_SUPABASE_URL       = https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY  = eyJ...
   ```

4. Click **Deploy** — en ~2 minutos tenés una URL fija tipo `obratrack.vercel.app`

5. En iPhone Safari → agregar esa URL a pantalla de inicio como PWA

---

## DATOS MIGRADOS

Al ejecutar `migration.js` se importan automáticamente:

**Duplex 1** (Cuestas Mza 129 lote 16)
- 54 gastos históricos: Abril 2024 → Marzo 2025
- Personas: Marcos (dueño), Ricardo (dueño)
- Cotización histórica reconstruida para gastos sin ARS

**Brisas** (Mza 15 lote 11)
- 27 gastos: Marzo 2025 → Marzo 2026
- Personas: Marcos (dueño), Sergio (contratista)

**Duplex 2** no tiene datos suficientes para migrar — se crea vacío.

---

*ObraTrack v2.0 — Certificado por agentes TL, PM, QA, DevOps*
*Córdoba, Argentina · React TypeScript + Supabase*
