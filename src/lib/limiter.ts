/** Contador en memoria por clave y ventana de tiempo. No guarda nada en disco. */
export function createLimiter(max: number, windowMs: number) {
  const windows = new Map<string, { start: number; count: number }>();
  return (key: string, now = Date.now()): boolean => {
    let current = windows.get(key);
    if (!current || now - current.start >= windowMs) {
      if (windows.size > 10_000) windows.clear();
      current = { start: now, count: 0 };
      windows.set(key, current);
    }
    current.count++;
    return current.count <= max;
  };
}
