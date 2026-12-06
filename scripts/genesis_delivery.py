#!/usr/bin/env python3
"""Verify GENESIS growth and seal explicitly selected complete manuscripts.

Examples (global --root precedes the command):
  python scripts/genesis_delivery.py audit
  python scripts/genesis_delivery.py audit --final
  python scripts/genesis_delivery.py --root /controlled/bundle seal --inventory units.json --output receipt.json
  python scripts/genesis_delivery.py --root /controlled/bundle verify --receipt receipt.json
  python scripts/genesis_delivery.py readback --receipt receipt.json --commit FULL_FETCHED_SHA --expected-tree FULL_TREE_SHA

The inventory has schema=1 and a units list. Each unit explicitly supplies id,
path, volume, world, kind, completion (complete/reviewed), and publication
(controlled/cleared). Cleared units additionally require permission.source=
human_record, permission.decision_id, and permission.record (a relative file).
Only a traceable human decision may supply those fields. Neither name matching
nor this tool establishes consent, literary completeness, or publication rights.
Relative inventory, receipt, and output arguments are resolved against --root.

Controlled and cleared prose are reported separately; neither is automatically
enrolled in the public canon. Readback checks complete immutable Git blobs after
the caller has fetched the published commit, rather than trusting a PR summary.
It performs no network access, publishing, source edits, or automatic discovery.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

import hanzi_count as H
import verify_nine_volume_integrated as V


GENESIS_BASELINE = "71649593c944e47b4e6edda7175a2773a1b31244"
SHA = re.compile(r"[0-9a-f]{40}\Z")
UNIT_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,79}\Z")


def digest(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def safe_file(root: Path, relative: str) -> Path:
    if root.is_symlink() or not root.is_dir():
        raise ValueError("root must be an existing, non-symlink directory")
    path = V.safe_path(root, relative)
    if not path.is_file():
        raise ValueError("missing regular file: " + relative)
    return path


def git_bytes(root: Path, commit: str, relative: str) -> bytes:
    if not SHA.fullmatch(commit):
        raise ValueError("commit must be a full immutable SHA")
    # Use the existing path contract without requiring a worktree copy.
    V.safe_path(root, relative)
    try:
        entries = subprocess.check_output(
            ["git", "-C", str(root), "ls-tree", "-z", commit, "--", relative],
            stderr=subprocess.PIPE).split(b"\0")
        matches = [entry.split(b"\t", 1)[0].split() for entry in entries
                   if b"\t" in entry and entry.split(b"\t", 1)[1].decode("utf-8") == relative]
        if len(matches) != 1 or matches[0][0] not in {b"100644", b"100755"} or matches[0][1] != b"blob":
            raise ValueError("missing regular Git blob (symlinks/submodules excluded): " + relative)
        return subprocess.check_output(
            ["git", "-C", str(root), "cat-file", "blob", commit + ":" + relative],
            stderr=subprocess.PIPE)
    except subprocess.CalledProcessError as exc:
        raise ValueError("missing Git blob: " + relative) from exc


def longest_status(rows: list[dict]) -> dict:
    totals = V.summary(rows)["volumes"]
    longest = max(totals[str(i)]["official_hanzi"] for i in range(1, 8))
    eighth = totals["8"]["official_hanzi"]
    return {"satisfied": eighth > longest,
            "status": "SATISFIED" if eighth > longest else "NOT_READY",
            "volume_8": eighth, "largest_volume_1_to_7": longest,
            "minimum_additional_hanzi_to_be_longest": max(0, longest + 1 - eighth),
            "additional_hanzi_to_250000": max(0, 250000 - eighth),
            "additional_hanzi_to_350000": max(0, 350000 - eighth)}


def genesis_floor_errors(root: Path, rows: list[dict]) -> list[str]:
    prior = json.loads(git_bytes(root, GENESIS_BASELINE, V.MANIFEST))
    if len(prior["chapters"]) != 156 or V.summary(prior["chapters"])["official_hanzi"] != 974181:
        raise ValueError("unexpected immutable GENESIS starting canon")
    return V.growth_errors(prior["chapters"], rows)


def audit(root: Path, final: bool = False) -> dict:
    baseline = V.load_document(root, V.BASELINE)
    current = V.load_document(root, V.MANIFEST)
    original = V.verify(root, baseline, current)
    failures = list(original["failures"]) + genesis_floor_errors(root, current["chapters"])
    target = longest_status(current["chapters"])
    if final and not target["satisfied"]:
        failures.append("final release requires Volume VIII to exceed every Volume I-VII")
    return {"result": "FAIL" if failures else "PASS",
            "phase": "final_release" if final else "progress_integrity",
            "baseline_commit": GENESIS_BASELINE,
            "baseline_units": 156, "baseline_official_hanzi": 974181,
            "current": V.summary(current["chapters"]),
            "current_integrity_checks": original["checks_run"],
            "final_longest_requirement": target, "failures": failures}


def content_record(raw: bytes) -> dict:
    text = raw.decode("utf-8")
    count = H.hanzi_count(text)
    if count == 0:
        raise ValueError("selected manuscript has no counted prose")
    body = H.prose_body(text.replace("\r\n", "\n")).strip().encode("utf-8")
    return {"bytes": len(raw), "sha256": digest(raw),
            "git_blob_sha1": hashlib.sha1(b"blob %d\0" % len(raw) + raw).hexdigest(),
            "official_hanzi": count, "prose_sha256": digest(body)}


def make_receipt(inventory: dict, read_bytes) -> dict:
    if not isinstance(inventory, dict) or inventory.get("schema") != 1 or not isinstance(inventory.get("units"), list):
        raise ValueError("inventory must have schema=1 and an explicit units list")
    if not inventory["units"]:
        raise ValueError("inventory has no selected units")
    units, ids, paths, prose = [], set(), set(), set()
    for unit in inventory["units"]:
        if not isinstance(unit, dict):
            raise ValueError("unit must be an explicit record")
        ident, path = unit["id"], unit["path"]
        if not isinstance(ident, str) or not UNIT_ID.fullmatch(ident):
            raise ValueError("unit id must be a short stable identifier")
        if not isinstance(path, str):
            raise ValueError("unit path must be a relative string")
        if ident in ids or path in paths:
            raise ValueError("duplicate unit id or path")
        if not path.endswith(".md"):
            raise ValueError("selected prose must be a Markdown source file")
        volume, kind = unit["volume"], unit["kind"]
        if type(volume) is not int or volume not in range(1, 10) or kind not in V.KINDS:
            raise ValueError("invalid volume or prose kind")
        if (volume < 8 and kind != "real_life_novel") or (volume == 8 and kind != "counterfactual_novel") or (volume == 9 and kind not in {"author_nonfiction", "assisted_nonfiction"}):
            raise ValueError("prose kind does not match volume")
        world = unit.get("world", "")
        if not isinstance(world, str) or (volume == 8 and not world.strip()):
            raise ValueError("Volume VIII unit requires an explicit world")
        completion = unit["completion"]
        if completion not in {"complete", "reviewed"}:
            raise ValueError("partial or planned work cannot be sealed as complete prose")
        publication = unit["publication"]
        if publication not in {"controlled", "cleared"}:
            raise ValueError("publication must be controlled or cleared")
        permission = None
        if publication == "cleared":
            decision = unit.get("permission", {})
            if decision.get("source") != "human_record" or not isinstance(decision.get("decision_id"), str) or not decision["decision_id"].strip():
                raise ValueError("cleared publication requires a traceable human decision")
            record = decision["record"]
            permission = {"source": "human_record", "decision_id": decision["decision_id"],
                          "record": record, "sha256": digest(read_bytes(record))}
        facts = content_record(read_bytes(path))
        if facts["prose_sha256"] in prose:
            raise ValueError("duplicate complete prose cannot count as another unit")
        ids.add(ident); paths.add(path); prose.add(facts["prose_sha256"])
        units.append({"id": ident, "path": path, "volume": volume, "world": world,
                      "kind": kind, "completion": completion, "publication": publication,
                      "permission": permission, **facts})
    return {"schema": 1, "type": "genesis-delivery", "units": units,
            "summary": {"units": len(units),
                        "completed_prose_hanzi": sum(u["official_hanzi"] for u in units),
                        "controlled_prose_hanzi": sum(u["official_hanzi"] for u in units if u["publication"] == "controlled"),
                        "cleared_prose_hanzi": sum(u["official_hanzi"] for u in units if u["publication"] == "cleared")},
            "canon_enrollment": "NOT_INFERRED",
            "scope": "Bytes and count verified; completion and rights are reviewer assertions, not machine findings"}


def seal(root: Path, inventory: dict) -> dict:
    return make_receipt(inventory, lambda rel: safe_file(root, rel).read_bytes())


def check_receipt(receipt: dict, actual: dict, require_public: bool) -> dict:
    if receipt != actual:
        raise ValueError("stale or altered receipt: source bytes, metadata, or decision changed")
    if require_public and any(u["publication"] != "cleared" for u in actual["units"]):
        raise ValueError("controlled prose cannot pass a public delivery check")
    return {"result": "PASS", "summary": actual["summary"],
            "canon_enrollment": "NOT_INFERRED", "require_public": require_public}


def verify(root: Path, receipt: dict, require_public: bool = False) -> dict:
    return check_receipt(receipt, seal(root, receipt), require_public)


def readback(root: Path, receipt: dict, commit: str, expected_tree: str | None = None,
             require_public: bool = False) -> dict:
    if not SHA.fullmatch(commit):
        raise ValueError("commit must be a full immutable SHA")
    tree = subprocess.check_output(["git", "-C", str(root), "rev-parse", commit + "^{tree}"], text=True).strip()
    if expected_tree is not None and (not SHA.fullmatch(expected_tree) or tree != expected_tree):
        raise ValueError("published tree differs from the expected tree")
    actual = make_receipt(receipt, lambda rel: git_bytes(root, commit, rel))
    result = check_receipt(receipt, actual, require_public)
    result.update({"commit": commit, "tree": tree,
                   "method": "complete immutable Git blobs; caller must independently bind commit to fetched remote ref"})
    return result


def write_new_json(path: Path, doc: dict) -> None:
    absolute = path.absolute()
    if any(p.is_symlink() for p in (absolute, *absolute.parents)):
        raise ValueError("receipt output cannot follow symlinks")
    with absolute.open("x", encoding="utf-8") as stream:
        stream.write(json.dumps(doc, ensure_ascii=False, indent=2) + "\n")


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--root", type=Path, default=V.ROOT)
    commands = parser.add_subparsers(dest="command", required=True)
    a = commands.add_parser("audit", help="verify current canon plus immutable 156-unit floor")
    a.add_argument("--final", action="store_true", help="also require VIII to be the longest novel volume")
    s = commands.add_parser("seal", help="seal an explicit inventory; never auto-enroll or publish")
    s.add_argument("--inventory", type=Path, required=True)
    s.add_argument("--output", type=Path, required=True)
    for name in ("verify", "readback"):
        p = commands.add_parser(name)
        p.add_argument("--receipt", type=Path, required=True)
        p.add_argument("--require-public", action="store_true")
        if name == "readback":
            p.add_argument("--commit", required=True)
            p.add_argument("--expected-tree")
    args = parser.parse_args(argv)
    def argument_path(path: Path) -> Path:
        return path if path.is_absolute() else args.root / path
    try:
        if args.command == "audit":
            result = audit(args.root, args.final)
        elif args.command == "seal":
            inventory = argument_path(args.inventory)
            output = argument_path(args.output)
            receipt = seal(args.root, json.loads(inventory.read_text(encoding="utf-8")))
            write_new_json(output, receipt)
            result = {"result": "PASS", "receipt": str(output.absolute()), "receipt_sha256": digest(output.read_bytes()),
                      "summary": receipt["summary"], "canon_enrollment": "NOT_INFERRED"}
        else:
            receipt = json.loads(argument_path(args.receipt).read_text(encoding="utf-8"))
            result = (verify(args.root, receipt, args.require_public) if args.command == "verify" else
                      readback(args.root, receipt, args.commit, args.expected_tree, args.require_public))
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0 if result["result"] == "PASS" else 1
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        print(json.dumps({"result": "FAIL", "error": str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
