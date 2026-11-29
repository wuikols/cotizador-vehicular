# Cotizador vehicular — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web app que calcula impuesto verde, permiso de circulación y gastos de un vehículo nuevo, con portal de administración.

**Architecture:** Next.js (App Router) en Vercel; Supabase (Postgres + Auth) como base. El cálculo son funciones puras en `src/lib/calc`, ejecutadas en el navegador. La base se lee públicamente (catálogo y parámetros) y solo el administrador escribe (RLS + servidor).

**Tech Stack:** Node 24, Next.js 16.4.6, TypeScript, @supabase/supabase-js 2.119.2, @supabase/ssr 0.12.7, vitest 5.1.2, read-excel-file 9.3.20, Playwright, Supabase CLI vía `npx supabase` (requiere Docker, ya instalado). No usar el paquete `xlsx`.

**Spec:** `docs/superpowers/specs/2026-11-28-calculadora-web-vercel-design.md`
**Referencia visual y de comportamiento:** `mockups/calculadora-v5.html`

## Global Constraints

- Textos de la interfaz en español de Chile, con acentos; montos con `Intl` `es-CL`, sin decimales.
- Zona horaria de negocio: `America/Santiago`.
- Claves de servicio solo en variables de entorno del servidor; nunca en Git.
- Una sola automotora; sin historial de cotizaciones; sin rentabilidad; sin tocar `Pompeyo CRM`.
- Impuesto verde sobre el precio ofrecido; permiso de circulación sobre `neto = round(precio / 1.19)`.
- Valores iniciales: inscripción 89560; SOAP auto 8790, camioneta 13890, furgón 15180; TAG 15000; gastos administrativos 50000.
- UTM 2026 (ene→dic): 69751, 69611, 69889, 69889, 70588, 71506, 71649, 71649, 71721, 72151, 72440, 72802.
- Un dato faltante nunca produce $0: se muestra "Sin datos" o "Sin UTM" y se bloquea la impresión.
- Diseño: dos tarjetas de igual altura en PC, una columna en angosto; paleta grafito neutra; modo día/noche.

## Review Focus

1. **Catálogo de 9.421 filas contra el límite de 1.000 filas por consulta de Supabase:** deben llegar todas (test en Task 5).
2. **Enero y diciembre:** pago en enero usa la UTM de noviembre del año anterior; el mes "siguiente" sin UTM publicada avisa y no calcula (Tasks 2 y 3).
3. **Archivo equivocado o truncado en la carga:** columnas faltantes o menos del 80 % de las filas actuales no reemplaza el catálogo sin confirmación explícita (Tasks 4 y 8).
4. **API externa caída o con respuesta rara (Boostr 429, JSON distinto):** se conserva el último valor y la calculadora sigue funcionando (Task 9).
5. **Endpoint público de actividad abusado:** entradas inválidas se rechazan y los textos se truncan; nadie sin sesión de administrador lee la tabla (Tasks 5 y 10).

## Estructura de archivos

```
src/lib/calc/{types,taxes,months,format,quote}.ts   cálculo puro
src/lib/catalog/{search,parse,diff}.ts              búsqueda e importación
src/lib/supabase/{browser,server,admin}.ts          clientes
src/lib/data/{catalog,settings}.ts                  lecturas
src/lib/external/{indicators,location}.ts           Boostr y mindicador
src/components/*.tsx                                UI (un componente por archivo)
src/app/page.tsx                                    calculadora
src/app/admin/{login,en-vivo,cargar,enchufables,parametros}/page.tsx
src/app/api/{catalog,activity,location,cron/daily}/route.ts
supabase/migrations/0001_schema.sql, supabase/seed.sql
tests/{unit,db,e2e}/
```

---

