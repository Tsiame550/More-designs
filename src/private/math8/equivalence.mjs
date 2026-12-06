// Compare a bounded set of exact arithmetic and linear expressions without executing input.
function normalize(text) {
  return text.trim().replace(/−/g, '-').replace(/⁄/g, '/')
    .replace(/(?<=\d)[ \u00a0\u202f](?=\d{3}(?:\D|$))/g, '').replace(/\s+/g, ' ');
}

function expression(text) {
  const match = /^(M\s*)?([+\-\d.a-z/ ]+?)(?:\s*(cm[²³]?|m[²³]?|mL|km\/h|°|%))?$/.exec(text);
  if (!match || (match[1] && match[3])) return null;
  const units = match[1] ? 'M' : match[3] ?? '';
  const polynomial = new Map();
  if (/\d \d/.test(match[2])) return null;
  const source = match[2].replace(/ +/g, '');
  const terms = source.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join('') !== source) return null;
  for (const term of terms) {
    const parts = /^([+-]?)(?:(\d{1,12})(?:\.(\d{1,12})|\/(\d{1,12}))?)?([a-z])?$/.exec(term);
    if (!parts || (!parts[2] && !parts[5])) return null;
    const [, sign, whole, decimal, divisor, variable = ''] = parts;
    const denominator = divisor ? BigInt(divisor) : 10n ** BigInt(decimal?.length ?? 0);
    if (denominator === 0n) return null;
    const numerator = BigInt((whole ?? '1') + (decimal ?? '')) * (sign === '-' ? -1n : 1n);
    const [a,b] = polynomial.get(variable) ?? [0n,1n];
    polynomial.set(variable,[a*denominator + numerator*b,b*denominator]);
  }
  return { units, polynomial };
}

export function equivalentMath(answer, expected) {
  if (typeof answer !== 'string' || typeof expected !== 'string' || answer.length > 140 || expected.length > 140) return false;
  const a = expression(normalize(answer));
  const b = expression(normalize(expected));
  if (!a || !b || a.units !== b.units) return false;
  for (const variable of new Set([...a.polynomial.keys(), ...b.polynomial.keys()])) {
    const [x,y] = a.polynomial.get(variable) ?? [0n,1n];
    const [u,v] = b.polynomial.get(variable) ?? [0n,1n];
    if (x*v !== y*u) return false;
  }
  return true;
}
