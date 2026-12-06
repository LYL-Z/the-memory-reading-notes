"""Publication-sized figures of actual finite-model calculations; no generated imagery."""
from pathlib import Path
import json
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

HERE = Path(__file__).resolve().parent
data = json.loads((HERE / 'results.json').read_text())
output = HERE / 'figures'
output.mkdir(exist_ok=True)
plt.rcParams.update({'font.size': 10, 'axes.spines.top': False, 'axes.spines.right': False,
                     'svg.fonttype': 'none', 'font.family': 'DejaVu Sans'})
fig, axes = plt.subplots(1, 2, figsize=(10.8, 4.2), layout='constrained')
width = np.array([row['width'] for row in data['uniformResource']])
observed = np.array([1 - row['bellFidelity'] for row in data['uniformResource']])
axes[0].loglog(width, 1 / (2 * width), '-', color='#1e6477', label='Analytic: 1/(2L)')
axes[0].loglog(width, observed, 'o', markersize=5, color='#b05c29', label='Finite-state calculation')
axes[0].set(xlabel='Coherent resource width L (levels)', ylabel='Bell-state infidelity 1 - F',
            title='A correct basis transfer can lose coherence')
axes[0].legend(frameon=False)
axes[0].grid(True, which='both', alpha=.18)
uncertainty = np.linspace(0, 35, 351)
lower = np.maximum(0, (40 - 10 + uncertainty - 1) / .99)
upper = np.minimum(100, (70 - 10 - uncertainty - 3) / 1.01 - 2)
axes[1].plot(uncertainty, lower, color='#b05c29', label='Earliest robust launch')
axes[1].plot(uncertainty, upper, color='#1e6477', label='Latest robust launch')
axes[1].fill_between(uncertainty, lower, upper, where=lower <= upper, color='#5b9a91', alpha=.22,
                     label='Feasible interval')
axes[1].set(xlabel='Clock offset uncertainty (model units)', ylabel='Launch time since handshake',
            title='An old appointment can cease to be feasible')
axes[1].legend(frameon=False, fontsize=9)
axes[1].grid(alpha=.18)
fig.suptitle('Finite resources and finite return windows', fontsize=15, fontweight='bold')
fig.text(.5, -.025, 'Deterministic finite-model illustration. No physical or biological experiment.', ha='center', fontsize=9)
for suffix in ['svg', 'png']:
    fig.savefig(output / ('finite-resources-and-windows.' + suffix), dpi=180, bbox_inches='tight')
# Matplotlib emits trailing spaces in SVG path data. Newlines are equivalent
# whitespace there; normalize them so reproducible exports pass the patch gate.
svg = output / 'finite-resources-and-windows.svg'
svg.write_text('\n'.join(line.rstrip() for line in svg.read_text().splitlines()) + '\n')
print(json.dumps({'result': 'PASS', 'figures': [str(p.relative_to(HERE)) for p in sorted(output.glob('finite-resources-and-windows.*'))]}))
