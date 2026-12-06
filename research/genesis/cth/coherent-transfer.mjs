// GENESIS: finite resource-coupled state transfer, not a physical transport claim.
// The cross-leaf interaction is an explicitly fictional postulate.
const integer = (x, name, min = -Number.MAX_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(x) || x < min || x > max) throw new RangeError(name);
  return x;
};
const finite = (x, name) => {
  if (!Number.isFinite(x)) throw new RangeError(name);
  return x;
};
const momentum = (p, name) => {
  if (!Array.isArray(p) || p.length !== 3) throw new TypeError(name);
  return p.map(x => integer(x, name, -1e9, 1e9));
};
export const key = s => JSON.stringify([s.a, s.b, s.n, ...s.p]);
const resourceKey = s => JSON.stringify([s.n, ...s.p]);
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const multiply = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const conjugate = a => [a[0], -a[1]];
const VECTOR_BUDGET = 2e6;
const DENSITY_BUDGET = 1e6;
const referenceBudget = (L, R) => {
  integer(R, 'reference dimension', 1, 128);
  if (L.states.length * R > VECTOR_BUDGET)
    throw new RangeError('reference tensor allocation budget exceeded');
};

export function makeLedger({energyA, energyB, momentumA, momentumB, maxEnergy = 4, momentumRadius = 0}) {
  if (!Array.isArray(energyA) || !Array.isArray(energyB) || energyA.length !== energyB.length)
    throw new TypeError('equal finite code dimensions required');
  const d = integer(energyA.length, 'code dimension', 1, 64);
  integer(maxEnergy, 'maxEnergy', 0, 4096);
  integer(momentumRadius, 'momentumRadius', 0, 8);
  const ea = energyA.map(x => integer(x, 'energyA', 0, 1e9));
  const eb = energyB.map(x => integer(x, 'energyB', 0, 1e9));
  const pa = (momentumA ?? ea.map(() => [0, 0, 0])).map(p => momentum(p, 'momentumA'));
  const pb = (momentumB ?? eb.map(() => [0, 0, 0])).map(p => momentum(p, 'momentumB'));
  if (pa.length !== d || pb.length !== d) throw new TypeError('momentum code dimension');
  // Computational budget only; it does not define a physical size or a human capacity.
  if ((d + 1) ** 2 * (maxEnergy + 1) * (2 * momentumRadius + 1) ** 3 > 2e6)
    throw new RangeError('demonstration allocation budget exceeded');
  const resources = [];
  for (let n = 0; n <= maxEnergy; n++)
    for (let x = -momentumRadius; x <= momentumRadius; x++)
      for (let y = -momentumRadius; y <= momentumRadius; y++)
        for (let z = -momentumRadius; z <= momentumRadius; z++)
          if (Math.abs(x) + Math.abs(y) + Math.abs(z) <= n) resources.push({n, p: [x, y, z]});
  const states = [];
  for (let a = -1; a < d; a++) for (let b = -1; b < d; b++)
    for (const r of resources) states.push({a, b, n: r.n, p: [...r.p]});
  const index = new Map(states.map((s, j) => [key(s), j]));
  const partner = states.map(s => {
    const toB = s.a >= 0 && s.b === -1;
    const toA = s.a === -1 && s.b >= 0;
    if (!toB && !toA) return -1; // Vacuum and double occupation are identity sectors.
    const label = toB ? s.a : s.b, direction = toB ? -1 : 1;
    const target = {a: toB ? -1 : label, b: toB ? label : -1,
      n: s.n + direction * (eb[label] - ea[label]),
      p: s.p.map((p, k) => p + direction * (pb[label][k] - pa[label][k]))};
    return index.get(key(target)) ?? -1; // No clipping and no cyclic wrap at a resource boundary.
  });
  return {d, ea, eb, pa, pb, states, index, partner, resources, maxEnergy, momentumRadius};
}

export function conserved(L, s) {
  const energy = s.n + (s.a < 0 ? 0 : L.ea[s.a]) + (s.b < 0 ? 0 : L.eb[s.b]);
  const p = s.p.map((x, k) => x + (s.a < 0 ? 0 : L.pa[s.a][k]) + (s.b < 0 ? 0 : L.pb[s.b][k]));
  return [energy, ...p, Number(s.a >= 0) + Number(s.b >= 0)];
}

export function zeros(size) { return Array.from({length: size}, () => [0, 0]); }
export function norm(vector) { return vector.reduce((sum, [r, i]) => sum + r * r + i * i, 0); }
function validVector(L, vector, referenceDimension) {
  referenceBudget(L, referenceDimension);
  if (!Array.isArray(vector) || vector.length !== L.states.length * referenceDimension ||
      vector.some(z => !Array.isArray(z) || z.length !== 2 || !z.every(Number.isFinite)))
    throw new TypeError('finite complex vector with explicit reference dimension required');
}

