"""Additional release floor; do not alter the original verifier or its baseline."""
import json
import subprocess
import verify_nine_volume_integrated as V

REF = "ff50e3783a5f024d502d022e9d87ab9312494254"
def git(*args):
    return subprocess.check_output(["git", *args], cwd=V.ROOT)

before = json.loads(git("show", REF + ":" + V.MANIFEST))
current = V.load_document(V.ROOT, V.MANIFEST)
errors = V.growth_errors(before["chapters"], current["chapters"])
assert not errors, errors
paths = [r["path"] for r in before["chapters"] if r["volume"] == 9 and r["chapter"] == "001"]
paths += ["editorial/volume09/2026-11-21-ch01-author-verbatim.md"]
for path in paths:
    assert git("show", REF + ":" + path) == (V.ROOT / path).read_bytes(), path
print("PASS: all previously delivered 151 units and every volume remain nondecreasing; IX001 and backup unchanged")
for row in current["chapters"]:
    prior = next((r for r in before["chapters"] if r["path"] == row["path"]), None)
    old = prior["official_hanzi"] if prior else 0
    print(f'{row["path"]}\t{old}\t{row["official_hanzi"]}\t{row["official_hanzi"]-old}')
