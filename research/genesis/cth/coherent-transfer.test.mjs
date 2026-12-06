import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeLedger, key, conserved, zeros, norm, evolve, uniformBattery, prepareInput,
  reducedPortReference, fidelityPure, translatedResourceGram, robustLaunchWindow,
  gateTimingErrorBound, composeChannelErrorBounds, seedExchangeLedger} from './coherent-transfer.mjs';
import {ledger as oldLedger, evolve as oldEvolve} from '../../prometheus-omega/cth/matter-momentum.mjs';

const near = (a, b, eps = 3e-12) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const q = 1 / Math.sqrt(2);
const bell = [[[q, 0], [0, 0]], [[0, 0], [q, 0]]];
const bellTarget = [[0, 0], [q, 0], [0, 0], [0, 0], [0, 0], [q, 0]];
const simple = (energyB = [3, 5], maxEnergy = 8) => makeLedger({energyA: [2, 4], energyB, maxEnergy});
const basis = (L, s) => {
  const v = zeros(L.states.length), j = L.index.get(key(s));
  assert.notEqual(j, undefined); v[j] = [1, 0]; return v;
};
const probability = (L, v, predicate) => v.reduce((sum, [r, i], j) => sum + (predicate(L.states[j % L.states.length]) ? r * r + i * i : 0), 0);
const stateFidelity = (a, b) => {
  let re = 0, im = 0;
  for (let j = 0; j < a.length; j++) {
    re += a[j][0] * b[j][0] + a[j][1] * b[j][1];
    im += a[j][0] * b[j][1] - a[j][1] * b[j][0];
  }
  return re * re + im * im;
};

test('the accepted XH02 single-occupation model is an exact restriction of the new model', () => {
  const old = oldLedger(), L = makeLedger({energyA: [2, 2], energyB: [3, 3], maxEnergy: 4, momentumRadius: 2,
    momentumB: [[1, 0, 0], [1, 0, 0]]});
  const correspondence = old.states.map(s => L.index.get(key({a: s.side === 'A' ? s.label : -1,
    b: s.side === 'B' ? s.label : -1, n: s.n, p: s.p})));
  const oldInput = old.states.map((_, j) => [Math.sin(j * .31), Math.cos(j * .71)]), input = zeros(L.states.length);
  correspondence.forEach((j, k) => {input[j] = oldInput[k];});
  const a = oldEvolve(old, oldInput, .835), b = evolve(L, input, .835);
  correspondence.forEach((j, k) => {near(a[k][0], b[j][0], 0); near(a[k][1], b[j][1], 0);});
});

test('all sectors: reciprocal pairing preserves total energy, three momenta and occupation', () => {
  const L = makeLedger({energyA: [2, 4], energyB: [3, 6], maxEnergy: 4, momentumRadius: 1,
    momentumA: [[0, 0, 0], [0, 1, 0]], momentumB: [[1, 0, 0], [0, 1, 1]]});
  let pairs = 0;
  for (let j = 0; j < L.states.length; j++) {
    const k = L.partner[j]; if (k < 0) continue;
    assert.equal(L.partner[k], j); assert.notEqual(k, j);
    assert.deepEqual(conserved(L, L.states[j]), conserved(L, L.states[k])); pairs++;
  }
  assert.ok(pairs > 0);
});

test('an arbitrary entangled vector retains norm and reverses, including resource edges', () => {
  const L = simple(), raw = Array.from({length: L.states.length * 3}, (_, j) => [Math.sin(j * .713), Math.cos(j * .231)]);
  const scale = Math.sqrt(norm(raw)), input = raw.map(z => z.map(x => x / scale));
  const out = evolve(L, input, .739, 3), back = evolve(L, out, -.739, 3);
  near(norm(out), 1); near(stateFidelity(input, back), 1);
});

test('a common resource shift transports external entanglement and empties the sender', () => {
  const L = simple(), input = prepareInput(L, bell, uniformBattery(3, 1)), out = evolve(L, input, Math.PI / 2, 2);
  near(fidelityPure(reducedPortReference(L, out, 2), bellTarget), 1);
  near(probability(L, out, s => s.a === -1 && s.b >= 0), 1);
  near(translatedResourceGram(L, uniformBattery(3, 1))[0][1][0], 1);
});

test('basis-state success can coexist with total loss of Bell coherence', () => {
  const L = simple([3, 6]);
  for (let label = 0; label < 2; label++) {
    const coeff = [[[Number(label === 0), 0], [Number(label === 1), 0]]];
    const out = evolve(L, prepareInput(L, coeff, uniformBattery(3, 1)), Math.PI / 2);
    near(probability(L, out, s => s.a === -1 && s.b === label), 1);
  }
  const out = evolve(L, prepareInput(L, bell, uniformBattery(3, 1)), Math.PI / 2, 2);
  near(fidelityPure(reducedPortReference(L, out, 2), bellTarget), .5);
  near(translatedResourceGram(L, uniformBattery(3, 1))[0][1][0], 0);
});