### Task 1: Repositorio y esqueleto

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.gitignore`, `.env.example`, `src/app/layout.tsx`, `src/app/page.tsx`
- Test: `tests/unit/smoke.test.ts`

**Interfaces:**
- Produces: scripts `dev`, `build`, `lint`, `test` (`vitest run tests/unit`), `test:db` (`vitest run tests/db`), `test:e2e` (`playwright test`); alias `@/` → `src/`.

- [ ] **Step 1:** `git init -b main`. `.gitignore` incluye `node_modules .next .env* !.env.example .claude .remember .playwright-mcp mockups/*.png test-results playwright-report`.
- [ ] **Step 2:** Crear el proyecto con las versiones fijadas arriba. `.env.example` con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
- [ ] **Step 3:** Test `tests/unit/smoke.test.ts`: `expect(1 + 1).toBe(2)`. Run `npm test` → 1 passed. Run `npm run build` → sin errores.
- [ ] **Step 4:** Rama `feat/cotizador` y commit `chore: esqueleto del proyecto` (incluye `docs/`, `mockups/`, `VehiculosHomologados.csv`).

### Task 2: Formato y meses

**Files:** Create `src/lib/calc/{types,format,months}.ts`; Test `tests/unit/{format,months}.test.ts`

**Interfaces:**
- Produces:
  - `type YearMonth = string` (`'YYYY-MM'`); `type UtmTable = Record<YearMonth, number>`
  - `interface Vehicle { cit: string; marca: string; tipo: string; modelo: string; tipoLey: string; cargaKg: number|null; asientos: number|null; nox: number|null; rendimiento: number|null; vigencia: string|null }`
  - `formatCLP(n: number): string`; `parseCLP(s: string): number`; `formatMoneyInput(s: string): string`
  - `currentMonth(now: Date): YearMonth`; `addMonths(m: YearMonth, delta: number): YearMonth`; `monthOptions(now: Date): [YearMonth, YearMonth, YearMonth]`; `monthLabel(m: YearMonth): string`

- [ ] **Step 1: Tests**

```ts
expect(formatCLP(18990000)).toBe('$18.990.000');
expect(parseCLP('$ 18.990.000')).toBe(18990000);
expect(formatMoneyInput('18990000')).toBe('18.990.000');
expect(formatMoneyInput('')).toBe('');
// 2027-01-01T01:00Z todavía es 31-dic en Santiago
expect(currentMonth(new Date('2027-01-01T01:00:00Z'))).toBe('2026-12');
expect(addMonths('2027-01', -2)).toBe('2026-11');
expect(monthOptions(new Date('2026-12-15T12:00:00Z'))).toEqual(['2026-11', '2026-12', '2027-01']);
expect(monthLabel('2026-11')).toBe('Noviembre 2026');
```

- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementar (usar `Intl.DateTimeFormat` con `timeZone: 'America/Santiago'`). **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: formato y meses`.

### Task 3: Motor de cálculo

**Files:** Create `src/lib/calc/{taxes,quote}.ts`; Test `tests/unit/{taxes,quote}.test.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces:
  - `greenTax(v: Vehicle, o: { precio: number; mes: YearMonth; utm: UtmTable; activoFijo?: boolean; exentoEspecial?: boolean }): { status: 'ok'; utmAmount: number; clp: number } | { status: 'exempt'; reason: string } | { status: 'no-data' } | { status: 'no-utm'; mes: YearMonth }`
  - `netPrice(precio: number): number`
  - `circulationPermit(o: { neto: number; mes: YearMonth; utm: UtmTable; reducido: boolean }): { status: 'ok'; clp: number; meses: number; utmMes: YearMonth; factor: number } | { status: 'no-utm'; mes: YearMonth }`
  - `soapFor(tipoLey: string, p: Params): number`; `interface Params { inscripcion: number; soapAuto: number; soapCamioneta: number; soapFurgon: number; tag: number; gastosAdm: number }`
  - `buildQuote(i: { vehicle: Vehicle|null; precio: number; mes: YearMonth; utm: UtmTable; enchufable: boolean; activoFijo: boolean; exentoEspecial: boolean; gastos: { inscripcion: number; soap: number|null; tag: number; gastosAdm: number } }): { iv, permiso, gastosTotal: number, total: number, faltan: string[] }`

Reglas (de la spec):
- `utmAmount = round2(((rend > 0 ? 35/rend : 0) + 120*nox) * precio * 0.00000006)`; `clp = round(utmAmount * utm[mes])`.
- Exento: `tipoLey` `Electrico` o `Furgon cerrado`; `cargaKg >= 2000`; `asientos > 9`; `Camioneta` con `activoFijo`; `exentoEspecial` (taxi, PDI o vehículo especial).
- `no-data`: no exento y (`tipoLey` fuera de `Automovil|Camioneta|Electrico|Furgon cerrado|Transporte de pasajeros`, o sin rendimiento y sin NOx).
- Permiso: `u = neto / utm[mes-2]`; tramos `[60,.01] [120,.02] [250,.03] [400,.04] [∞,.045]`; `max(anual*(13-mesNum)/12, 0.5) * utm[mes-2] * factor`, redondeado.
- `factor` si `reducido`: `<= 2027-01` 0.25; `<= 2029-01` 0.5; `<= 2031-01` 0.75; después 1. `reducido = tipoLey === 'Electrico' || enchufable`.

- [ ] **Step 1: Tests** (casos de control; `baleno = {tipoLey:'Automovil', nox:0.005, rendimiento:15.2}`, `U` = UTM 2026)

```ts
expect(greenTax(baleno, {precio:18990000, mes:'2026-11', utm:U})).toEqual({status:'ok', utmAmount:3.31, clp:239776});
expect(greenTax(baleno, {precio:19990000, mes:'2026-11', utm:U})).toMatchObject({clp:252091});
expect(netPrice(19990000)).toBe(16798319);
expect(circulationPermit({neto:19990000, mes:'2026-11', utm:U, reducido:false})).toMatchObject({clp:81867, meses:2, utmMes:'2026-09'});
expect(circulationPermit({neto:16798319, mes:'2026-11', utm:U, reducido:false})).toMatchObject({clp:62475});
// híbridos sin rendimiento, verificados en el SII
expect(greenTax(reev, {precio:20000000, mes:'2026-11', utm:U})).toMatchObject({utmAmount:1.05, clp:76062});   // nox .00728, rend 0
expect(greenTax(jacPhev, {precio:20000000, mes:'2026-11', utm:U})).toMatchObject({utmAmount:2.2, clp:159368}); // Camioneta, carga 915, nox .01527
expect(greenTax({...baleno, tipoLey:'Electrico'}, o).status).toBe('exempt');
expect(greenTax({...baleno, tipoLey:'Transporte de pasajeros', asientos:11}, o).status).toBe('exempt');
expect(greenTax({...baleno, tipoLey:'Transporte de pasajeros', asientos:9}, o).status).toBe('ok');
expect(greenTax({...baleno, tipoLey:'3', nox:0, rendimiento:0}, o).status).toBe('no-data');
expect(circulationPermit({neto:20000000, mes:'2027-01', utm:{'2026-11':72440}, reducido:true})).toMatchObject({factor:0.25, meses:12});
expect(circulationPermit({neto:20000000, mes:'2027-02', utm:U, reducido:true})).toMatchObject({factor:0.5});
expect(greenTax(baleno, {precio:1, mes:'2027-03', utm:U})).toEqual({status:'no-utm', mes:'2027-03'});
expect(greenTax(baleno, {precio:18990000, mes:'2026-11', utm:U, exentoEspecial:true}).status).toBe('exempt');
expect(buildQuote(completo)).toMatchObject({total: 18990000 + 239776 + buildQuote(completo).permiso.clp + 163350});
expect(buildQuote({...completo, vehicle:null, precio:0}).faltan).toEqual(['elegir el vehículo','el precio ofrecido']);
```

`faltan` admite además: `'datos del vehículo para el impuesto verde (avisa al administrador)'`, `'la UTM del mes'`, `'el SOAP'`. Sin vehículo, `total` es 0.

- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: motor de impuestos y cotización`.

### Task 4: Lectura del archivo del SII y búsqueda

**Files:** Create `src/lib/catalog/{parse,diff,search}.ts`; Test `tests/unit/{parse,diff,search}.test.ts`

**Interfaces:**
- Produces:
  - `readCsv(text: string): string[][]` (separador `;`, comillas)
  - `parseSiiRows(rows: string[][]): { vehicles: Vehicle[]; errors: { fila: number; cit: string; motivo: string }[] }` — lanza `Error('Faltan columnas: …')`
  - `diffCatalog(current: Vehicle[], next: Vehicle[]): { nuevos: number; modificados: number; eliminados: number; sospechoso: boolean }` (`sospechoso` si `next.length < 0.8 * current.length`)
  - `searchVehicles(list: Vehicle[], query: string, limit = 50): { total: number; items: Vehicle[] }`

Columnas: `Cit, Marca, Tipo, Modelo, Tipo Ley, Carga (Kg), Numero de Asientos, Nox (gr/Km), Rendimiento Urbano (Km/l), Vigencia`. `-1` → `null`. Vigencia `dd/mm/aaaa` → ISO. Marcas que difieren solo en mayúsculas toman la grafía más frecuente. Filas con error se incluyen en `vehicles` y también en `errors`. CIT repetido: queda la vigencia más reciente. `fila` = número de línea del archivo (cabecera = 1).

- [ ] **Step 1: Tests**

```ts
const r = parseSiiRows(readCsv(readFileSync('VehiculosHomologados.csv','latin1')));
expect(r.vehicles).toHaveLength(9421);
expect(r.errors).toEqual([expect.objectContaining({fila:8054, cit:'RD9600EL0824S00-5'})]);
expect(new Set(r.vehicles.map(v => v.marca.toLowerCase())).size).toBe(new Set(r.vehicles.map(v => v.marca)).size);
expect(r.vehicles.find(v => v.cit === 'AB8339ID0621S00-0')?.nox).toBe(0.019);
expect(parseSiiRows([HEADER, rowWithNox('5.0E-4')]).vehicles[0].nox).toBe(0.0005);
expect(() => parseSiiRows([['Cit','Marca']])).toThrow(/Faltan columnas/);
expect(diffCatalog(a1000, a700).sospechoso).toBe(true);
expect(searchVehicles(r.vehicles, 'suzuki bale').total).toBe(9);
expect(searchVehicles(r.vehicles, 'CITROËN').total).toBeGreaterThan(0); // sin distinguir acentos
expect(searchVehicles(r.vehicles, '').total).toBe(0);
```

- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: importación y búsqueda de vehículos`.

### Task 5: Base de datos, permisos y lecturas

**Files:** Create `supabase/migrations/0001_schema.sql`, `supabase/seed.sql`, `src/lib/supabase/{browser,server,admin}.ts`, `src/lib/data/{catalog,settings}.ts`, `src/app/api/catalog/route.ts`; Test `tests/db/{rls,catalog}.test.ts`

**Interfaces:**
- Consumes: `Vehicle`, `Params`, `UtmTable`.
- Produces:
  - Tablas: `vehiculos`, `enchufables(cit pk)`, `parametros` (una fila, columnas de `Params` + `actualizado_en`), `utm(mes pk, valor, fuente, actualizado_en)`, `indicadores(codigo pk, valor, fecha)`, `cargas`, `avisos`, `actividad(dia, sesion, cit, precio, ciudad, visto_en, pk(dia,sesion,cit))`, `admins(user_id pk)`
  - SQL `is_admin() returns boolean`; `replace_catalog(rows jsonb, archivo text, rechazadas int)` — transaccional, exige `is_admin()`, no toca `enchufables`
  - RLS: lectura pública en `vehiculos, enchufables, parametros, utm, indicadores`; escritura solo admin; `actividad, cargas, avisos, admins` sin acceso anónimo
  - `getCatalog(): Promise<Vehicle[]>` (pagina de a 1000); `getSettings(): Promise<{ params: Params; utm: UtmTable; enchufables: string[]; indicadores: Record<string,{valor:number; fecha:string}> }>`
  - `GET /api/catalog` → `Vehicle[]`, cacheado con tag `catalog`

Seed: parámetros y UTM de Global Constraints. `enchufables` se siembra en la primera carga con los modelos que contienen `PHEV` (dentro de `replace_catalog`, solo si la tabla está vacía).

- [ ] **Step 1: Tests** contra `npx supabase start`

```ts
expect((await anon.from('vehiculos').select().limit(1)).error).toBeNull();
expect((await anon.from('parametros').update({tag:1}).eq('id',1).select()).data ?? []).toHaveLength(0);
expect((await anon.from('actividad').select()).data ?? []).toHaveLength(0);
expect((await anon.rpc('replace_catalog', {rows:[], archivo:'x', rechazadas:0})).error).not.toBeNull();
expect((await nonAdminUser.rpc('replace_catalog', {rows:[], archivo:'x', rechazadas:0})).error).not.toBeNull();
// con admin: cargar 1.500 filas y leerlas todas
expect((await getCatalog()).length).toBe(1500);
// una fila inválida aborta toda la carga
expect((await admin.rpc('replace_catalog', {rows:[ok, {cit:null}], archivo:'x', rechazadas:0})).error).not.toBeNull();
expect((await getCatalog()).length).toBe(1500);
```

- [ ] **Step 2:** `npm run test:db` → FAIL. **Step 3:** Escribir migración, seed, clientes y lecturas. **Step 4:** `npx supabase db reset && npm run test:db` → PASS.
- [ ] **Step 5:** Commit `feat: esquema, permisos y lecturas`.

### Task 6: Calculadora (portada)

**Files:** Create `src/app/globals.css`, `src/components/{Sidebar,Header,ThemeToggle,VehicleSearch,MonthSelect,MoneyInput,VehicleData,Summary,PrintDoc,Calculator}.tsx`; Modify `src/app/{layout,page}.tsx`; Test `tests/e2e/calculator.spec.ts`

**Interfaces:**
- Consumes: `buildQuote`, `searchVehicles`, `monthOptions`, `formatMoneyInput`, `getSettings`, `GET /api/catalog`.
- Produces: `<Calculator settings={…} />`; `<MoneyInput value onChange locked? label />`; estado de cotización expuesto como `onQuoteChange(vehicleCit: string|null, precio: number)` (lo usa Task 10).

Comportamiento (copiar el mock v5, escribiendo CSS limpio con variables; no copiar las capas de estilos superpuestos):
- Buscador con lista propia (teclado ↑ ↓ Enter Esc); el elegido queda en el campo; al salir sin elegir recupera su nombre.
- Mes y precio juntos; debajo "Sin IVA $x | IVA $y"; datos del vehículo en lista; casilla activo fijo solo en `Camioneta`; casilla "Taxi o vehículo especial (exento de impuesto verde)" siempre.
- Inscripción de solo lectura; SOAP según tipo, TAG y gastos editables. Si el administrador marcó el CIT como enchufable, el permiso dice "paga 25 %" (sin casilla).
- Limpiar: borra vehículo, búsqueda, precio, casillas y SOAP; mes actual; gastos por defecto.
- Abre vacía, sin vehículo ni precio de ejemplo.
- Impresión: documento propio (fecha, vehículo, CIT, mes, detalle, total, nota del mock); botón deshabilitado con "Para imprimir falta: …".
- Tema: `data-theme`, parte según el sistema, se guarda en `localStorage` (con try/catch), sin parpadeo al cargar.

- [ ] **Step 1: Test e2e**

```ts
await page.goto('/');
await expect(page.getByRole('button', {name:'Imprimir o guardar PDF'})).toBeDisabled();
await page.getByRole('combobox').fill('suzuki baleno 1.5 isg 5mt'); await page.keyboard.press('Enter');
await page.getByLabel('Precio ofrecido').fill('18990000');
await expect(page.getByLabel('Precio ofrecido')).toHaveValue('18.990.000');
await expect(page.getByTestId('iv')).toHaveText('$239.776');
await page.getByLabel('Precio ofrecido').fill('19990000');
await expect(page.getByTestId('permiso')).toHaveText('$62.475');
await page.getByRole('button', {name:'Limpiar'}).click();
await expect(page.getByTestId('total')).toHaveText('$0');
// 390 px sin desplazamiento horizontal
```

La prueba fija la fecha en `2026-11-28` con `page.clock`.

- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** `npm run test:e2e` → PASS; comparar a la vista con el mock en 1915, 1366 y 390 px, día y noche.
- [ ] **Step 5:** Commit `feat: calculadora`.

### Task 7: Ingreso de administrador y Parámetros

**Files:** Create `src/app/admin/{layout.tsx,login/page.tsx,parametros/page.tsx,parametros/actions.ts}`, `src/proxy.ts`; Test `tests/e2e/admin.spec.ts`

**Interfaces:**
- Produces: `requireAdmin(): Promise<{ userId: string }>` en `src/lib/supabase/server.ts` (lanza/redirige); usado por todas las páginas y acciones de `/admin`. `saveParams(p: Params): Promise<{ error?: string }>`.

- Sin registro público (desactivar signups en `supabase/config.toml` y en el proyecto real).
- Parámetros: inscripción, SOAP ×3, TAG, gastos administrativos, con fecha del último cambio; UTM en tabla de solo lectura, con campo de corrección visible únicamente si hay un aviso abierto para ese mes. Valores: enteros ≥ 0.

- [ ] **Step 1: Test:** sin sesión, `/admin/parametros` redirige a `/admin/login`; usuario no admin es rechazado; admin cambia TAG a 20000 y la portada muestra `20.000`; `saveParams` sin sesión devuelve error y no cambia la base; TAG `-1` es rechazado.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `feat: administración y parámetros`.

### Task 8: Carga de vehículos y enchufables

**Files:** Create `src/app/admin/cargar/{page.tsx,actions.ts}`, `src/app/admin/enchufables/{page.tsx,actions.ts}`; Test `tests/e2e/import.spec.ts`

**Interfaces:**
- Consumes: `readCsv`, `parseSiiRows`, `diffCatalog`, `replace_catalog`, `requireAdmin`.
- Produces: `previewImport(form: FormData): Promise<{ resumen, errors } | { error: string }>`; `applyImport(form: FormData, confirmarSospechoso: boolean)`; `setPlugin(cit: string, value: boolean)`.

- `.csv` (UTF-8 o latin-1) y `.xlsx` (`read-excel-file`, leyendo celdas como texto); máximo 4 MB.
- Vista previa antes de aplicar: nuevos, modificados, eliminados y filas con error con número de fila. Si `sospechoso`, exige marcar una confirmación. Al aplicar, invalidar el tag `catalog`.
- Enchufables: lista de candidatos (`/PHEV|REEV|\bi?DM\b|E-?Hybrid|plug/i`), buscador sobre todo el catálogo, máximo 50 visibles.

- [ ] **Step 1: Test:** subir `VehiculosHomologados.csv` muestra 9.421 y 1 error (fila 8054); un archivo con otras columnas muestra "Faltan columnas" y no cambia la base; un archivo con 100 filas pide confirmación; marcar `CN10637E60826S00-7` sobrevive a una nueva carga y la portada muestra "paga 25 %".
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `feat: carga del SII y enchufables`.

### Task 9: UTM e indicadores automáticos, ubicación

**Files:** Create `src/lib/external/{indicators,location}.ts`, `src/app/api/cron/daily/route.ts`, `src/app/api/location/route.ts`, `vercel.json`; Test `tests/unit/external.test.ts`

**Interfaces:**
- Produces: `fetchIndicators(fetchFn = fetch): Promise<{ utm?: {mes: YearMonth; valor: number}; uf?; dolar?; ipc? }>` (Boostr `https://api.boostr.cl/economy/indicators.json`; respaldo de UTM `https://mindicador.cl/api/utm`); `isAnomalous(prev: number|undefined, next: number): boolean` (variación > 5 % o valor no positivo — criterio del plan); `fetchLocation(ip: string, fetchFn = fetch): Promise<{ ciudad: string; region: string } | null>`.

- Cron diario (`Authorization: Bearer ${CRON_SECRET}`): guarda UTM e indicadores; si falla o es anómalo, crea un `aviso` y conserva el valor; borra `actividad` de días anteriores.
- `GET /api/location`: IP desde `x-forwarded-for`, no se guarda; cualquier fallo (incluido 429) → `{ ubicacion: null }`; el header omite la línea.

- [ ] **Step 1: Tests**

```ts
expect((await fetchIndicators(okBoostr)).utm).toEqual({mes:'2026-11', valor:72440});
expect((await fetchIndicators(boostr429ThenMindicador)).utm?.valor).toBe(72440);
expect((await fetchIndicators(allBroken)).utm).toBeUndefined();
expect(isAnomalous(72440, 724.4)).toBe(true);
expect(isAnomalous(72440, 72802)).toBe(false);
expect(await fetchLocation('1.2.3.4', status429)).toBeNull();
expect(await fetchLocation('1.2.3.4', htmlResponse)).toBeNull();
// ruta cron sin el secreto → 401
```

- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `feat: indicadores, ubicación y tarea diaria`.

### Task 10: Actividad en vivo

**Files:** Create `src/app/api/activity/route.ts`, `src/app/admin/en-vivo/page.tsx`, `src/components/{ActivityBeacon,ActivityNotice}.tsx`; Test `tests/db/activity.test.ts`

**Interfaces:**
- Consumes: `onQuoteChange`, `fetchLocation`, `requireAdmin`.
- Produces: `POST /api/activity` body `{ sesion: string /* uuid */; cit?: string; precio?: number }` → 204.

- Latido cada 20 s y al cambiar vehículo o precio, solo con la pestaña visible. Conectado = visto en el último minuto. La vista consulta cada 5 s: conectados, consultas del día (pares sesión+CIT), vehículo más consultado, ciudades, tabla "Visitante N".
- Validación: `sesion` uuid; `cit` existente o se ignora; `precio` entero entre 0 y 1e9; cuerpo ≤ 1 KB; ciudad truncada a 60; mínimo 5 s entre latidos por sesión. La ubicación se consulta una vez por sesión. No se guarda la IP.
- Aviso visible en la portada: "Registramos la actividad de esta calculadora (vehículo, precio y ciudad aproximada) durante el día."

- [ ] **Step 1: Tests:** cuerpo válido → 204 y una fila; `sesion:'x'` → 400; cuerpo de 5 KB → 413; `precio:-1` → 400; dos latidos en 1 s → una sola actualización; anónimo no puede leer; ninguna columna contiene la IP.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** Commit `feat: actividad en vivo`.

### Task 11: Publicación

**Files:** Create `README.md` (instalación, variables, crear el primer administrador con SQL `insert into admins`, tarea diaria, qué hacer si cambian aranceles)

Requiere al dueño: cuentas de Supabase y Vercel (plan Pro para uso comercial), elegir la cuenta de GitHub y el dominio, e ingresar las claves. **Confirmar con él antes de crear el repositorio, el proyecto o el despliegue.**

- [ ] **Step 1:** `npm run lint && npm test && npm run test:db && npm run test:e2e && npm run build` → todo en verde.
- [ ] **Step 2:** Repositorio privado en GitHub y push de la rama; PR en borrador.
- [ ] **Step 3:** Proyecto Supabase: aplicar migración y seed, desactivar registro, crear el administrador.
- [ ] **Step 4:** Proyecto Vercel con las variables; desplegar vista previa; cargar `VehiculosHomologados.csv` desde el panel.
- [ ] **Step 5:** En la vista previa, verificar los dos casos de control y comparar uno contra el asistente del SII. Pasar a producción solo con el visto bueno del dueño.

## Puntos abiertos (no bloquean Tasks 1–10)

1. **Valores del SOAP** sin confirmar; se cargan los de muestra, editables.
3. **Mes siguiente sin UTM:** las APIs entregan solo hasta el mes actual, así que en 2027 la opción "siguiente" quedará avisando hasta que exista el valor.
4. **Enchufables:** además de `PHEV` por nombre, la siembra incluye los CIT verificados en `supabase/enchufables.txt`.
