# Calculadora de compra de vehículo nuevo: web en Vercel

Reemplaza el diseño anterior (Apps Script). Referencia visual y de cálculo:
`mockups/calculadora-v5.html`.

## Intención
Que un vendedor elija cualquier vehículo homologado, escriba solo los precios y obtenga
impuesto verde, permiso de circulación, gastos y total. Un administrador mantiene los
vehículos y valores. Solo el administrador puede hacer ajustes.

## Objetivos
- Web con dominio, en Vercel, código en un repositorio privado de GitHub.
- Calculadora sin ingreso; portal de administración con usuario y clave.
- El administrador carga el archivo del SII y el catálogo se actualiza solo.
- Precios formateados en pesos mientras se escriben.
- Diseño SaaS del mock, usable en PC y celular, con impresión / PDF.

## No objetivos
- Guardar cotizaciones, clientes o historial (salvo la actividad del día).
- Seguir usando la Google Sheet o Apps Script.
- Tocar `Pompeyo CRM`.

## Enfoques considerados
| Enfoque | A favor | En contra |
|---|---|---|
| **A. Next.js + Supabase en Vercel (elegido)** | Login y base listos | Dos servicios que administrar |
| B. Vercel + Google Sheet | Conserva la Sheet | Login y credenciales propios, más frágil |
| C. Apps Script | Simple, sin costo | Sin dominio propio directo |

## Restricciones
- Vercel Hobby es solo para uso no comercial: uso en automotora requiere plan Pro.
- Cuentas de GitHub, Vercel y Supabase, dominio y claves los crea y paga el dueño.
- Las claves de servicio van solo en variables de entorno del servidor, nunca en Git.

## Roles
- **Vendedor**: sin registro ni clave. Abre el link y usa la calculadora; puede ajustar SOAP,
  TAG y gastos administrativos solo para esa cotización. La inscripción y placas es de solo
  lectura: la cambia el administrador en Parámetros.
- **Administrador**: ingresa con usuario y clave para cargar el archivo y editar
  parámetros. Se crea en Supabase; no hay registro público ni gestión de usuarios.
- La calculadora y sus datos de lectura son públicos para quien tenga el link. Escribir en
  la base exige sesión de administrador (RLS y servidor).

## Pantallas
1. Calculadora (portada, sin ingreso): un solo buscador por marca / modelo / CIT con lista desplegable propia que se reduce
   por coincidencia al escribir (sin selectores Marca / Modelo); el vehículo elegido queda en el
   mismo buscador (sin repetirlo) y debajo se ven Tipo y Tipo ley; precio ofrecido (único precio, con "Sin IVA + IVA" informativo debajo), mes de
   factura, casillas activo fijo (solo camionetas) y exento por taxi o vehículo especial,
   desglose y total.
2. Ingreso de administrador.
3. Administración: en vivo, cargar archivo, enchufables y parámetros.

- **Limpiar** borra todo: vehículo elegido, búsqueda, precios, casillas y SOAP; vuelve el
  mes actual y los gastos por defecto.

- En PC la calculadora usa **2 tarjetas de la misma altura**: a la izquierda Vehículo y
  Oferta del vendedor fusionados; a la derecha el total con impuestos y gastos. En pantallas
  angostas, una columna.

- **Mes de factura:** viene marcado el mes actual según la hora de Chile y avanza solo. La
  lista muestra mes anterior, actual y siguiente, con su año. Un mes sin UTM cargada se
  avisa y no se calcula.

## Cotización para el cliente (PDF)
- Documento propio: fecha, vehículo, CIT, mes de factura,
  detalle, total y nota de que son valores estimados.
- No se puede imprimir si falta vehículo, precio, UTM, SOAP o los datos del impuesto verde.
- Header de la calculadora: título, indicadores y ubicación.

- Modo día y modo noche, con botón en el menú; parte según el equipo y recuerda la elección.
- Resumen del total en tono claro y sutil en modo día.

## Datos
- `vehiculos`: CIT, marca, tipo, modelo, tipo ley, carga kg, asientos, NOx, rendimiento,
  vigencia.
- `parametros`: UTM por mes, inscripción, SOAP por tipo, TAG, gastos administrativos.
- Administrador: cuenta de Supabase Auth.
- `cargas`: fecha, usuario, archivo, filas cargadas y rechazadas.

## Actualización de parámetros
- **UTM: automática.** Tarea diaria que consulta
  `https://api.boostr.cl/economy/indicator/utm.json` (gratuita, sin clave, 5 consultas
  cada 10 s) con `https://mindicador.cl/api/utm` de respaldo. La app guarda el valor en su
  base; la calculadora nunca depende de la API en vivo. Si ambas fallan o el salto es
  anómalo, conserva el anterior y avisa al administrador, que puede corregirlo.
- **Inscripción, SOAP por tipo, TAG y gastos: los fija el administrador en Parámetros.**
  La UTM se muestra ahí solo para lectura. No se identificó una fuente automática
  confiable. La app muestra la fecha de la última actualización.

