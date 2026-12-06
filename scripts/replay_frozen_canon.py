#!/usr/bin/env python3
"""Replay the untouched V1.3 verifier against its original Git snapshot."""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

from verify_nine_volume_integrated import BASELINE, ROOT, git_blob, load_document, safe_path


def main() -> int:
    try:
        baseline = load_document(ROOT, BASELINE)
        commit = baseline["source_commit"]
        paths = [row["path"] for row in baseline["chapters"] if row["volume"] <= 7]
        paths += ["scripts/hanzi_count.py", "scripts/verify_seven_volume_integrated.py",
                  "editorial/literary-finalization/2026-11-21-v1.3-chapter-canon.tsv"]
        with tempfile.TemporaryDirectory(prefix="memory-v13-replay-") as temporary:
            root = Path(temporary)
            for rel in paths:
                target = safe_path(root, rel)
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(git_blob(ROOT, commit, rel))
            process = subprocess.run([sys.executable, str(root / "scripts/verify_seven_volume_integrated.py"),
                                      "--json"], capture_output=True, text=True, cwd=root)
            result = json.loads(process.stdout)
            result.update({"mode": "historical_baseline_replay", "source_commit": commit,
                           "current_manuscript_checked": False})
            print(json.dumps(result, ensure_ascii=False, indent=2))
            return process.returncode
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as exc:
        print(json.dumps({"result": "FAIL", "mode": "historical_baseline_replay",
                          "current_manuscript_checked": False, "error": str(exc)}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
