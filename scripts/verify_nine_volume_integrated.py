#!/usr/bin/env python3
"""Verify the explicit I–IX canon without changing the historical Han counter.

The baseline is reconstructed against its Git commit on every run. The current
manifest is a checksum ledger, never a license to reclassify research as prose.
To accept reviewed changes: --refresh-manifest [--add manuscript/.../001.md].
The frozen seven-volume verifier is replayed at the baseline commit separately.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path, PurePosixPath

import hanzi_count as H
import verify_seven_volume_integrated as LEGACY

ROOT = Path(__file__).resolve().parents[1]
BASELINE = "editorial/prometheus-omega/baseline.json"
MANIFEST = "editorial/prometheus-omega/canon.json"
CHAPTER = re.compile(r"manuscript/volume-(0[1-9])/([0-9]{3})(?:-[^/]+)?\.md\Z")
FORBIDDEN = ("CANDIDATE", "候选稿", "底本：", "模型指令", "【有界推演", "【文学化重构")
KINDS = {"real_life_novel", "counterfactual_novel", "author_nonfiction", "assisted_nonfiction"}


def safe_path(root: Path, rel: str) -> Path:
    """Reject traversal, noncanonical spellings and every symlink component."""
    p = PurePosixPath(rel)
    if not rel or "\\" in rel or p.is_absolute() or ".." in p.parts or str(p) != rel:
        raise ValueError(f"unsafe path: {rel!r}")
    current = root.resolve()
    for component in p.parts:
        current = current / component
        if current.is_symlink():
            raise ValueError(f"symlink is not canonical: {rel!r}")
    current.resolve().relative_to(root.resolve())
    return current


def chapter_id(rel: str) -> tuple[int, str]:
    match = CHAPTER.fullmatch(rel)
    if not match or match[2] == "000":
        raise ValueError(f"not a canonical chapter path: {rel}")
    volume, number = int(match[1]), match[2]
    if volume < 9 and rel != f"manuscript/volume-{volume:02d}/{number}.md":
        raise ValueError(f"volumes I–VIII use numeric chapter filenames: {rel}")
    return volume, number


def record(rel: str, raw: bytes, kind: str | None = None) -> dict:
    volume, number = chapter_id(rel)
    normalized = raw.replace(b"\r\n", b"\n")
    text = normalized.decode("utf-8")
    title = next((line[2:].strip() for line in text.splitlines() if line.startswith("# ")),
                 Path(rel).stem)
    if kind == "author_nonfiction" and not text.startswith("# "):
        title = Path(rel).stem.partition("-")[2] or Path(rel).stem
    return {
        "volume": volume, "chapter": number, "path": rel, "title": title,
        "kind": kind or ("real_life_novel" if volume < 8 else
                         "counterfactual_novel" if volume == 8 else "assisted_nonfiction"),
        "official_hanzi": H.hanzi_count(text),
        "sha256": hashlib.sha256(normalized).hexdigest(),
        "git_blob_sha1": hashlib.sha1(b"blob %d\0" % len(normalized) + normalized).hexdigest(),
        "bytes_lf": len(normalized),
    }


def summary(rows: list[dict]) -> dict:
    volumes = {str(v): {"chapters": 0, "official_hanzi": 0} for v in range(1, 10)}
    for row in rows:
        item = volumes[str(row["volume"])]
        item["chapters"] += 1
        item["official_hanzi"] += row["official_hanzi"]
    return {"volumes": volumes, "chapters": len(rows),
            "official_hanzi": sum(r["official_hanzi"] for r in rows),
            "i_vii_official_hanzi": sum(r["official_hanzi"] for r in rows if r["volume"] < 8),
            "viii_official_hanzi": volumes["8"]["official_hanzi"],
            "ix_official_hanzi": volumes["9"]["official_hanzi"]}


def load_document(root: Path, rel: str) -> dict:
    doc = json.loads(safe_path(root, rel).read_text(encoding="utf-8"))
    if doc.get("schema") != 1 or not isinstance(doc.get("chapters"), list):
        raise ValueError(f"unsupported or malformed manifest: {rel}")
    seen_paths, seen_ids = set(), set()
    for row in doc["chapters"]:
        rel = row["path"]
        safe_path(root, rel)
        volume, number = chapter_id(rel)
        if row["volume"] != volume or row["chapter"] != number:
            raise ValueError(f"chapter identity mismatch: {rel}")
        if rel in seen_paths or (volume, number) in seen_ids:
            raise ValueError(f"duplicate path or chapter identity: {rel}")
        if row["kind"] not in KINDS:
            raise ValueError(f"unrecognized prose type: {rel}")
        if volume < 8 and row["kind"] != "real_life_novel":
            raise ValueError(f"wrong prose type for reality-based volume: {rel}")
        if volume == 8 and row["kind"] != "counterfactual_novel":
            raise ValueError(f"wrong prose type for volume VIII: {rel}")
        if volume == 9 and row["kind"] not in {"author_nonfiction", "assisted_nonfiction"}:
            raise ValueError(f"wrong prose type for volume IX: {rel}")
        if type(row["official_hanzi"]) is not int or row["official_hanzi"] < 0:
            raise ValueError(f"invalid official count: {rel}")
        seen_paths.add(rel)
        seen_ids.add((volume, number))
    if doc.get("summary") != summary(doc["chapters"]):
        raise ValueError("manifest summary does not equal its chapter rows")
    return doc


def growth_errors(baseline: list[dict], current: list[dict]) -> list[str]:
    now = {row["path"]: row for row in current}
    errors = []
    for old in baseline:
        new = now.get(old["path"])
        if new is None:
            errors.append("baseline chapter missing: " + old["path"])
        elif new["official_hanzi"] < old["official_hanzi"]:
            errors.append(f"chapter shrank: {old['path']} {old['official_hanzi']} -> {new['official_hanzi']}")
    before, after = summary(baseline), summary(current)
    for volume in before["volumes"]:
        if after["volumes"][volume]["official_hanzi"] < before["volumes"][volume]["official_hanzi"]:
            errors.append("volume shrank: " + volume)
    if after["official_hanzi"] < before["official_hanzi"]:
        errors.append("whole work shrank")
    return errors


def factual_checks(texts: dict[str, str]) -> list[tuple[str, bool]]:
    """Preserve every author-ruling assertion from the frozen seven-volume gate."""
    checks = []
    def text(rel):
        return texts.get(rel, "")
    for rel, bad in LEGACY.FUXIONGHUI_BAD:
        checks.append(("fuxionghui_female:" + rel + ":" + bad, rel in texts and bad not in text(rel)))
    for rel, good in LEGACY.PROTECTED:
        checks.append(("protected:" + rel, good in text(rel)))
    for number, count in (("012", 15), ("013", 9)):
        t = text(f"manuscript/volume-06/{number}.md")
        checks.append(("liuyifan_not_substituted:" + number,
                       t.count("刘逸凡") == count and t.count("刘弈帆") == 0))
    t = text("manuscript/volume-04/007.md")
    checks.append(("v4_007_seven_chars", "你老是说我讨嫌" in t and "六个字" not in t))
    checks.append(("v3_013_no_ghost_dialogue", "manuscript/volume-03/013.md" in texts and
                   "算我的" not in text("manuscript/volume-03/013.md")))
    checks.append(("v7_016_singapore_27", "二十七" in text("manuscript/volume-07/016.md")))
    for rel in ("manuscript/volume-06/018A.md", "manuscript/volume-07/001A.md"):
        checks.append(("historical_candidate_excluded:" + rel, rel not in texts))
    return checks


def git_blob(root: Path, commit: str, rel: str) -> bytes:
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("baseline source_commit must be a full Git SHA")
    return subprocess.run(["git", "-C", str(root), "show", f"{commit}:{rel}"],
                          check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout


def verify(root: Path, baseline: dict, manifest: dict) -> dict:
    failures, checks = [], 0
    def check(label, ok):
        nonlocal checks
        checks += 1
        if not ok:
            failures.append(label)
    source = baseline["source_commit"]
    check("baseline_source_commit", manifest["source_commit"] == source)
    try:
        if not re.fullmatch(r"[0-9a-f]{40}", source):
            raise ValueError("invalid baseline commit")
        names = subprocess.run(["git", "-C", str(root), "ls-tree", "-r", "--name-only", "-z",
                                source, "manuscript"], check=True, stdout=subprocess.PIPE,
                               stderr=subprocess.PIPE).stdout.decode("utf-8").split("\0")
        committed = {name for name in names if CHAPTER.fullmatch(name)}
        check("complete_baseline_chapter_set", committed == {row["path"] for row in baseline["chapters"]})
    except (OSError, ValueError, subprocess.CalledProcessError):
        check("complete_baseline_chapter_set", False)
    # Re-read original committed bytes; editing the baseline cannot conceal a decrease.
    for old in baseline["chapters"]:
        try:
            original = record(old["path"], git_blob(root, source, old["path"]), old["kind"])
            check("baseline_git:" + old["path"], old == original)
        except (OSError, ValueError, subprocess.CalledProcessError) as exc:
            check("baseline_git_unavailable:" + old["path"] + ":" + type(exc).__name__, False)
    for asset in baseline["protected_assets"]:
        try:
            original = git_blob(root, source, asset["path"])
            raw = safe_path(root, asset["path"]).read_bytes().replace(b"\r\n", b"\n")
            digest = hashlib.sha256(original.replace(b"\r\n", b"\n")).hexdigest()
            check("protected_asset:" + asset["path"], digest == asset["sha256"] == hashlib.sha256(raw).hexdigest())
        except (OSError, ValueError, subprocess.CalledProcessError):
            check("protected_asset:" + asset["path"], False)
    check("counting_contract", manifest["counting"] == baseline["counting"])
    rows, texts, prose_digests = [], {}, {}
    for expected in manifest["chapters"]:
        rel = expected["path"]
        try:
            raw = safe_path(root, rel).read_bytes()
            current = record(rel, raw, expected["kind"])
            text = raw.decode("utf-8").replace("\r\n", "\n")
        except (OSError, UnicodeError, ValueError) as exc:
            check("read:" + rel + ":" + type(exc).__name__, False)
            continue
        rows.append(current)
        texts[rel] = text
        check("hash_count_metadata:" + rel, current == expected)
        check("nonempty:" + rel, len(text.strip()) > 200)
        # IX/001 is an author-verbatim historical article without a heading.
        allow_verbatim = current["volume"] == 9 and current["kind"] == "author_nonfiction"
        check("title:" + rel, allow_verbatim or text.startswith("# ") or
              bool(re.match(r"\A---\r?\n.*?\r?\n---\r?\n\s*# ", text, re.DOTALL)))
        check("no_conflict:" + rel, not any(m in text for m in ("<<<<<<<", ">>>>>>>", "\n=======\n")))
        check("no_replacement_char:" + rel, "\ufffd" not in text)
        check("no_candidate_meta:" + rel, not any(m in text for m in FORBIDDEN))
        digest = hashlib.sha256(H.prose_body(text).strip().encode("utf-8")).hexdigest()
        check("unique_prose:" + rel, digest not in prose_digests)
        prose_digests[digest] = rel
    # A second manuscript or an unlisted chapter is an error, not silent word growth.
    for volume in range(1, 10):
        folder = safe_path(root, f"manuscript/volume-{volume:02d}")
        if not folder.exists():
            continue
        for path in folder.iterdir():
            rel = path.relative_to(root).as_posix()
            check("canonical_directory_entry:" + rel,
                  not path.is_symlink() and path.is_file() and
                  (path.name == "README.md" or rel in texts))
        numbers = sorted(int(row["chapter"]) for row in rows if row["volume"] == volume)
        check("continuous_chapters:" + str(volume), numbers == list(range(1, len(numbers) + 1)))
    for failure in growth_errors(baseline["chapters"], rows):
        check(failure, False)
    check("nondecrease_checked", not growth_errors(baseline["chapters"], rows))
    for label, ok in factual_checks(texts):
        check(label, ok)
    result = summary(rows)
    result.update({"verifier": "verify_nine_volume_integrated.py", "baseline_commit": source,
                   "checks_run": checks, "checks_failed": len(failures),
                   "result": "FAIL" if failures else "PASS", "failures": failures,
                   "historical_seven_volume_replay": "NOT_RUN (separate baseline checkout required)"})
    return result


def refresh(root: Path, baseline: dict, manifest: dict, additions: list[str]) -> dict:
    rows = {row["path"]: row for row in manifest["chapters"]}
    for rel in additions:
        chapter_id(rel)
        if rel in rows:
            raise ValueError("already enrolled: " + rel)
        rows[rel] = record(rel, safe_path(root, rel).read_bytes())
    updated = [record(rel, safe_path(root, rel).read_bytes(), old["kind"])
               for rel, old in sorted(rows.items())]
    result = dict(manifest, chapters=updated, summary=summary(updated))
    outcome = verify(root, baseline, result)
    if outcome["result"] != "PASS":
        raise ValueError("manifest not written; verification failed:\n" + "\n".join(outcome["failures"]))
    target = safe_path(root, MANIFEST)
    temporary = target.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(target)
    return outcome


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--refresh-manifest", action="store_true")
    parser.add_argument("--add", action="append", default=[], metavar="REVIEWED_CHAPTER_PATH")
    args = parser.parse_args(argv)
    try:
        baseline, manifest = load_document(ROOT, BASELINE), load_document(ROOT, MANIFEST)
        if args.add and not args.refresh_manifest:
            parser.error("--add requires --refresh-manifest")
        result = refresh(ROOT, baseline, manifest, args.add) if args.refresh_manifest else verify(ROOT, baseline, manifest)
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        result = {"result": "FAIL", "checks_run": 0, "checks_failed": 1, "failures": [str(exc)]}
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        for failure in result["failures"]:
            print("FAIL " + failure)
        print("{result}: {checks_run} checks, {checks_failed} failed; official_hanzi={n}".format(
            **result, n=result.get("official_hanzi", "NOT_COMPUTED")))
    return int(result["result"] != "PASS")


if __name__ == "__main__":
    raise SystemExit(main())
