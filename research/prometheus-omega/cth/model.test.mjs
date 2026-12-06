import test from 'node:test';
import assert from 'node:assert/strict';
import { slots, capacities, repetitionPacket, seededRandom, erasureTrial, encodeDelta, decodeDelta, boundDelta, decodeBoundDelta, validateEvents, glsAR1, ar1MeanVariance, thermalSwap, berryPhase, matterLedgerUnitary } from './model.mjs';
const near = (a, b, tolerance = 1e-11) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);
const bytes = value => new TextEncoder().encode(value);

test('P5 finite ledger is unitary and conserves every energy and number eigenspace', () => {
  for (const angle of [0, 0.37, Math.PI / 2]) {
    const { basis, matrix: U } = matterLedgerUnitary({ angle });
    for (let i = 0; i < basis.length; i++) for (let j = 0; j < basis.length; j++) {
      let real = 0, imaginary = 0;
      for (let k = 0; k < basis.length; k++) {
        const [a,b] = U[k][i], [c,d] = U[k][j];
        real += a*c + b*d; imaginary += a*d - b*c;
      }
      near(real, Number(i === j)); near(imaginary, 0);
      const amplitude = Math.hypot(...U[i][j]);
      near(amplitude * (basis[i].energy - basis[j].energy), 0);
      near(amplitude * (basis[i].particles - basis[j].particles), 0);
    }
  }
});
test('P5 transfer debits the finite battery, blocks unavailable levels and leaves vacuum empty', () => {
  const { basis, matrix: U } = matterLedgerUnitary();
  const at = (a,b,n) => basis.findIndex(v => v.a===a && v.b===b && v.battery===n);
  near(U[at(0,1,1)][at(1,0,2)][1], -1);
  near(U[at(1,0,2)][at(1,0,2)][0], 0);
  assert.deepEqual(U[at(1,0,0)][at(1,0,0)], [1,0]);
  assert.deepEqual(U[at(0,1,4)][at(0,1,4)], [1,0]);
  for(let n=0;n<5;n++) assert.deepEqual(U[at(0,0,n)][at(0,0,n)], [1,0]);
  const reverse = matterLedgerUnitary({ angle: -Math.PI / 2 }).matrix;
  near(reverse[at(1,0,2)][at(0,1,1)][1], 1);
});
test('P5 partial transfer has an explicit outcome distribution without clipping energy deficits', () => {
  const angle = 0.37, { basis, matrix: U } = matterLedgerUnitary({ angle });
  const source = basis.findIndex(v => v.a===1 && v.b===0 && v.battery===2);
  const probability = U.map(row => row[source][0]**2 + row[source][1]**2);
  const expectation = field => probability.reduce((sum,p,i) => sum + p*basis[i][field], 0);
  near(expectation('b'), Math.sin(angle)**2);
  near(expectation('battery'), 2-Math.sin(angle)**2);
  near(expectation('energy'), 4); near(expectation('particles'), 1);
  assert.throws(() => matterLedgerUnitary({ energyA: 0.5 }));
  assert.throws(() => matterLedgerUnitary({ batteryLevels: 0 }));
  assert.throws(() => matterLedgerUnitary({ angle: Infinity }));
});

