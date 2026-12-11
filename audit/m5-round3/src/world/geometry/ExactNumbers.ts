/** Exact rational arithmetic over the finite binary64 coordinates stored in JSON.
 * Used only for ambiguous predicates and boundary-cell coverage, not per frame.
 */
export interface Rational { n: bigint; d: bigint; }
const buffer = new DataView(new ArrayBuffer(8));

function fraction(n: bigint, d = 1n): Rational {
  if (d === 0n) throw new RangeError('Zero rational denominator.');
  if (d < 0n) { n = -n; d = -d; }
  let a = n < 0n ? -n : n, b = d;
  while (b) { const remainder = a % b; a = b; b = remainder; }
  return { n: n / a, d: d / a };
}

export function exact(value: number): Rational {
  if (!Number.isFinite(value)) throw new RangeError('Geometry coordinates must be finite.');
  if (value === 0) return { n: 0n, d: 1n };
  buffer.setFloat64(0, value);
  const bits = buffer.getBigUint64(0);
  const exponent = Number((bits >> 52n) & 2047n);
  const mantissa = (bits & ((1n << 52n) - 1n)) | (exponent ? 1n << 52n : 0n);
  const signed = bits >> 63n ? -mantissa : mantissa;
  const shift = exponent ? exponent - 1075 : -1074;
  return shift >= 0 ? fraction(signed << BigInt(shift)) : fraction(signed, 1n << BigInt(-shift));
}

export const add = (a: Rational, b: Rational) => fraction(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rational, b: Rational) => fraction(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rational, b: Rational) => fraction(a.n * b.n, a.d * b.d);
export const div = (a: Rational, b: Rational) => fraction(a.n * b.d, a.d * b.n);
export function compare(a: Rational, b: Rational): number {
  const delta = a.n * b.d - b.n * a.d;
  return delta < 0n ? -1 : delta > 0n ? 1 : 0;
}
