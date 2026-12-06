// Numerical companion to CTH 4.0. Fictional interfaces are not physical evidence.
import { createHash } from 'node:crypto';

function finite(x, name) {
  if (!Number.isFinite(x)) throw new TypeError(`${name} must be finite`);
}
function integer(x, name, minimum = 0) {
  if (!Number.isSafeInteger(x) || x < minimum) throw new TypeError(`${name} must be a safe integer >= ${minimum}`);
}
export function slots({ M0, D, lambda }) {
  integer(M0, 'M0');
  finite(lambda, 'lambda');
  if (lambda <= 0 || !(D >= 0) || Number.isNaN(D)) throw new RangeError('lambda > 0 and D >= 0 required');
  return Math.floor(M0 * 2 ** (-D / lambda));
}
export function capacities(parameters) {
  const { eta } = parameters;
  if (!Number.isFinite(eta) || eta < 0 || eta > 1) throw new RangeError('eta must be in [0,1]');
  const M = slots(parameters);
  return { slots: M, classicalBitsPerRun: eta * M, unassistedQubitsPerRun: Math.max(0, 2 * eta - 1) * M };
}
export function repetitionPacket({ payloadBytes, overheadBytes, repetitions, ...parameters }) {
  integer(payloadBytes, 'payloadBytes', 1);
  integer(overheadBytes, 'overheadBytes');
  integer(repetitions, 'repetitions', 1);
  const { slots: M } = capacities(parameters);
  const bits = 8 * (payloadBytes + overheadBytes);
  const requiredSlots = bits * repetitions;
  integer(requiredSlots, 'requiredSlots', 1);
  // Compute 1 - (1 - eta)^q without erasing very small positive eta by rounding.
  const bitSuccess = -Math.expm1(repetitions * Math.log1p(-parameters.eta));
  const success = parameters.eta === 0 ? 0 : parameters.eta === 1 ? 1 :
    Math.exp(bits * Math.log(bitSuccess));
  return { bits, requiredSlots, slotsPerRun: M, reachable: M > 0,
    requiredRuns: M > 0 ? Math.ceil(requiredSlots / M) : null,
    packetSuccessProbability: M > 0 ? success : 0 };
}
export function seededRandom(seed) {
  integer(seed, 'seed');
  let state = seed >>> 0;
  const uniform = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) + 0.5) / 4294967296;
  const normal = () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
  return { uniform, normal };
}
export function erasureTrial(parameters, random) {
  const { slots: M } = capacities(parameters);
  let successes = 0;
  for (let i = 0; i < M; i++) successes += random() < parameters.eta ? 1 : 0;
  return successes;
}

// Transparent fixed byte-delta codec, not semantic similarity or Kolmogorov complexity.
// Empty delta means identity. Nonempty: gamma(prefix+1), gamma(suffix+1),
// gamma(literal-byte-count+1), then exact literal bytes. Length is supplied by framing.
const MAX_BYTES = 65536;
function bytes(value) {
  if (!(value instanceof Uint8Array) || value.length > MAX_BYTES) throw new TypeError('record must be Uint8Array <= 65536 bytes');
  return value;
}
function gamma(value) {
  integer(value, 'gamma', 1);
  const binary = value.toString(2);
  return '0'.repeat(binary.length - 1) + binary;
}
export function encodeDelta(reference, target) {
  bytes(reference); bytes(target);
  let prefix = 0;
  while (prefix < reference.length && prefix < target.length && reference[prefix] === target[prefix]) prefix++;
  if (prefix === reference.length && prefix === target.length) return '';
  let suffix = 0;
  while (suffix < reference.length - prefix && suffix < target.length - prefix &&
    reference[reference.length - suffix - 1] === target[target.length - suffix - 1]) suffix++;
  const literals = target.slice(prefix, target.length - suffix);
  return gamma(prefix + 1) + gamma(suffix + 1) + gamma(literals.length + 1) +
    Array.from(literals, byte => byte.toString(2).padStart(8, '0')).join('');
}
export function decodeDelta(reference, code) {
  bytes(reference);
  if (typeof code !== 'string' || !/^[01]*$/.test(code) || code.length > MAX_BYTES * 8 + 200) throw new TypeError('invalid delta bitstream');
  if (code.length === 0) return Uint8Array.from(reference);
  let position = 0;
  function readGamma() {
    let zeros = 0;
    while (code[position] === '0') { zeros++; position++; if (zeros > 16) throw new RangeError('gamma exceeds record limit'); }
    const length = zeros + 1;
    if (code[position] !== '1' || position + length > code.length) throw new RangeError('truncated gamma');
    const value = Number.parseInt(code.slice(position, position + length), 2);
    position += length;
    return value;
  }
  const prefix = readGamma() - 1, suffix = readGamma() - 1, count = readGamma() - 1;
  if (prefix + suffix > reference.length || prefix + suffix + count > MAX_BYTES || code.length - position !== 8 * count)
    throw new RangeError('delta lengths do not match frame/reference');
  const result = new Uint8Array(prefix + count + suffix);
  result.set(reference.slice(0, prefix));
  for (let i = 0; i < count; i++) result[prefix + i] = Number.parseInt(code.slice(position + 8 * i, position + 8 * i + 8), 2);
  result.set(reference.slice(reference.length - suffix), prefix + count);
  return result;
}
export const recordHash = record => createHash('sha256').update(bytes(record)).digest('hex');
export function boundDelta(reference, target) {
  return { codec: 'cth-byte-delta-v1', referenceHash: recordHash(reference), targetHash: recordHash(target), code: encodeDelta(reference, target) };
}
export function decodeBoundDelta(reference, envelope) {
  if (envelope.codec !== 'cth-byte-delta-v1' || recordHash(reference) !== envelope.referenceHash) throw new Error('codec/reference epoch mismatch');
  const result = decodeDelta(reference, envelope.code);
  if (recordHash(result) !== envelope.targetHash) throw new Error('target record mismatch');
  return result;
}

