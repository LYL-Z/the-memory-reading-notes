import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import {makeLedger, zeros, evolve, uniformBattery, prepareInput, reducedPortReference,
  fidelityPure, translatedResourceGram, robustLaunchWindow, seedExchangeLedger} from './coherent-transfer.mjs';
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../../..');
const hash = path => createHash('sha256').update(readFileSync(resolve(here, path))).digest('hex');
const q = 1 / Math.sqrt(2), bell = [[[q, 0], [0, 0]], [[0, 0], [q, 0]]];
const target = [[0, 0], [q, 0], [0, 0], [0, 0], [0, 0], [q, 0]];
const results = {evidence: 'deterministic finite-model calculations; no physical or biological experiment',
  date: '2026-12-06', executionHead: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(),
  sourceFiles: Object.fromEntries(['coherent-transfer.mjs', 'coherent-transfer.test.mjs', 'reproduce.mjs'].map(p => [p, hash(p)])),
  acceptedInputCommit: '71649593c944e47b4e6edda7175a2773a1b31244',
  fidelityConvention: '<target|rho|target> (squared fidelity)', uniformResource: []};
for (const width of [1, 2, 3, 4, 8, 16, 32, 64, 128]) {
  const L = makeLedger({energyA: [2, 4], energyB: [3, 6], maxEnergy: width + 3});
  const battery = uniformBattery(3, width), out = evolve(L, prepareInput(L, bell, battery), Math.PI / 2, 2);
  const fidelity = fidelityPure(reducedPortReference(L, out, 2), target);
  results.uniformResource.push({width, dimension: L.states.length,
    gram01: translatedResourceGram(L, battery)[0][1], bellFidelity: fidelity,
    analyticFidelity: 1 - 1 / (2 * width), residual: fidelity - (1 - 1 / (2 * width))});
}
results.matching = [];
for (const energyB of [[3, 5], [3, 6]]) {
  const L = makeLedger({energyA: [2, 4], energyB, maxEnergy: 6}), battery = uniformBattery(3, 1);
  results.matching.push({energyA: L.ea, energyB,
    bellFidelity: fidelityPure(reducedPortReference(L, evolve(L, prepareInput(L, bell, battery), Math.PI / 2, 2), 2), target)});
}
const windowSpec = {launch: [0, 100], receive: [40, 70], rate: [.99, 1.01], offset: 10, offsetError: 2, latency: [1, 3], gateDuration: 2};
results.window = {units: 'abstract elapsed-time model units, not measured calendar mapping', specification: windowSpec,
  robust: robustLaunchWindow(windowSpec), stale: robustLaunchWindow({...windowSpec, offsetError: 30})};
const crate = {id: 'sealed-seed-crate', energyA: 4, energyB: 7, momentumA: [0, 0, 0], momentumB: [1, 0, 0]};
const air = {id: 'bounded-displaced-medium', energyA: 1, energyB: 2, momentumA: [0, 1, 0], momentumB: [0, 1, 0]};
results.seed = seedExchangeLedger(crate, air, {n: 5, p: [0, 0, 0]}, {maxEnergy: 8, momentumRadius: 2});
// Export a small full matrix. The Python check reconstructs its generator independently.
results.matrixChecks = [];
for (const parameters of [
  {energyA: [2, 4], energyB: [3, 6], maxEnergy: 4, momentumRadius: 0},
  {energyA: [2], energyB: [3], momentumB: [[1, 0, 1]], maxEnergy: 2, momentumRadius: 1}
]) {
  const L = makeLedger(parameters), theta = .713, size = L.states.length, entries = [];
  for (let j = 0; j < size; j++) {
    const v = zeros(size); v[j] = [1, 0];
    evolve(L, v, theta).forEach(([r, i], k) => {if (r !== 0 || i !== 0) entries.push([k, j, r, i]);});
  }
  const row = {parameters, theta, dimension: size, states: L.states, entries};
  if (L.d === 2) row.bellAfter = reducedPortReference(L, evolve(L, prepareInput(L, bell, uniformBattery(3, 1)), Math.PI / 2, 2), 2);
  results.matrixChecks.push(row);
}
writeFileSync(resolve(here, 'results.json'), JSON.stringify(results, null, 2) + '\n');
writeFileSync(resolve(here, 'coherence.csv'), 'width,bell_fidelity,analytic_fidelity,residual\n' +
  results.uniformResource.map(r => [r.width, r.bellFidelity, r.analyticFidelity, r.residual].join(',')).join('\n') + '\n');
console.log(JSON.stringify({result: 'PASS', output: 'research/genesis/cth/results.json',
  widths: results.uniformResource.length, matching: results.matching, window: results.window.robust}, null, 2));
