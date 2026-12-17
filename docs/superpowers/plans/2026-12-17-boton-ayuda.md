# Botón de ayuda

Diseño aprobado por el usuario el 2026-12-17.

- Botón "Ayuda" flotante abajo a la derecha en la calculadora. Formulario: nombre, WhatsApp o correo, mensaje; los tres obligatorios. Sin cuenta.
- Panel: sección Mensajes con contador de mensajes sin resolver que se actualiza solo. Cada mensaje: fecha, datos, responder por WhatsApp o correo, marcar resuelto.
- Sin aviso por correo.

## Enfoque

Tabla `mensajes` con RLS: nadie público lee ni escribe; inserta solo `/api/ayuda` con la clave de servicio (límite por IP, tope diario y campo trampa). El administrador lee y marca resuelto con su sesión.

## Tareas

1. `0004_mensajes.sql` + pruebas de permisos (`tests/db/help.test.ts`).
2. `src/lib/help.ts` (validación y enlace de respuesta) + `tests/unit/help.test.ts`.
3. `/api/ayuda`, `HelpButton`, página `/admin/mensajes`, contador en `AdminNav` + `tests/e2e/help.spec.ts`.
4. Aplicar la migración en producción antes del push.
