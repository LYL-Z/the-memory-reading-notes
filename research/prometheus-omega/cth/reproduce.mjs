import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { capacities, seededRandom, erasureTrial, repetitionPacket, encodeDelta, glsAR1, ar1MeanVariance, thermalSwap, berryPhase, matterLedgerUnitary } from './model.mjs';
const directory = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../../', import.meta.url));
const inputHash = async path => createHash('sha256').update(await readFile(path)).digest('hex');
const legacyPath = `${root}editorial/volume08/2026-11-25-integrated-v3/v3.1/cth_simulation.mjs`;
const legacy = JSON.parse(execFileSync(process.execPath, [legacyPath], { encoding: 'utf8' }));
const historical = JSON.parse(await readFile(`${root}editorial/volume08/2026-11-25-integrated-v3/v3.1/cth_simulation-results.json`, 'utf8'));
const legacyDifferences = [];
function compare(a, b, path = '') {
  if (typeof a === 'number' && typeof b === 'number') {
    if (a !== b) legacyDifferences.push({ path, current: a, historical: b, absoluteDifference: Math.abs(a - b),
      withinFloatingPointTolerance: Number.isInteger(a) && Number.isInteger(b) ? false : Math.abs(a - b) <= 8 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b)) });
  } else if (a && b && typeof a === 'object' && typeof b === 'object' && JSON.stringify(Object.keys(a)) === JSON.stringify(Object.keys(b))) {
    for (const key of Object.keys(a)) compare(a[key], b[key], `${path}/${key}`);
  } else if (a !== b) throw new Error(`legacy schema/value mismatch at ${path}`);
}
compare(legacy, historical);
const rng = seededRandom(20261205);
const comparisons = [0, 100, 300, 600, 601, 700].map(D => {
  const parameters = { M0: 64, D, lambda: 100, eta: 0.8 }, capacity = capacities(parameters), trials = 10000;
  let successes = 0, nonzeroRuns = 0;
  for (let run = 0; run < trials; run++) { const k = erasureTrial(parameters, rng.uniform); successes += k; nonzeroRuns += Number(k > 0); }
  return { ...parameters, ...capacity, trials, observedMean: successes / trials, observedNonzeroFraction: nonzeroRuns / trials,
    differentThinningModelMean: parameters.eta * parameters.M0 * 2 ** (-D / parameters.lambda) };
});
const noise = [0, 0.9].map(rho => {
  const N = 600, repetitions = 4000, exactSD = Math.sqrt(ar1MeanVariance(N, rho));
  let sum = 0, square = 0, naiveExceed = 0, correctedExceed = 0;
  for (let run = 0; run < repetitions; run++) {
    let x = rng.normal(), total = x;
    for (let i = 1; i < N; i++) { x = rho * x + Math.sqrt(1 - rho * rho) * rng.normal(); total += x; }
    const mean = total / N; sum += mean; square += mean * mean;
    naiveExceed += Number(Math.abs(mean) > 3 / Math.sqrt(N)); correctedExceed += Number(Math.abs(mean) > 3 * exactSD);
  }
  return { rho, N, repetitions, exactSD, observedSD: Math.sqrt((square - sum * sum / repetitions) / (repetitions - 1)),
    naive3sigmaFalsePositive: naiveExceed / repetitions, knownCovariance3sigmaFalsePositive: correctedExceed / repetitions };
});
const N = 512, sigma = 1e-3, rho = 0.9, kappa = 3e-4;
const t = Array.from({ length: N }, (_, i) => i / (N - 1)), one = t.map(() => 1), template = t.map((_, i) => Math.floor(i / 4) % 2 ? 1 : -1);
let previous = sigma * rng.normal();
const signal = t.map((time, i) => {
  if (i > 0) previous = rho * previous + sigma * Math.sqrt(1 - rho * rho) * rng.normal();
  return 0.002 + 0.001 * time + kappa * template[i] + previous;
});
const gls = glsAR1(signal, [one, t, template], { sigma, rho });
const reference = new TextEncoder().encode('A'), target = new TextEncoder().encode('A' + 'X'.repeat(100));
const matter = matterLedgerUnitary({ angle: 0.37 });
let unitarityMaxError = 0, energyCommutatorMax = 0, numberCommutatorMax = 0;
for (let i = 0; i < matter.basis.length; i++) for (let j = 0; j < matter.basis.length; j++) {
  let real = 0, imaginary = 0;
  for (let k = 0; k < matter.basis.length; k++) {
    const [a,b] = matter.matrix[k][i], [c,d] = matter.matrix[k][j];
    real += a*c + b*d; imaginary += a*d - b*c;
  }
  unitarityMaxError = Math.max(unitarityMaxError, Math.abs(real-Number(i===j)), Math.abs(imaginary));
  const amplitude = Math.hypot(...matter.matrix[i][j]);
  energyCommutatorMax = Math.max(energyCommutatorMax, amplitude*Math.abs(matter.basis[i].energy-matter.basis[j].energy));
  numberCommutatorMax = Math.max(numberCommutatorMax, amplitude*Math.abs(matter.basis[i].particles-matter.basis[j].particles));
}
const fullMatter = matterLedgerUnitary();
const matterExamples = [[1,0,2], [1,0,0], [0,1,4], [0,0,2]].map(([a,b,n]) => {
  const source = fullMatter.basis.findIndex(v => v.a===a && v.b===b && v.battery===n);
  const distribution = fullMatter.matrix.map((row,i) => ({ state: fullMatter.basis[i], probability: row[source][0]**2+row[source][1]**2 }));
  return { input: fullMatter.basis[source], finalEnergy: distribution.reduce((sum,x)=>sum+x.probability*x.state.energy,0),
    outcomes: distribution.filter(x => x.probability>1e-20) };
});
const report = {
  status: 'EXECUTED_SYNTHETIC_MATHEMATICS_ONLY', schema: 'cth4-audit-v1', seed: 20261205,
  sourceBaselineCommit: 'f781097b5e02590ef61faa85acd7598e26f6f060',
  executionHead: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  masterplanSHA256: await inputHash(`${root}editorial/volume08/MASTERPLAN.md`),
  modelSHA256: await inputHash(`${directory}model.mjs`),
  reproductionScriptSHA256: await inputHash(`${directory}reproduce.mjs`),
  legacyReproduction: { resultExactMatch: JSON.stringify(legacy) === JSON.stringify(historical),
    numericalAgreement: legacyDifferences.every(d => d.withinFloatingPointTolerance), differences: legacyDifferences, result: legacy },
  berryGauge: { plain: berryPhase(Math.PI / 3, 256), changedGauge: berryPhase(Math.PI / 3, 256, { gauge: (phi, i) => 9 * Math.sin(phi) + 0.7 * i }), reversed: berryPhase(Math.PI / 3, 256, { direction: -1 }) },
  integerCapacity: comparisons,
  finitePacket: repetitionPacket({ payloadBytes: 16, overheadBytes: 8, repetitions: 8, M0: 2048, D: 800, lambda: 100, eta: 0.8 }),
  directedCodecExample: { forwardBits: encodeDelta(reference, target).length, reverseBits: encodeDelta(target, reference).length },
  correlatedNoise: noise,
  identifiableSignal: { N, sigma, rho, trueKappa: kappa, estimatedKappa: gls.coefficients[2], standardError: gls.standardErrors[2], z: gls.coefficients[2] / gls.standardErrors[2] },
  thermalReservoir: [0.001, 0.1, 1, 5, 20].map(thermalSwap),
  finiteMatterLedger: { status: 'FICTIONAL_COUPLING_FINITE_HILBERT_TOY', dimension: matter.basis.length,
    energyA: 2, energyB: 3, batteryLevels: 5, testedAngle: 0.37, unitarityMaxError, energyCommutatorMax,
    numberCommutatorMax, fullTransferAngle: Math.PI/2, examples: matterExamples,
    limitations: ['No momentum, gravity, material internal state, or human transport model', 'Finite boundary is not an ideal translation-invariant work storage device', 'No claim of physical cross-world feasibility or completed story-level L4'] },
  limitations: ['No real apparatus or cross-world signal', 'Known stationary AR1 covariance, not estimated laboratory covariance', 'Fixed independent erasures and fixed record epochs', 'Repetition packet is a deliberately simple demonstrator, not an optimal code', 'Delta framing and endpoint authentication overhead must be counted separately from P3 D']
};
await writeFile(`${directory}results.json`, JSON.stringify(report, null, 2) + '\n');
const rows = ['D_bit,slots,formal_mean_bits_per_run,synthetic_mean,other_thinning_mean', ...comparisons.map(row => [row.D, row.slots, row.classicalBitsPerRun, row.observedMean, row.differentThinningModelMean].join(','))];
await writeFile(`${directory}capacity.csv`, rows.join('\n') + '\n');
console.log(JSON.stringify({ legacyExactMatch: report.legacyReproduction.resultExactMatch, legacyNumericalAgreement: report.legacyReproduction.numericalAgreement,
  integerCapacity: comparisons, finitePacket: report.finitePacket, correlatedNoise: noise, identifiableSignal: report.identifiableSignal,
  finiteMatterLedger: report.finiteMatterLedger }, null, 2));
