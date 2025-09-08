// Lagrange interpolation at x=0 to obtain constant term c = f(0)
// Input JSON structure:
// {
//   "keys": { "n": N, "k": K },
//   "1": { "base": "10", "value": "4" },
//   ...
// }

import fs from 'fs';

function parseArgs() {
  const path = process.argv[2];
  if (!path) {
    console.error('Usage: node src/index.js <path-to-json>');
    process.exit(1);
  }
  return path;
}

function decodeInBaseToBigInt(valueStr, baseInt) {
  const digits = '0123456789abcdefghijklmnopqrstuvwxyz';
  if (!Number.isInteger(baseInt)) {
    throw new Error(`Base must be an integer, got ${baseInt}`);
  }
  if (baseInt < 2 || baseInt > 36) {
    throw new Error(`Base out of range [2,36]: ${baseInt}`);
  }
  const base = BigInt(baseInt);
  let acc = 0n;
  for (const ch of valueStr.toLowerCase()) {
    const idx = BigInt(digits.indexOf(ch));
    if (idx < 0n || idx >= base) {
      throw new Error(`Invalid digit '${ch}' for base ${baseInt}`);
    }
    acc = acc * base + idx;
  }
  return acc;
}

function gcdBigInt(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function normalizeFraction(num, den) {
  if (den === 0n) throw new Error('Division by zero in fraction');
  if (num === 0n) return { num: 0n, den: 1n };
  const sign = (den < 0n) ? -1n : 1n;
  let n = num * sign;
  let d = den * sign;
  const g = gcdBigInt(n < 0n ? -n : n, d);
  n /= g;
  d /= g;
  return { num: n, den: d };
}

function addFrac(a, b) {
  return normalizeFraction(a.num * b.den + b.num * a.den, a.den * b.den);
}

function mulFrac(a, b) {
  return normalizeFraction(a.num * b.num, a.den * b.den);
}

function divFrac(a, b) {
  if (b.num === 0n) throw new Error('Divide by zero frac');
  return normalizeFraction(a.num * b.den, a.den * b.num);
}

function fracFromBigInt(x) {
  return { num: x, den: 1n };
}

function lagrangeAtZero(points) {
  // points: array of {x: BigInt, y: BigInt}
  // f(0) = sum_i y_i * l_i(0)
  // l_i(0) = prod_{j!=i} (0 - x_j) / (x_i - x_j)
  let sum = fracFromBigInt(0n);
  for (let i = 0; i < points.length; i++) {
    const xi = points[i].x;
    const yi = points[i].y;
    let term = fracFromBigInt(1n);
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      const xj = points[j].x;
      const num = -xj; // 0 - xj
      const den = xi - xj;
      term = mulFrac(term, normalizeFraction(num, den));
    }
    term = mulFrac(term, fracFromBigInt(yi));
    sum = addFrac(sum, term);
  }
  if (sum.den !== 1n) {
    // Theoretically should be integer; ensure exactness
    if (sum.num % sum.den !== 0n) {
      throw new Error('Non-integer result for c. Check inputs.');
    }
  }
  return sum.num / sum.den;
}

function main() {
  const jsonPath = parseArgs();
  const raw = fs.readFileSync(jsonPath, 'utf8');
  const data = JSON.parse(raw);

  const nRaw = data.keys.n;
  const kRaw = data.keys.k;
  const n = Math.trunc(Number(nRaw));
  const k = Math.trunc(Number(kRaw));
  if (!Number.isFinite(n) || !Number.isFinite(k)) {
    throw new Error('keys.n and keys.k must be finite numbers');
  }
  if (!Number.isInteger(n) || !Number.isInteger(k) || n <= 0 || k <= 0) {
    throw new Error('keys.n and keys.k must be positive integers');
  }
  if (k > n) {
    throw new Error(`keys.k (${k}) cannot exceed keys.n (${n})`);
  }

  // Collect first k points from the provided entries (keys other than 'keys')
  const entries = Object.entries(data)
    .filter(([key]) => key !== 'keys')
    .map(([key, obj]) => {
      const baseNum = Math.trunc(Number(obj.base));
      if (!Number.isInteger(baseNum)) {
        throw new Error(`Invalid base for x=${key}: ${obj.base}`);
      }
      return {
        x: BigInt(key),
        base: baseNum,
        value: String(obj.value)
      };
    })
    .sort((a, b) => (a.x < b.x ? -1 : a.x > b.x ? 1 : 0));

  if (entries.length !== n) {
    console.warn(`Warning: expected n=${n} entries, found ${entries.length}. Proceeding with available.`);
  }

  const selected = entries.slice(0, k);

  const points = selected.map(({ x, base, value }) => ({
    x,
    y: decodeInBaseToBigInt(value, base)
  }));

  const c = lagrangeAtZero(points);
  process.stdout.write(String(c));
  process.stdout.write('\n');
}

main();

