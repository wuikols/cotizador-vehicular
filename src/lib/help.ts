export interface HelpMessage {
  nombre: string;
  contacto: string;
  mensaje: string;
}

const LIMITS = { nombre: 80, contacto: 120, mensaje: 2000 } as const;

/** El endpoint es público: solo pasa lo que tiene la forma esperada. `sitio` es un campo trampa que solo llenan los robots. */
export function parseHelp(body: unknown): HelpMessage | null {
  if (typeof body !== 'object' || body === null) return null;
  const input = body as Record<string, unknown>;
  if (input.sitio) return null;
  const result = {} as HelpMessage;
  for (const key of ['nombre', 'contacto', 'mensaje'] as const) {
    const value = input[key];
    if (typeof value !== 'string') return null;
    const clean = value.trim();
    if (!clean || clean.length > LIMITS[key]) return null;
    result[key] = clean;
  }
  return result;
}

/** Enlace para responder. Se arma solo con lo validado: nunca con el texto tal cual. */
export function contactLink(contacto: string): string | null {
  if (/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(contacto)) return `mailto:${contacto}`;
  if (!/^\+?[\d\s()-]+$/.test(contacto)) return null;
  const digits = contacto.replace(/\D/g, '');
  if (/^9\d{8}$/.test(digits)) return `https://wa.me/56${digits}`;
  if (/^569\d{8}$/.test(digits)) return `https://wa.me/${digits}`;
  return null;
}
