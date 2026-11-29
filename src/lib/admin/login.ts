/** Supabase identifica las cuentas por correo: un nombre de usuario se completa con este dominio. */
export function loginEmail(user: string): string {
  const value = user.trim();
  if (!value || value.includes('@')) return value;
  return `${value.toLowerCase()}@cotizador.local`;
}