export function evolve(L, vector, theta, referenceDimension = 1) {
  finite(theta, 'theta'); validVector(L, vector, referenceDimension);
  const c = Math.cos(theta), s = Math.sin(theta), size = L.states.length;
  return vector.map(([r, i], j) => {
    const local = j % size, other = L.partner[local];
    if (other < 0) return [r, i];
    const [R, I] = vector[j - local + other];
    return [c * r + s * I, c * i - s * R];
  });
}

export function uniformBattery(start, width, p = [0, 0, 0]) {
  integer(start, 'start', 0); integer(width, 'width', 1, 4097); momentum(p, 'p');
  return Array.from({length: width}, (_, i) => ({n: start + i, p: [...p], amplitude: [1 / Math.sqrt(width), 0]}));
}

export function prepareInput(L, codeReferenceAmplitudes, battery) {
  if (!Array.isArray(codeReferenceAmplitudes) || !Array.isArray(battery) || !battery.length)
    throw new TypeError('input arrays required');
  const R = codeReferenceAmplitudes.length;
  referenceBudget(L, R);
  if (codeReferenceAmplitudes.some(row => !Array.isArray(row) || row.length !== L.d ||
      row.some(z => !Array.isArray(z) || z.length !== 2 || !z.every(Number.isFinite))))
    throw new TypeError('reference by code complex amplitudes required');
  if (battery.some(s => !Array.isArray(s.amplitude) || s.amplitude.length !== 2 || !s.amplitude.every(Number.isFinite)))
    throw new TypeError('finite battery amplitudes required');
  const out = zeros(R * L.states.length), seen = new Set();
  for (const r of battery) {
    const name = resourceKey(r);
    if (seen.has(name)) throw new RangeError('duplicate battery resource');
    seen.add(name);
    for (let ref = 0; ref < R; ref++) for (let s = 0; s < L.d; s++) {
      const j = L.index.get(key({a: s, b: -1, n: r.n, p: r.p}));
      if (j === undefined) throw new RangeError('initial resource outside finite ledger');
      out[ref * L.states.length + j] = multiply(codeReferenceAmplitudes[ref][s], r.amplitude);
    }
  }
  if (Math.abs(norm(out) - 1) > 1e-10) throw new RangeError('input must be normalized');
  return out;
}

export function reducedPortReference(L, vector, referenceDimension = 1, port = 'B') {
  referenceBudget(L, referenceDimension);
  if ((referenceDimension * (L.d + 1)) ** 2 > DENSITY_BUDGET)
    throw new RangeError('density matrix allocation budget exceeded');
  validVector(L, vector, referenceDimension);
  if (!['A', 'B'].includes(port)) throw new RangeError('port');
  const kept = port.toLowerCase(), traced = kept === 'a' ? 'b' : 'a';
  const d = referenceDimension * (L.d + 1), groups = new Map(), size = L.states.length;
  vector.forEach((z, j) => {
    if (z[0] === 0 && z[1] === 0) return;
    const s = L.states[j % size], ref = Math.floor(j / size);
    const environment = JSON.stringify([s[traced], s.n, ...s.p]);
    if (!groups.has(environment)) groups.set(environment, zeros(d));
    const v = groups.get(environment), k = ref * (L.d + 1) + s[kept] + 1;
    v[k] = add(v[k], z);
  });
  const rho = Array.from({length: d}, () => zeros(d));
  for (const v of groups.values()) for (let j = 0; j < d; j++) for (let k = 0; k < d; k++)
    rho[j][k] = add(rho[j][k], multiply(v[j], conjugate(v[k])));
  return rho;
}

export function fidelityPure(rho, target) {
  if (rho.length !== target.length || rho.some(row => row.length !== target.length)) throw new RangeError('density dimension');
  let result = [0, 0];
  for (let j = 0; j < target.length; j++) for (let k = 0; k < target.length; k++)
    result = add(result, multiply(multiply(conjugate(target[j]), rho[j][k]), target[k]));
  if (Math.abs(result[1]) > 1e-9) throw new RangeError('non-real fidelity');
  return result[0];
}