test('finite coherent resources give the predicted nonzero dephasing for every tested width', () => {
  for (const width of [1, 2, 3, 8, 16, 64]) {
    const L = simple([3, 6], width + 3), battery = uniformBattery(3, width);
    const out = evolve(L, prepareInput(L, bell, battery), Math.PI / 2, 2);
    near(translatedResourceGram(L, battery)[0][1][0], 1 - 1 / width);
    near(fidelityPure(reducedPortReference(L, out, 2), bellTarget), 1 - 1 / (2 * width));
  }
});

test('the resource Gram factor includes its complex phase, not just magnitude', () => {
  const L = simple([3, 6]), battery = [{n: 3, p: [0, 0, 0], amplitude: [q, 0]}, {n: 4, p: [0, 0, 0], amplitude: [0, q]}];
  const gram = translatedResourceGram(L, battery), out = evolve(L, prepareInput(L, bell, battery), Math.PI / 2, 2);
  near(gram[0][1][0], 0); near(gram[0][1][1], -.5);
  const rho = reducedPortReference(L, out, 2);
  near(rho[1][5][0], 0); near(rho[1][5][1], -.25);
});

test('momentum resources can reveal an internal label even with equal energy offsets', () => {
  const L = makeLedger({energyA: [2, 4], energyB: [3, 5], maxEnergy: 4, momentumRadius: 1,
    momentumB: [[0, 0, 0], [1, 0, 0]]});
  const out = evolve(L, prepareInput(L, bell, uniformBattery(3, 1)), Math.PI / 2, 2);
  near(fidelityPure(reducedPortReference(L, out, 2), bellTarget), .5);
});

test('a partially inadmissible code is not rescued by clipping or conditional accounting', () => {
  const L = simple([3, 6]), battery = uniformBattery(1, 1);
  const out = evolve(L, prepareInput(L, bell, battery), Math.PI / 2, 2);
  near(probability(L, out, s => s.b >= 0), .5);
  assert.throws(() => translatedResourceGram(L, battery), /not completely admissible/);
});

test('vacuum and occupied receiver sectors stay unchanged', () => {
  const L = simple();
  for (const s of [{a: -1, b: -1, n: 3, p: [0, 0, 0]}, {a: 0, b: 1, n: 3, p: [0, 0, 0]}]) {
    const v = basis(L, s); assert.deepEqual(evolve(L, v, Math.PI / 2), v);
  }
});

test('a return transports the changed state; it does not erase the visit', () => {
  const L = simple(), plus = [[[q, 0], [q, 0]]], minus = [[[q, 0], [-q, 0]]];
  const input = prepareInput(L, plus, uniformBattery(3, 1));
  const out = evolve(L, input, Math.PI / 2);
  const afterVisit = out.map((z, j) => L.states[j].b === 1 ? z.map(x => -x) : [...z]);
  const returned = evolve(L, afterVisit, -Math.PI / 2);
  near(stateFidelity(returned, prepareInput(L, minus, uniformBattery(3, 1))), 1);
  near(stateFidelity(returned, input), 0);
});

test('same-sign double swap differs from inverse on coherence between occupation sectors', () => {
  const L = simple(), v = zeros(L.states.length);
  v[L.index.get(key({a: -1, b: -1, n: 3, p: [0, 0, 0]}))] = [q, 0];
  v[L.index.get(key({a: 0, b: -1, n: 3, p: [0, 0, 0]}))] = [q, 0];
  const out = evolve(L, v, Math.PI / 2);
  near(stateFidelity(v, evolve(L, out, Math.PI / 2)), 0);
  near(stateFidelity(v, evolve(L, out, -Math.PI / 2)), 1);
});

test('bounded pulse timing controls trace distance and does not imply zero error', () => {
  const L = simple(), input = prepareInput(L, bell, uniformBattery(3, 1));
  const ideal = evolve(L, input, Math.PI / 2, 2);
  for (const delta of [.001, .01, .1, .4]) {
    const out = evolve(L, input, Math.PI / 2 + delta, 2);
    near(Math.sqrt(Math.max(0, 1 - stateFidelity(ideal, out))), gateTimingErrorBound(1, delta), 5e-10);
  }
  near(gateTimingErrorBound(1, 5), 1);
});

test('the robust launch window protects the entire pulse at every interval corner', () => {
  const spec = {launch: [0, 100], receive: [40, 70], rate: [.99, 1.01], offset: 10, offsetError: 2, latency: [1, 3], gateDuration: 2};
  const w = robustLaunchWindow(spec); assert.equal(w.feasible, true);
  near(w.earliest, 31 / .99); near(w.latest, 55 / 1.01 - 2);
  for (const t of [w.earliest, (w.earliest + w.latest) / 2, w.latest])
    for (const rate of spec.rate) for (const error of [-2, 2]) for (const latency of spec.latency) {
      assert.ok(rate * t + 10 + error + latency >= 40 - 1e-10);
      assert.ok(rate * (t + 2) + 10 + error + latency <= 70 + 1e-10);
    }
  assert.ok(w.latest < 55); // A nominal-clock-only proposal at 55 would be accepted incorrectly.
  assert.equal(robustLaunchWindow({...spec, offsetError: 30}).feasible, false);
});