## Híbridos enchufables (solo administrador)
- El archivo del SII no los distingue. El administrador marca por CIT cuáles se enchufan;
  parte marcado lo que dice `PHEV` y la pantalla propone los REEV, DM y E-Hybrid.
- La calculadora aplica esa marca sola; el vendedor no puede cambiarla. Las marcas se conservan al cargar un
  archivo nuevo.

## Actividad en vivo (solo administrador)
- Vista con conectados ahora, ubicación aproximada, vehículo y precio que consulta cada
  uno, última actividad y total de consultas del día.
- Visitantes anónimos (no hay registro): se identifican por un código de sesión.
- La calculadora envía un latido periódico al servidor; se considera conectado a quien
  reportó en el último minuto. Solo el administrador puede leer estos datos.
- Se guarda la actividad del día y se borra después. No se almacena la IP.
- El sitio informa a quien entra que la actividad se registra.

## Indicadores y ubicación
- Header con UF, UTM, dólar e IPC de Boostr (`/economy/indicators.json`), actualizados cada
  día; solo la UTM interviene en los cálculos.
- Ubicación del cálculo con `https://api.boostr.cl/ip/{ip}.json`, mostrada como
  "aproximada" (ciudad y región). Si falla, no bloquea la calculadora. CORS y precisión no
  están documentados. La IP del usuario se envía a un tercero.

## Fuera de esta versión
- Rentabilidad (utilidad = precio de venta − precio costo): queda para otra actualización.

## Carga del archivo del SII
- Acepta el CSV separado por `;` (formato de `VehiculosHomologados.csv`) y `.xlsx` con
  las mismas columnas.
- Los números se leen como texto y se convierten en el sistema, incluida la notación
  `5.0E-4`. Así se evita el daño que sufrió la Sheet (`0.019` leído como 19).
- Unifica marcas que solo difieren en mayúsculas (`RAM` / `Ram`, `JAC` / `Jac`).
- Antes de aplicar muestra un resumen: nuevos, modificados, eliminados y filas con error.
- Reemplaza el catálogo completo en una sola transacción; si falla, queda el anterior.
- Filas con error: `Tipo Ley` desconocido, o vehículo no eléctrico sin rendimiento ni NOx.
  Hoy es 1 (Riddara RD6, fila 8054). La administración la lista con su número de fila; la
  calculadora muestra "Sin datos", nunca $0.

## Reglas de cálculo
**Impuesto verde**
- Rendimiento 0 con NOx mayor que 0 (híbridos PHEV / REEV): se omite el término del
  rendimiento, igual que el SII. Casos (precio 20.000.000, nov 2026):
  CN10637E60826S00-7 = 1,05 UTM = 76.062; JC10606E60726M00-0 = 2,20 UTM = 159.368.
- `UTM = (35 / rendimiento + 120 × NOx) × (precio × 0,00000006)`, redondeado a
  2 decimales; luego × UTM del mes de pago, redondeado a pesos.
- Exentos: eléctricos; transporte de pasajeros con más de 9 asientos; furgones cerrados;
  carga útil de 2.000 kg o más; camionetas como activo fijo (casilla).
- Taxis, PDI y vehículos especiales: casilla "exento".

**Permiso de circulación**
- Escala 1 / 2 / 3 / 4 / 4,5 % en tramos 60 / 120 / 250 / 400 UTM.
- UTM del mes anteprecedente; proporcional por meses restantes incluido el de factura;
  mínimo anual 0,5 UTM (antes de prorratear).
- Eléctricos e híbridos enchufables: 25 % hasta 31-01-2027, 50 % desde 01-02-2027,
  75 % desde 01-02-2029, 100 % desde 01-02-2031.

**Base de cada cálculo** (decisión del usuario, 29-11-2026; reemplaza la del 28-11):
impuesto verde sobre el precio ofrecido (con IVA); permiso de circulación sobre el neto
(`redondear(precio / 1,19)`).

**Gastos**: inscripción 89.560; TAG 15.000; gastos administrativos 50.000; SOAP auto
8.790, camioneta 13.890, furgón 15.180 (valores de muestra aceptados por el usuario, editables).

**UTM 2026**: ene 69.751, feb 69.611, mar 69.889, abr 69.889, may 70.588, jun 71.506,
jul 71.649, ago 71.649, sep 71.721, oct 72.151, nov 72.440, dic 72.802. Si falta un mes,
la app avisa y no calcula.

## Casos de control
Noviembre 2026, Suzuki Baleno `SZ10649E60826S00-0`:
- Precio 18.990.000: impuesto verde 3,31 UTM = 239.776; permiso sobre neto 15.957.983.
- Precio 19.990.000: impuesto verde 252.091; permiso 62.475.
- Precio 23.788.100 (neto 19.990.000): permiso 81.867 (igual a Las Condes).

## Queda al implementador
Estructura del código, librerías de formulario y lectura de archivos, detalle visual.
