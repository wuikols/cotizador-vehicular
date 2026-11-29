# Cotizador vehicular

Calcula impuesto verde, permiso de circulación y gastos de un vehículo nuevo en Chile.
Next.js en Vercel y Supabase como base de datos.

## Desarrollo local

Requiere Node 24 y Docker encendido.

```bash
npm ci
npx supabase start          # base local (puertos 553xx), aplica la migración y la semilla
npx supabase status -o env  # copiar URL y claves a .env.local (ver .env.example)
npm run dev
```

Pruebas: `npm test` (cálculo), `npm run test:db` (permisos y datos), `npm run test:e2e`
(pantallas; compila la app y carga `VehiculosHomologados.csv` en la base **local**).

## Publicación

1. **Supabase:** crear el proyecto; `npx supabase link --project-ref <ref>` y
   `npx supabase db push --include-seed`. En Authentication desactivar el registro público.
2. **Administrador:** en Authentication crear el usuario con correo y clave, y luego en el
   editor SQL:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'correo-del-administrador';
   ```

3. **Vercel:** importar el repositorio y definir `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (solo servidor) y
   `CRON_SECRET` (texto aleatorio largo). El uso comercial requiere el plan Pro.
4. Entrar a `/admin/cargar` y subir el archivo de vehículos homologados.

## Operación

| Qué | Cuándo | Dónde |
|---|---|---|
| Archivo de vehículos del SII | Cuando salga uno nuevo | Cargar vehículos |
| Marcas de híbridos enchufables | Al aparecer modelos nuevos | Enchufables |
| Inscripción y placas | Con cada decreto de aranceles | Parámetros |
| SOAP, TAG, gastos administrativos | Según la aseguradora y la empresa | Parámetros |
| UTM, UF, dólar, IPC | Automático (tarea diaria, 12:00 UTC) | — |

Si la consulta de la UTM falla o llega un valor extraño, aparece un aviso en Parámetros
para ingresarla a mano.

## Reglas de cálculo

- **Impuesto verde** (art. 3, Ley 20.780): sobre el precio con IVA; resultado en UTM
  redondeado a 2 decimales, como el SII. Sin rendimiento pero con NOx, solo cuenta el NOx.
- **Permiso de circulación** (DL 3.063): sobre el neto (precio / 1,19), UTM de dos meses
  antes, proporcional y con mínimo de media UTM. Eléctricos y enchufables pagan un
  porcentaje según la fecha (Ley 21.505).

Los montos son estimaciones: el cobro definitivo lo determinan el SII y la municipalidad.