test('P4 floor horizon is a hard zero; waiting cannot recover a forbidden slot', () => {
  assert.equal(slots({ M0: 64, D: 600, lambda: 100 }), 1);
  assert.equal(slots({ M0: 64, D: 601, lambda: 100 }), 0);
  assert.equal(slots({ M0: 64, D: Infinity, lambda: 100 }), 0);
  const rng = seededRandom(20261205);
  for (let i = 0; i < 1000; i++) assert.equal(erasureTrial({ M0: 64, D: 601, lambda: 100, eta: 0.8 }, rng.uniform), 0);
});
test('P4 validates units represented by ranges and integer slots', () => {
  for (const parameters of [{ M0: 2.5, D: 0, lambda: 100 }, { M0: 64, D: -1, lambda: 100 }, { M0: 64, D: 1, lambda: 0 }]) assert.throws(() => slots(parameters));
  assert.throws(() => capacities({ M0: 64, D: 0, lambda: 100, eta: 1.1 }));
  assert.equal(slots({ M0: 0, D: 0, lambda: 100 }), 0);
});
test('P4 rates use eta exactly once and unassisted quantum threshold', () => {
  near(capacities({ M0: 100, D: 0, lambda: 100, eta: 0.8 }).classicalBitsPerRun, 80);
  near(capacities({ M0: 100, D: 0, lambda: 100, eta: 0.8 }).unassistedQubitsPerRun, 60);
  assert.equal(capacities({ M0: 100, D: 0, lambda: 100, eta: 0.5 }).unassistedQubitsPerRun, 0);
});
test('finite packet accounts for payload, overhead, coding, and impossible links', () => {
  const packet = repetitionPacket({ payloadBytes: 16, overheadBytes: 8, repetitions: 8, M0: 2048, D: 800, lambda: 100, eta: 0.8 });
  assert.equal(packet.bits, 192); assert.equal(packet.requiredSlots, 1536); assert.equal(packet.requiredRuns, 192);
  near(packet.packetSuccessProbability, (1 - 0.2 ** 8) ** 192);
  const blocked = repetitionPacket({ payloadBytes: 1, overheadBytes: 0, repetitions: 2, M0: 64, D: 601, lambda: 100, eta: 1 });
  assert.equal(blocked.reachable, false); assert.equal(blocked.requiredRuns, null); assert.equal(blocked.packetSuccessProbability, 0);
});
test('tiny positive eta retains a representable whole-packet probability', () => {
  const packet = repetitionPacket({ payloadBytes: 1, overheadBytes: 0, repetitions: 1, M0: 8, D: 0, lambda: 100, eta: 1e-18 });
  assert.ok(packet.packetSuccessProbability > 0);
  assert.ok(Math.abs(packet.packetSuccessProbability / 1e-144 - 1) < 1e-12);
});
test('P3 identity, Unicode, insertion, deletion, empty and binary round trips', () => {
  const cases = [[bytes(''), bytes('')], [bytes(''), bytes('新纪录')], [bytes('abc'), bytes('')], [bytes('abcdef'), bytes('ab不同ef')], [Uint8Array.from([0, 255, 4]), Uint8Array.from([0, 2, 255, 4])]];
  for (const [a, b] of cases) assert.deepEqual(decodeDelta(a, encodeDelta(a, b)), b);
  assert.equal(encodeDelta(bytes('同一份'), bytes('同一份')), '');
});
test('P3 distance is directed, not a metric', () => {
  const a = bytes('A'), b = bytes('A' + 'X'.repeat(100));
  assert.ok(encodeDelta(a, b).length > 800);
  assert.ok(encodeDelta(b, a).length < 10);
});
test('P3 malformed or mismatched frames rejected rather than decoded as evidence', () => {
  assert.throws(() => decodeDelta(bytes('abc'), '000'));
  assert.throws(() => decodeDelta(bytes('abc'), 'bad'));
  assert.throws(() => decodeDelta(bytes('abc'), encodeDelta(bytes('abc'), bytes('abcd')) + '1'));
  const envelope = boundDelta(bytes('epoch one'), bytes('next'));
  assert.deepEqual(decodeBoundDelta(bytes('epoch one'), envelope), bytes('next'));
  assert.throws(() => decodeBoundDelta(bytes('epoch two'), envelope));
  assert.throws(() => decodeBoundDelta(bytes('epoch one'), { ...envelope, targetHash: '0'.repeat(64) }));
});
test('P3 property: deterministic random binary round trips', () => {
  const rng = seededRandom(39);
  for (let i = 0; i < 200; i++) {
    const a = Uint8Array.from({ length: Math.floor(rng.uniform() * 80) }, () => Math.floor(rng.uniform() * 256));
    const b = Uint8Array.from({ length: Math.floor(rng.uniform() * 80) }, () => Math.floor(rng.uniform() * 256));
    assert.deepEqual(decodeDelta(a, encodeDelta(a, b)), b);
  }
});
test('P1 different local calendars are allowed while operation order increases', () => {
  assert.equal(validateEvents([{ id: 'a', world: 'M', calendar: 2035, order: 0 }, { id: 'b', world: 'B', calendar: 1070, order: 1 }], [['a', 'b']]), true);
});
test('P1 include local worldline: communication-only check can miss a causal return', () => {
  const events = [{ id: 'A_late', order: 1 }, { id: 'B_early', order: 2 }, { id: 'B_late', order: 3 }, { id: 'A_early', order: 4 }];
  assert.equal(validateEvents(events, [['A_late', 'B_early'], ['B_early', 'B_late'], ['B_late', 'A_early']]), true);
  assert.throws(() => validateEvents(events, [['A_late', 'B_early'], ['B_early', 'B_late'], ['B_late', 'A_early'], ['A_early', 'A_late']]));
  assert.throws(() => validateEvents(events, [['missing', 'A_early']]));
});
test('GLS recovers an identifiable noiseless signal with correlated covariance', () => {
  const t = Array.from({ length: 60 }, (_, i) => i / 59), one = t.map(() => 1), s = t.map((_, i) => i % 2 ? 1 : -1);
  const y = t.map((v, i) => 2 + 3 * v + 0.7 * s[i]);
  const fit = glsAR1(y, [one, t, s], { sigma: 0.4, rho: 0.9 });
  for (const [actual, expected] of fit.coefficients.map((v, i) => [v, [2, 3, 0.7][i]])) near(actual, expected);
  assert.ok(fit.standardErrors.every(v => v > 0));
});
test('GLS rejects template indistinguishable from drift instead of declaring discovery', () => {
  const t = Array.from({ length: 30 }, (_, i) => i), one = t.map(() => 1);
  assert.throws(() => glsAR1(t, [one, t, t], { sigma: 1, rho: 0.9 }), /unidentifiable/);
});
test('GLS near-confounding increases uncertainty rather than changing truth', () => {
  const t = Array.from({ length: 60 }, (_, i) => i / 59), one = t.map(() => 1), a = t.map((_, i) => i % 2 ? 1 : -1);
  const weak = t.map((v, i) => v + 0.001 * a[i]);
  const separate = glsAR1(one, [one, t, a], { sigma: 1, rho: 0 });
  const confounded = glsAR1(one, [one, t, weak], { sigma: 1, rho: 0 });
  near(confounded.standardErrors[2] / separate.standardErrors[2], 1000, 1e-7);
});
test('GLS rejects arithmetic overflow instead of returning an infinite estimate', () => {
  assert.throws(() => glsAR1(Array(4).fill(1e308), [Array(4).fill(1)], { sigma: 1, rho: 0 }), /finite range/);
  assert.throws(() => glsAR1(Array(4).fill(1), [Array(4).fill(1)], { sigma: 1e-320, rho: 0 }), /finite range/);
});
test('AR1 mean includes stationary initialization and finite-size correction', () => {
  near(ar1MeanVariance(600, 0), 1 / 600);
  near(ar1MeanVariance(2, 0.9), 0.95);
  assert.ok(ar1MeanVariance(600, 0.9) > 18 / 600);
  assert.throws(() => ar1MeanVariance(600, 1));
});
test('AR1 near minus one retains nonnegative variance and agrees with N=2 identity', () => {
  const rho = -1 + Number.EPSILON;
  assert.ok(ar1MeanVariance(600, rho) > 0);
  assert.ok(Math.abs(ar1MeanVariance(2, rho) / ((1 + rho) / 2) - 1) < 1e-12);
  for (const rho of [-0.9, -0.5, 0.5, 0.9]) {
    const N = 17;
    let covarianceSum = N;
    for (let k = 1; k < N; k++) covarianceSum += 2 * (N - k) * rho ** k;
    near(ar1MeanVariance(N, rho), covarianceSum / (N * N));
  }
});
test('finite thermal reservoir satisfies entropy/heat equality but not perfect reset', () => {
  for (const x of [0.001, 0.1, 1, 5, 20, 50]) {
    const result = thermalSwap(x);
    near(result.residual, 0, 1e-13);
    assert.ok(result.finalError > 0);
    assert.ok(result.heatOverKT >= result.entropyReduction - 1e-13);
  }
});
test('a correlated classical record can reset one bit while retaining global information', () => {
  const states = [[0, 0], [1, 1]], after = states.map(([s, m]) => [s ^ m, m]);
  assert.deepEqual(after, [[0, 0], [0, 1]]);
  assert.deepEqual(after.map(([s, m]) => [s ^ m, m]), states);
  assert.equal(new Set(after.map(JSON.stringify)).size, 2);
});
test('Berry loop phase is locally gauge invariant modulo 2pi and changes sign on reversal', () => {
  const original = berryPhase(Math.PI / 3, 256);
  near(berryPhase(Math.PI / 3, 256, { gauge: (phi, i) => 9 * Math.sin(phi) + i * 0.7 }), original, 1e-12);
  near(berryPhase(Math.PI / 3, 256, { direction: -1 }), -original, 1e-12);
});
test('Berry discretization converges quadratically without making cross-domain claims', () => {
  const errors = [16, 64, 256, 1024].map(N => Math.abs(berryPhase(Math.PI / 3, N) + Math.PI / 2));
  for (let i = 1; i < errors.length; i++) assert.ok(errors[i - 1] / errors[i] > 15.9 && errors[i - 1] / errors[i] < 16.2);
});
