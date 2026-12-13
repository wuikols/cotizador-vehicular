# Calculadora de gastos de compra de vehículo nuevo (Chile)
> **Reemplazado** por `2026-11-28-calculadora-web-vercel-design.md`.

## Intención
Calcular impuesto verde, permiso de circulación y gastos asociados para **cualquier**
vehículo homologado, no solo los de una cotización o lista de precios.

## Objetivos
- Web app en Google Apps Script con diseño moderno tipo SaaS, usable en PC y celular.
- Base de datos: Google Sheet `1fr7jN03zqD9_NCZ-ZvHOwRIicjdteGVZ8-mkuNLkJV0`.
- Elegir Marca → Modelo (o buscar por CIT), digitar el precio y ver el desglose y el total.

## No objetivos
- Cotizaciones, clientes o guardado de historial.
- Modificar el proyecto `Pompeyo CRM` (solo referencia).

## Restricciones
- `Nox (gr/Km)` y `Rendimiento Urbano` se corrigieron el 2026-11-28 desde el CSV
  (la importación original los había dañado). Una nueva importación debe revisarlo.
- La fila 8054 (Riddara RD6) viene mal desde el CSV: la app debe avisar, no calcular $0.

## Enfoques considerados
| Enfoque | A favor | En contra |
|---|---|---|
| **A. Web app (elegido)** | Link, móvil, usuarios no ven la base | Requiere publicar despliegue |
| B. Panel dentro de la Sheet | Publicación simple | Acceso a la Sheet, mal en celular |
| C. Fórmulas en hoja | Casi sin código | Incómodo con 9.421 filas, frágil |

## Diseño
**Datos**
- `RUEC`: vehículos homologados (sin cambios de estructura).
- `Parametros` (nueva, creada por una función de instalación): UTM permiso, UTM del mes,
  IVA, inscripción, SOAP por tipo, TAG, gastos de trámite, tramos del permiso.
  Valores iniciales copiados de la calculadora de muestra.

**Entrada**: marca, modelo/CIT, un solo precio (base de impuesto verde y permiso; debajo se informa, solo como referencia,
sin IVA + IVA), mes de factura,
casilla "híbrido enchufable". Los gastos fijos vienen de `Parametros` y son editables
en pantalla.

**Salida**: impuesto verde, permiso prorrateado, SOAP, inscripción, TAG, trámites,
total de gastos y total vehículo + gastos. Opción de imprimir / guardar PDF.

**Reglas** (verificadas el 2026-11-28)

*Impuesto verde* (art. 3 Ley 20.780, versión 05-02-2026)
- UTM = `[(35 / rendimiento urbano) + (120 × NOx g/km)] × (precio de venta × 0,00000006)`.
- El precio de venta **incluye IVA**. UTM vigente a la fecha de pago.
- El resultado en UTM se **redondea a 2 decimales** y recién después se multiplica por la
  UTM, redondeando a pesos. Casos de control del asistente del SII (UTM 72.440,
  CIT TY10524E60526S00-1): precio 19.990.000 y 20.030.000 dan 2,62 UTM = $189.793.
- Exentos: propulsión eléctrica; transporte de pasajeros con más de 9 asientos; taxis;
  camiones, camionetas y furgones con 2.000 kg o más de carga útil; furgones cerrados de
  menor capacidad; camionetas de hasta 2.000 kg compradas por contribuyentes de IVA como
  activo fijo (casilla); vehículos de la PDI y especiales (marca manual de exento).
- Híbridos no están exentos.

*Permiso de circulación* (DL 3.063, arts. 12, 17 y 18; guía SII 2026)
- **Decisión final del usuario (28-11-2026):** el precio ingresado se usa tal cual en el
  impuesto verde (igual que el asistente del SII) y en el permiso (igual que el campo
  "Valor Neto" de Las Condes). No se separa IVA.
- Riesgo informado: la guía SII 2026 fija la base del permiso en el neto y el art. 3 de la
  Ley 20.780 la del impuesto verde con IVA; con un solo número, uno de los dos difiere
  del cobro legal.
- Casos de control (precio 18.990.000, Suzuki Baleno SZ10649E60826S00-0, 28-11-2026):
  permiso 75.200; impuesto verde 3,31 UTM = 239.776.
- Escala progresiva: hasta 60 UTM 1 %, 60-120 2 %, 120-250 3 %, 250-400 4 %, sobre 400 4,5 %.
- UTM: la del mes anteprecedente al pago (pago en noviembre usa la de septiembre).
- Proporcional por los meses que faltan del año, incluido el de la factura.
- Mínimo 0,5 UTM. Taxis y transporte colectivo de pasajeros: 1 UTM (opción manual).
- Eléctricos, híbridos enchufables y cero emisiones (fabricación 2021 en adelante), según
  fecha de pago: 25 % hasta 31-01-2027; 50 % desde 01-02-2027; 75 % desde 01-02-2029;
  100 % desde 01-02-2031.

*Parámetros*: tabla UTM mensual en `Parametros`. 2026: ene 69.751, feb 69.611,
mar 69.889, abr 69.889, may 70.588, jun 71.506, jul 71.649, ago 71.649, sep 71.721,
oct 72.151, nov 72.440, dic 72.802. Si falta un mes, la app avisa.

*Gastos editables*: SOAP según tipo (valores de muestra, por confirmar), TAG 15.000,
gastos administrativos, inscripción.

*Primera inscripción* (Decreto exento 690, D.O. 25-03-2026, rige desde 01-04-2026):
inscripción 56.090 + par de placas patente 33.470 = **89.560**. Editable en `Parametros`.

**Confirmado (13-12-2026, Las Condes)**: el mínimo es anual y se aplica antes de prorratear
(neto 13.016.807 en diciembre = 21.719).

**Sin confirmar**: valores SOAP.

## Decisiones propuestas (corregibles)
- La app se ejecuta como el propietario; entra quien tenga el link y cuenta Google.
- Código en archivos `Code.gs`, `Index.html`, estilos y JS separados, en esta carpeta.
- Las reglas y valores deben validarse contra SII antes de usarse con clientes.

## Queda al implementador
Estructura interna del código, caché de datos, detalle visual, forma de publicación
(copiar y pegar o `clasp`).