// All caller-specified ordinary causal edges must be included as well as messages.
// This finite graph check is not a proof that unlisted spacetime events are acausal.
export function validateEvents(events, edges) {
  const nodes = new Map();
  for (const event of events) {
    if (nodes.has(event.id)) throw new Error('duplicate event id');
    integer(event.order, 'event order');
    nodes.set(event.id, event);
  }
  for (const [from, to] of edges) {
    if (!nodes.has(from) || !nodes.has(to)) throw new Error('edge endpoint missing');
    if (nodes.get(from).order >= nodes.get(to).order) throw new Error(`non-increasing causal edge ${from} -> ${to}`);
  }
  return true;
}

const dot = (a, b) => {
  const result = a.reduce((sum, value, i) => sum + value * b[i], 0);
  if (!Number.isFinite(result)) throw new RangeError('GLS arithmetic outside supported finite range');
  return result;
};
function whiten(column, sigma, rho) {
  const result = [column[0] / sigma];
  const innovation = sigma * Math.sqrt(1 - rho * rho);
  for (let i = 1; i < column.length; i++) result.push((column[i] - rho * column[i - 1]) / innovation);
  return result;
}
// Known stationary AR(1) covariance; two-pass modified Gram-Schmidt after whitening.
// sigma is stationary marginal SD, not innovation SD. No unknown covariance fitted.
export function glsAR1(y, columns, { sigma, rho }) {
  if (!(sigma > 0) || !Number.isFinite(sigma) || !Number.isFinite(rho) || Math.abs(rho) >= 1) throw new RangeError('sigma > 0 and |rho| < 1 required');
  if (!Array.isArray(y) || y.length < 2 || !Array.isArray(columns) || columns.length < 1 || columns.length > y.length) throw new RangeError('invalid design shape');
  for (const column of [y, ...columns]) {
    if (column.length !== y.length || !column.every(Number.isFinite)) throw new RangeError('invalid design values');
  }
  const whiteY = whiten(y, sigma, rho), whiteColumns = columns.map(column => whiten(column, sigma, rho));
  if (![whiteY, ...whiteColumns].every(column => column.every(Number.isFinite))) throw new RangeError('GLS whitening outside supported finite range');
  const p = columns.length, Q = [], R = Array.from({ length: p }, () => Array(p).fill(0));
  for (let j = 0; j < p; j++) {
    const v = [...whiteColumns[j]], initialNorm = Math.sqrt(dot(v, v));
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < j; k++) {
      const projection = dot(Q[k], v); R[k][j] += projection;
      for (let i = 0; i < v.length; i++) v[i] -= projection * Q[k][i];
    }
    R[j][j] = Math.sqrt(dot(v, v));
    if (initialNorm === 0 || R[j][j] <= initialNorm * 1e-10) throw new RangeError('unidentifiable target/design rank deficient');
    Q.push(v.map(value => value / R[j][j]));
  }
  function solve(rhs) {
    const result = Array(p).fill(0);
    for (let i = p - 1; i >= 0; i--) {
      let remainder = rhs[i];
      for (let j = i + 1; j < p; j++) remainder -= R[i][j] * result[j];
      result[i] = remainder / R[i][i];
      if (!Number.isFinite(result[i])) throw new RangeError('GLS solution outside supported finite range');
    }
    return result;
  }
  const coefficients = solve(Q.map(q => dot(q, whiteY)));
  const inverseColumns = Array.from({ length: p }, (_, j) => solve(Array.from({ length: p }, (_, k) => j === k ? 1 : 0)));
  const covariance = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => inverseColumns.reduce((sum, c) => sum + c[i] * c[j], 0)));
  if (!covariance.every(row => row.every(Number.isFinite))) throw new RangeError('GLS covariance outside supported finite range');
  return { coefficients, standardErrors: covariance.map((row, i) => Math.sqrt(row[i])), covariance };
}
export function ar1MeanVariance(N, rho, sigma = 1) {
  integer(N, 'N', 1);
  if (!Number.isFinite(rho) || Math.abs(rho) >= 1 || !(sigma > 0) || !Number.isFinite(sigma)) throw new RangeError('invalid AR1 parameters');
  // Stationary initial state plus independent innovations: a sum of squares.
  // The direct covariance sum can cancel to a negative number as rho approaches -1.
  let response = 1, innovationSquares = 0;
  for (let k = 1; k < N; k++) { innovationSquares += response * response; response = 1 + rho * response; }
  const numerator = response * response + (1 - rho) * (1 + rho) * innovationSquares;
  return sigma * sigma * numerator / (N * N);
}
export function binaryEntropy(p) {
  if (!Number.isFinite(p) || p < 0 || p > 1) throw new RangeError('probability out of range');
  return p === 0 || p === 1 ? 0 : -p * Math.log(p) - (1 - p) * Math.log1p(-p);
}
export function thermalSwap(x) {
  if (!Number.isFinite(x) || x <= 0 || x > 50) throw new RangeError('require 0 < E/kBT <= 50');
  const r = 1 / (1 + Math.exp(x));
  const entropyReduction = Math.LN2 - binaryEntropy(r), heatOverKT = x * (0.5 - r);
  const relativeEntropy = -Math.LN2 - 0.5 * (Math.log(r) + Math.log1p(-r));
  return { x, finalError: r, entropyReduction, heatOverKT, relativeEntropy, residual: heatOverKT - entropyReduction - relativeEntropy };
}

