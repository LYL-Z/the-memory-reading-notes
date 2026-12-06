"""Regressions for lost prose, post-XH shrinkage and controlled-public mixups."""
import copy
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

import genesis_delivery as G
import verify_nine_volume_integrated as V


class GenesisDeliveryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / "finished").mkdir()
        self.path = self.root / "finished" / "story.md"
        self.path.write_text("# 一整部小说\n\n" + "他们沿着河走，看见各家的灯。\n\n" * 1000
                             + "最后一夜，她把灯留在门口，等他回来。\n", encoding="utf-8")
        self.unit = {"id": "GEN-W2-01", "path": "finished/story.md", "volume": 8,
                     "world": "W2", "kind": "counterfactual_novel",
                     "completion": "complete", "publication": "controlled"}

    def tearDown(self):
        self.temp.cleanup()

    def inventory(self, *units):
        return {"schema": 1, "units": list(units or [self.unit])}

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.root), *args], stderr=subprocess.PIPE).decode().strip()

    def commit(self):
        self.git("add", ".")
        self.git("commit", "-qm", "test snapshot")
        return self.git("rev-parse", "HEAD")

    def test_full_git_readback_rejects_lost_long_manuscript_ending(self):
        self.git("init", "-q")
        self.git("config", "user.name", "Delivery Test")
        self.git("config", "user.email", "delivery@example.invalid")
        sealed = G.seal(self.root, self.inventory())
        complete = self.commit()
        tree = self.git("rev-parse", complete + "^{tree}")
        self.assertEqual(G.readback(self.root, sealed, complete, tree)["result"], "PASS")
        # An unchanged title and thousands of retained lines must not hide a lost ending.
        self.path.write_text(self.path.read_text().split("最后一夜")[0], encoding="utf-8")
        truncated = self.commit()
        with self.assertRaisesRegex(ValueError, "stale or altered"):
            G.readback(self.root, sealed, truncated)
        with self.assertRaisesRegex(ValueError, "published tree differs"):
            G.readback(self.root, sealed, complete, "0" * 40)

    def test_git_readback_rejects_missing_file_in_an_otherwise_valid_commit(self):
        self.git("init", "-q")
        self.git("config", "user.name", "Delivery Test")
        self.git("config", "user.email", "delivery@example.invalid")
        sealed = G.seal(self.root, self.inventory())
        self.commit()
        self.git("rm", self.unit["path"])
        self.git("commit", "-qm", "lost manuscript")
        with self.assertRaisesRegex(ValueError, "missing regular Git blob"):
            G.readback(self.root, sealed, self.git("rev-parse", "HEAD"))

    def test_same_blob_as_git_symlink_is_not_a_delivered_regular_manuscript(self):
        self.git("init", "-q")
        self.git("config", "user.name", "Delivery Test")
        self.git("config", "user.email", "delivery@example.invalid")
        sealed = G.seal(self.root, self.inventory())
        self.commit()
        blob = sealed["units"][0]["git_blob_sha1"]
        self.git("update-index", "--cacheinfo", "120000," + blob + "," + self.unit["path"])
        self.git("commit", "-qm", "same bytes in an unsafe tree mode")
        with self.assertRaisesRegex(ValueError, "symlinks/submodules excluded"):
            G.readback(self.root, sealed, self.git("rev-parse", "HEAD"))

    def test_156_unit_floor_catches_new_xh_chapter_shrink_despite_total_growth(self):
        prior = json.loads(G.git_bytes(V.ROOT, G.GENESIS_BASELINE, V.MANIFEST))
        rows = copy.deepcopy(prior["chapters"])
        next(r for r in rows if r["path"] == "manuscript/volume-08/014.md")["official_hanzi"] -= 1
        next(r for r in rows if r["path"] == "manuscript/volume-08/015.md")["official_hanzi"] += 1000
        public151 = json.loads(G.git_bytes(V.ROOT, "ff50e3783a5f024d502d022e9d87ab9312494254", V.MANIFEST))
        self.assertEqual(V.growth_errors(public151["chapters"], rows), [])
        errors = G.genesis_floor_errors(V.ROOT, rows)
        self.assertTrue(any("014.md" in error and "shrank" in error for error in errors))

    def test_longest_uses_current_competing_volumes_and_strict_inequality(self):
        rows = [{"volume": 2, "official_hanzi": 185847}, {"volume": 8, "official_hanzi": 185847}]
        self.assertFalse(G.longest_status(rows)["satisfied"])
        self.assertEqual(G.longest_status(rows)["minimum_additional_hanzi_to_be_longest"], 1)
        rows[1]["official_hanzi"] += 1
        self.assertTrue(G.longest_status(rows)["satisfied"])
        rows[0]["official_hanzi"] += 1000
        self.assertFalse(G.longest_status(rows)["satisfied"])
        self.assertEqual(G.longest_status(rows)["minimum_additional_hanzi_to_be_longest"], 1000)

    def test_controlled_manuscript_is_sealed_but_cannot_count_as_public_delivery(self):
        sealed = G.seal(self.root, self.inventory())
        self.assertGreater(sealed["summary"]["controlled_prose_hanzi"], 10000)
        self.assertEqual(sealed["summary"]["cleared_prose_hanzi"], 0)
        self.assertEqual(sealed["canon_enrollment"], "NOT_INFERRED")
        self.assertEqual(G.verify(self.root, sealed)["result"], "PASS")
        with self.assertRaisesRegex(ValueError, "controlled prose"):
            G.verify(self.root, sealed, require_public=True)

    def test_unchanged_count_does_not_hide_changed_prose_or_permission_record(self):
        (self.root / "decision.md").write_text("人工决定记录；测试材料。", encoding="utf-8")
        unit = dict(self.unit, publication="cleared",
                    permission={"source": "human_record", "decision_id": "test-only-01", "record": "decision.md"})
        original = self.path.read_text()
        sealed = G.seal(self.root, self.inventory(unit))
        self.assertEqual(G.verify(self.root, sealed, True)["result"], "PASS")
        self.path.write_text(original.replace("河走", "街走", 1), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "stale or altered"):
            G.verify(self.root, sealed)
        self.path.write_text(original, encoding="utf-8")
        (self.root / "decision.md").write_text("该人工决定已撤回。", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "stale or altered"):
            G.verify(self.root, sealed, True)

    def test_name_scan_is_not_a_human_publication_decision(self):
        for permission in ({}, {"source": "name_scan", "decision_id": "none-found", "record": "finished/story.md"}):
            with self.subTest(permission=permission), self.assertRaisesRegex(ValueError, "human decision"):
                G.seal(self.root, self.inventory(dict(self.unit, publication="cleared", permission=permission)))

    def test_explicit_paths_cannot_escape_or_follow_symlinks(self):
        for path in ("../story.md", "/tmp/story.md", "finished/../story.md", "finished//story.md"):
            with self.subTest(path=path), self.assertRaises(ValueError):
                G.seal(self.root, self.inventory(dict(self.unit, path=path)))
        (self.root / "link").symlink_to(self.root / "finished", target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "symlink"):
            G.seal(self.root, self.inventory(dict(self.unit, path="link/story.md")))

    def test_partial_work_and_relabelled_duplicate_cannot_inflate_completed_count(self):
        with self.assertRaisesRegex(ValueError, "partial or planned"):
            G.seal(self.root, self.inventory(dict(self.unit, completion="partial")))
        (self.root / "finished" / "again.md").write_text(self.path.read_text().replace("一整部小说", "换个标题"), encoding="utf-8")
        duplicate = dict(self.unit, id="GEN-W2-02", path="finished/again.md")
        with self.assertRaisesRegex(ValueError, "duplicate complete prose"):
            G.seal(self.root, self.inventory(self.unit, duplicate))

    def test_root_option_resolves_bundle_arguments_without_changing_working_directory(self):
        (self.root / "units.json").write_text(json.dumps(self.inventory()), encoding="utf-8")
        with redirect_stdout(io.StringIO()):
            result = G.main(["--root", str(self.root), "seal", "--inventory", "units.json", "--output", "receipt.json"])
        self.assertEqual(result, 0)
        self.assertTrue((self.root / "receipt.json").is_file())
        with redirect_stdout(io.StringIO()):
            result = G.main(["--root", str(self.root), "verify", "--receipt", "receipt.json"])
        self.assertEqual(result, 0)


if __name__ == "__main__":
    unittest.main()