export function translatedResourceGram(L, battery) {
  const maps = [];
  for (let s = 0; s < L.d; s++) {
    const map = new Map();
    for (const r of battery) {
      const j = L.index.get(key({a: s, b: -1, n: r.n, p: r.p}));
      if (j === undefined || L.partner[j] < 0) throw new RangeError('not completely admissible');
      map.set(resourceKey(L.states[L.partner[j]]), r.amplitude);
    }
    maps.push(map);
  }
  return maps.map(left => maps.map(right => {
    let z = [0, 0];
    for (const [k, a] of left) if (right.has(k)) z = add(z, multiply(conjugate(right.get(k)), a));
    return z; // G[s][t] = <battery_t | battery_s>.
  }));
}

export function robustLaunchWindow({launch, receive, rate, offset, offsetError, latency, gateDuration}) {
  for (const [name, a] of Object.entries({launch, receive, rate, latency}))
    if (!Array.isArray(a) || a.length !== 2 || !a.every(Number.isFinite) || a[0] > a[1]) throw new RangeError(name);
  finite(offset, 'offset'); finite(offsetError, 'offsetError'); finite(gateDuration, 'gateDuration');
  if (launch[0] < 0 || rate[0] <= 0 || offsetError < 0 || latency[0] < 0 || gateDuration < 0)
    throw new RangeError('nonnegative elapsed-time interval and positive clock rate required');
  const low = Math.max(launch[0], (receive[0] - offset + offsetError - latency[0]) / rate[0]);
  const high = Math.min(launch[1], (receive[1] - offset - offsetError - latency[1]) / rate[1] - gateDuration);
  if (![low, high].every(Number.isFinite)) throw new RangeError('window arithmetic overflow');
  return {feasible: low <= high, earliest: low, latest: high};
}

export function gateTimingErrorBound(g, error) {
  finite(g, 'g'); finite(error, 'timing error');
  if (g < 0 || error < 0 || !Number.isFinite(g * error)) throw new RangeError('timing bounds');
  return Math.sin(Math.min(Math.PI / 2, g * error)); // Worst-case trace distance on an admissible occupied input.
}

export function composeChannelErrorBounds(errors) {
  if (!Array.isArray(errors) || !errors.length || errors.some(e => !Number.isFinite(e) || e < 0 || e > 1))
    throw new RangeError('explicit half-diamond bounds in [0,1] required');
  return Math.min(1, errors.reduce((a, b) => a + b, 0));
}

// P7: per-basis classical ledger for a seed crate and the displaced local medium.
// This is not an existence proof for a one-ended coupler or a microscopic model of air.
export function seedExchangeLedger(payload, displaced, resource, {maxEnergy, momentumRadius}) {
  integer(maxEnergy, 'maxEnergy', 0, 1e9); integer(momentumRadius, 'momentumRadius', 0, 1e9);
  for (const c of [payload, displaced]) {
    if (!c || typeof c.id !== 'string' || !c.id.length) throw new TypeError('content identity required');
    integer(c.energyA, 'content energyA', 0, 1e9); integer(c.energyB, 'content energyB', 0, 1e9);
    momentum(c.momentumA, 'content momentumA'); momentum(c.momentumB, 'content momentumB');
  }
  integer(resource.n, 'initial resource energy', 0, maxEnergy); momentum(resource.p, 'initial resource momentum');
  if (resource.p.some(x => Math.abs(x) > momentumRadius) || resource.p.reduce((s, x) => s + Math.abs(x), 0) > resource.n)
    throw new RangeError('initial resource outside ledger');
  const deltaE = payload.energyB + displaced.energyA - payload.energyA - displaced.energyB;
  const deltaP = resource.p.map((_, k) => payload.momentumB[k] + displaced.momentumA[k] - payload.momentumA[k] - displaced.momentumB[k]);
  const after = {n: resource.n - deltaE, p: resource.p.map((x, k) => x - deltaP[k])};
  const reasons = [];
  if (after.n < 0 || after.n > maxEnergy) reasons.push('energy boundary');
  if (after.p.some(x => Math.abs(x) > momentumRadius) || after.p.reduce((s, x) => s + Math.abs(x), 0) > after.n)
    reasons.push('momentum boundary');
  const beforeTotals = [resource.n + payload.energyA + displaced.energyB,
    ...resource.p.map((x, k) => x + payload.momentumA[k] + displaced.momentumB[k])];
  const afterTotals = [after.n + displaced.energyA + payload.energyB,
    ...after.p.map((x, k) => x + displaced.momentumA[k] + payload.momentumB[k])];
  return {admissible: reasons.length === 0, rejectionReasons: reasons,
    proposedResource: after, totalBefore: beforeTotals, totalAfter: afterTotals,
    proposedSourceContent: displaced.id, proposedTargetContent: payload.id,
    contentsPreserved: [payload.id, displaced.id]};
}
