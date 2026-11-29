type Named = { marca: string; modelo: string };

/** Nombres que identifican recarga externa en cualquier marca. */
const ANY_BRAND = /PHEV|REEV|\bDM-?[ip]\b|\bEM-i\b|\b4xe\b|\bIDD\b|SHS-P|HYbrid4|plug.?in|enchufable/i;

/** Nomenclaturas que solo significan "enchufable" dentro de su marca. */
const BY_BRAND: Record<string, RegExp> = {
  audi: /TFSI ?e\b/i,
  bmw: /\b[2-8]\d{2}e\b|xDrive\d{2}e\b|\bi8\b/i,
  'm. benz': /\b[A-Z]{1,3}[- ]?\d{3} ?e\b/i,
  'mercedes-benz': /\b[A-Z]{1,3}[- ]?\d{3} ?e\b/i,
  porsche: /E-Hybrid/i,
  cupra: /E-Hybrid/i,
  volvo: /\bT8\b|\bRecharge\b.*\bT6\b|\bT6\b.*\bRecharge\b/i,
  soueast: /\bDM\b/i,
  'land rover': /\bP\d{3}e\b/i,
  mg: /\beHS\b/i,
};

/** Híbrido enchufable según su nombre. El archivo del SII no trae este dato. */
export function isPluginHybrid(v: Named): boolean {
  return ANY_BRAND.test(v.modelo) || (BY_BRAND[v.marca.toLowerCase()]?.test(v.modelo) ?? false);
}

/** Híbridos y siglas que pueden o no enchufarse. */
const HYBRID = /h[ií]brid|hybrid|\bHEV\b|e:HEV|e-?power|\bSHS\b|E-?Tense|\bHi4\b|\bDMi\b|\bPrime\b/i;
/** El híbrido suave no se enchufa. */
const MILD = /MHEV|\bISG\b|48 ?V\b|mild/i;

/** Vehículos en que el vendedor confirma si se enchufa. */
export function isElectrified(v: Named & { tipoLey: string }): boolean {
  if (v.tipoLey === 'Electrico' || isPluginHybrid(v)) return true;
  return HYBRID.test(v.modelo) && !MILD.test(v.modelo);
}