export function berryPhase(theta, N, { direction = 1, gauge = () => 0 } = {}) {
  if (!Number.isFinite(theta) || theta < 0 || theta > Math.PI) throw new RangeError('theta must be in [0, pi]');
  integer(N, 'N', 3);
  if (direction !== 1 && direction !== -1) throw new RangeError('direction must be +1 or -1');
  const a = Math.cos(theta / 2) ** 2, b = Math.sin(theta / 2) ** 2;
  const phases = Array.from({ length: N }, (_, i) => direction * 2 * Math.PI * i / N);
  const gauges = phases.map((phase, i) => gauge(phase, i));
  if (!gauges.every(Number.isFinite)) throw new RangeError('gauge must be finite');
  let argument = 0;
  for (let j = 0; j < N; j++) {
    const next = (j + 1) % N, delta = phases[next] - phases[j], chi = gauges[next] - gauges[j];
    const real = a + b * Math.cos(delta), imaginary = b * Math.sin(delta);
    if (Math.hypot(real, imaginary) < 1e-14) throw new RangeError('undefined phase at orthogonal adjacent states');
    argument += Math.atan2(real * Math.sin(chi) + imaginary * Math.cos(chi), real * Math.cos(chi) - imaginary * Math.sin(chi));
  }
  const phase = -argument;
  return Math.atan2(Math.sin(phase), Math.cos(phase));
}

/** P5 toy only: a finite energy ledger for an expressly fictional coupling.
 * Basis |a,b,n>, a,b in {0,1}, n in a finite battery ladder. Occupation energy
 * gaps use the ladder spacing as unit. Pair |1,0,n> with |0,1,n+EA-EB> only
 * when both states exist; unmatched states are unchanged. This is NOT a
 * model of momentum, gravitation, a whole material object or human travel.
 * Standard energy-conserving exchange is credited in matter-ledger.md.
 */
export function matterLedgerUnitary({ energyA = 2, energyB = 3, batteryLevels = 5, angle = Math.PI / 2 } = {}) {
  if (![energyA, energyB].every(x => Number.isSafeInteger(x) && x >= 0 && x <= 1e6)
      || !Number.isInteger(batteryLevels) || batteryLevels < 1 || batteryLevels > 64
      || !Number.isFinite(angle) || Math.abs(angle) > 1e6) throw new Error('invalid finite matter ledger parameters');
  const basis = [];
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let n = 0; n < batteryLevels; n++) {
    basis.push({ a, b, battery: n, particles: a + b, energy: a * energyA + b * energyB + n });
  }
  const size = basis.length;
  const matrix = Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, column) => [Number(row === column), 0]));
  const index = (a, b, n) => (2 * a + b) * batteryLevels + n;
  const pairs = [], c = Math.cos(angle), s = Math.sin(angle);
  for (let n = 0; n < batteryLevels; n++) {
    const m = n + energyA - energyB;
    if (m < 0 || m >= batteryLevels) continue;
    const left = index(1, 0, n), right = index(0, 1, m);
    pairs.push([left, right]);
    matrix[left][left] = [c, 0]; matrix[right][right] = [c, 0];
    matrix[left][right] = [0, -s]; matrix[right][left] = [0, -s];
  }
  return { basis, matrix, pairs, energyA, energyB, batteryLevels, angle };
}
