export interface Beat {
  sesion: string;
  cit: string;
  precio: number | null;
}

export interface ActivityRow {
  sesion: string;
  cit: string;
  precio: number | null;
  ciudad: string | null;
  visto_en: string;
  vehiculo: string | null;
}

export interface LiveSummary {
  conectados: { nombre: string; ciudad: string | null; vehiculo: string | null; precio: number | null; hace: number }[];
  consultasHoy: number;
  masConsultado: string | null;
  ciudades: number;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CONNECTED_SECONDS = 60;

/** El endpoint es público: solo pasa lo que tiene la forma esperada. */
export function parseBeat(body: unknown): Beat | null {
  if (typeof body !== 'object' || body === null) return null;
  const { sesion, cit = '', precio = null } = body as Record<string, unknown>;
  if (typeof sesion !== 'string' || !UUID.test(sesion)) return null;
  if (typeof cit !== 'string' || cit.length > 40) return null;
  if (precio !== null && (typeof precio !== 'number' || !Number.isInteger(precio) || precio < 0 || precio > 1e9)) return null;
  return { sesion, cit, precio: precio as number | null };
}

export function summarize(rows: ActivityRow[], now: Date): LiveSummary {
  const latest = new Map<string, ActivityRow>();
  const counts = new Map<string, number>();
  for (const row of rows) {
    const previous = latest.get(row.sesion);
    if (!previous || row.visto_en > previous.visto_en) latest.set(row.sesion, row);
    if (row.cit && row.vehiculo) counts.set(row.vehiculo, (counts.get(row.vehiculo) ?? 0) + 1);
  }
  const conectados = [...latest.values()]
    .map((row) => ({ row, hace: Math.round((now.getTime() - Date.parse(row.visto_en)) / 1000) }))
    .filter((x) => x.hace <= CONNECTED_SECONDS)
    .sort((a, b) => a.row.sesion.localeCompare(b.row.sesion))
    .map(({ row, hace }, i) => ({ nombre: `Visitante ${i + 1}`, ciudad: row.ciudad, vehiculo: row.vehiculo, precio: row.precio, hace }));
  return {
    conectados,
    consultasHoy: rows.filter((r) => r.cit).length,
    masConsultado: [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    ciudades: new Set(conectados.map((c) => c.ciudad).filter(Boolean)).size,
  };
}