test('channel-error composition uses a worst-case sum rather than assuming independent errors', () => {
  const L = simple(), input = prepareInput(L, [[[q, 0], [q, 0]]], uniformBattery(3, 1));
  const actual = evolve(L, input, .06); // Three coherent .02-radian errors accumulate in phase.
  const traceDistance = Math.sqrt(Math.max(0, 1 - stateFidelity(input, actual)));
  const bound = composeChannelErrorBounds([Math.sin(.02), Math.sin(.02), Math.sin(.02)]);
  assert.ok(traceDistance <= bound + 1e-12);
  assert.ok(traceDistance > Math.sqrt(3) * Math.sin(.02));
  near(composeChannelErrorBounds([.7, .8]), 1);
});

test('nonfinite states, unsafe sizes and malformed physical parameters are rejected', () => {
  const L = simple(), v = basis(L, {a: 0, b: -1, n: 3, p: [0, 0, 0]});
  assert.throws(() => evolve(L, v, Infinity));
  v[0] = [NaN, 0]; assert.throws(() => evolve(L, v, 0));
  assert.throws(() => makeLedger({energyA: [1], energyB: [2], maxEnergy: 4097}));
  assert.throws(() => makeLedger({energyA: [1], energyB: [2], momentumA: []}));
  assert.throws(() => composeChannelErrorBounds([NaN]));
  assert.throws(() => robustLaunchWindow({launch: [-1, 2], receive: [0, 2], rate: [1, 1], offset: 0, offsetError: 0, latency: [0, 0], gateDuration: 0}));
  assert.throws(() => prepareInput(L, [[[1, 0], [0, 0]]], [...uniformBattery(3, 1), ...uniformBattery(3, 1)]), /duplicate/);
});

test('bounded local models cannot expand into unbounded reference tensors or density matrices', () => {
  const tall = makeLedger({energyA: [0, 0], energyB: [0, 0], maxEnergy: 4096});
  const rows = Array.from({length: 128}, () => [[1, 0], [0, 0]]);
  assert.throws(() => prepareInput(tall, rows, uniformBattery(0, 1)), /reference tensor allocation budget/);
  const wide = makeLedger({energyA: Array(64).fill(0), energyB: Array(64).fill(0), maxEnergy: 0});
  // Refuse before inspecting or allocating a massive vector or dense output.
  assert.throws(() => reducedPortReference(wide, [], 128), /density matrix allocation budget/);
});

const crate = {id: 'sealed-seed-crate', energyA: 4, energyB: 7, momentumA: [0, 0, 0], momentumB: [1, 0, 0]};
const air = {id: 'bounded-displaced-medium', energyA: 1, energyB: 2, momentumA: [0, 1, 0], momentumB: [0, 1, 0]};
test('P7 branch ledger includes the displaced medium and debits both energy and momentum', () => {
  const r = seedExchangeLedger(crate, air, {n: 5, p: [0, 0, 0]}, {maxEnergy: 8, momentumRadius: 2});
  assert.equal(r.admissible, true); assert.deepEqual(r.proposedResource, {n: 3, p: [-1, 0, 0]});
  assert.deepEqual(r.totalBefore, [11, 0, 1, 0]); assert.deepEqual(r.totalAfter, r.totalBefore);
  assert.equal(r.proposedSourceContent, air.id); assert.equal(r.proposedTargetContent, crate.id);
  assert.deepEqual(r.contentsPreserved, [crate.id, air.id]);
});

test('P7 energy-short and momentum-short deliveries refuse without mutating their input', () => {
  for (const resource of [{n: 1, p: [0, 0, 0]}, {n: 5, p: [-2, 0, 0]}]) {
    const before = JSON.stringify(resource), r = seedExchangeLedger(crate, air, resource, {maxEnergy: 8, momentumRadius: 2});
    assert.equal(r.admissible, false); assert.ok(r.rejectionReasons.length); assert.equal(JSON.stringify(resource), before);
  }
});

test('P7 reverse exchange returns the medium and the resource, not a deleted ambient cell', () => {
  const out = seedExchangeLedger(crate, air, {n: 5, p: [0, 0, 0]}, {maxEnergy: 8, momentumRadius: 2});
  const back = seedExchangeLedger(air, crate, out.proposedResource, {maxEnergy: 8, momentumRadius: 2});
  assert.equal(back.admissible, true); assert.deepEqual(back.proposedResource, {n: 5, p: [0, 0, 0]});
  assert.equal(back.proposedSourceContent, crate.id); assert.equal(back.proposedTargetContent, air.id);
});
