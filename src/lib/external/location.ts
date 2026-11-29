import { getJson } from './indicators';

export interface Location {
  ciudad: string;
  region: string;
}

/** Solo direcciones IPv4 o IPv6 públicas: lo demás no se envía a terceros. */
function isPublicIp(ip: string): boolean {
  const v4 = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (v4.slice(1).some((n) => Number(n) > 255)) return false;
    return !(a === 10 || a === 127 || a === 0 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254));
  }
  return /^[23][0-9a-f]{0,3}(:[0-9a-f]{0,4}){2,7}$/i.test(ip);
}

export async function fetchLocation(ip: string, fetchFn: typeof fetch = fetch): Promise<Location | null> {
  if (!isPublicIp(ip)) return null;
  const body = (await getJson(`https://api.boostr.cl/ip/${ip}.json`, fetchFn)) as
    | { data?: { city?: unknown; regionName?: unknown } }
    | null;
  const { city, regionName } = body?.data ?? {};
  if (typeof city !== 'string' || typeof regionName !== 'string' || !city) return null;
  return { ciudad: city.slice(0, 60), region: regionName.slice(0, 60) };
}

/** IP del visitante según el proxy de Vercel. No se guarda. */
export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
}
