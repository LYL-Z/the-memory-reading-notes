"""A second numerical path, by the same author: sector search + spectral exponential.

This is not a claim of review by another person or of a physical experiment.
Requires NumPy. Run after reproduce.mjs, without modifying historical CTH results.
"""
from pathlib import Path
import hashlib
import json
import numpy as np

HERE = Path(__file__).resolve().parent
record = json.loads((HERE / 'results.json').read_text())
for name, digest in record['sourceFiles'].items():
    assert hashlib.sha256((HERE / name).read_bytes()).hexdigest() == digest, name
results = []
for case in record['matrixChecks']:
    states, parameters = case['states'], case['parameters']
    size = len(states)
    ea, eb = parameters['energyA'], parameters['energyB']
    pa = parameters.get('momentumA', [[0, 0, 0] for _ in ea])
    pb = parameters.get('momentumB', [[0, 0, 0] for _ in eb])

    def values(s):
        a, b = s['a'], s['b']
        energy = s['n'] + (ea[a] if a >= 0 else 0) + (eb[b] if b >= 0 else 0)
        p = [s['p'][k] + (pa[a][k] if a >= 0 else 0) + (pb[b][k] if b >= 0 else 0) for k in range(3)]
        return (energy, *p, int(a >= 0) + int(b >= 0))

    charges = np.array([values(s) for s in states], dtype=float)
    generator = np.zeros((size, size))
    # No JS partner map or resource-shift routine is imported: search equal sectors.
    for j, a in enumerate(states):
        if a['a'] < 0 or a['b'] >= 0:
            continue
        for k, b in enumerate(states):
            if b['a'] == -1 and b['b'] == a['a'] and values(a) == values(b):
                generator[j, k] = generator[k, j] = 1
    eigenvalues, vectors = np.linalg.eigh(generator)
    spectral = (vectors * np.exp(-1j * case['theta'] * eigenvalues)) @ vectors.conj().T
    direct = np.zeros((size, size), dtype=complex)
    for row, col, real, imaginary in case['entries']:
        direct[row, col] = real + 1j * imaginary
    error = float(np.max(np.abs(direct - spectral)))
    unitarity = float(np.max(np.abs(spectral.conj().T @ spectral - np.eye(size))))
    commutators = [float(np.max(np.abs(spectral * (charges[:, k, None] - charges[None, :, k])))) for k in range(5)]
    row = {'dimension': size, 'spectral_vs_block_max_error': error,
           'unitarity_max_error': unitarity, 'energy_momentum_occupation_commutators': commutators}
    assert error < 1e-12 and unitarity < 1e-12 and max(commutators) < 1e-12
    if 'bellAfter' in case:
        u = (vectors * np.exp(-1j * np.pi / 2 * eigenvalues)) @ vectors.conj().T
        psi = np.zeros((2, size), dtype=complex)
        for r in [0, 1]:
            j = next(j for j, s in enumerate(states) if s == {'a': r, 'b': -1, 'n': 3, 'p': [0, 0, 0]})
            psi[r, j] = 1 / np.sqrt(2)
        out = psi @ u.T
        d = len(ea) + 1
        tensor = out.reshape(2, d, d, size // (d * d))
        density = np.einsum('rabn,sacn->rbsc', tensor, tensor.conj()).reshape(2 * d, 2 * d)
        source = np.array(case['bellAfter'])
        expected = source[:, :, 0] + 1j * source[:, :, 1]
        row['partial_trace_max_error'] = float(np.max(np.abs(density - expected)))
        target = np.zeros(2 * d); target[1] = target[5] = 1 / np.sqrt(2)
        row['bell_fidelity'] = float(np.real(target @ density @ target))
        assert row['partial_trace_max_error'] < 1e-12 and abs(row['bell_fidelity'] - .5) < 1e-12
    results.append(row)
output = {'result': 'PASS', 'method': 'same-author independent numerical path; NumPy sector search, spectral exponential and tensor partial trace',
          'numpy_version': np.__version__, 'results_sha256': hashlib.sha256((HERE / 'results.json').read_bytes()).hexdigest(),
          'script_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), 'cases': results}
(HERE / 'independent-results.json').write_text(json.dumps(output, indent=2) + '\n')
print(json.dumps(output, indent=2))
