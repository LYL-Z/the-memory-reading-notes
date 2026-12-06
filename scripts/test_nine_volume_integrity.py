"""Regression tests for path boundaries, hidden decreases and inherited facts."""
import copy
import json
import tempfile
import unittest
from pathlib import Path

import hanzi_count as H
import verify_nine_volume_integrated as V


class CanonIntegrityTests(unittest.TestCase):
    def test_official_counter_is_unchanged(self):
        H.self_test()
        text = "---\ntitle: 研究标题\n---\n# 正式章题\n正文四字。\n<!-- 注释 -->\n```\n代码汉字\n```\n"
        self.assertEqual(H.hanzi_count(text), 4)

    def test_path_traversal_and_noncanonical_spelling_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            for path in ("/tmp/x", "../x", "manuscript/../../x", "a\\b", "a//b", "./a"):
                with self.subTest(path=path), self.assertRaises(ValueError):
                    V.safe_path(Path(d), path)

    def test_symlink_parent_rejected_even_when_target_is_inside_root(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root / "actual").mkdir()
            (root / "link").symlink_to(root / "actual", target_is_directory=True)
            with self.assertRaises(ValueError):
                V.safe_path(root, "link/chapter.md")

    def test_renamed_identical_prose_does_not_create_new_chapter_identity(self):
        row = V.record("manuscript/volume-09/001-first.md", b"# Title\nhello", "author_nonfiction")
        other = dict(row, path="manuscript/volume-09/001-second.md")
        doc = {"schema": 1, "chapters": [row, other], "summary": V.summary([row, other])}
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root / "test.json").write_text(json.dumps(doc), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "duplicate"):
                V.load_document(root, "test.json")

    def test_recomputed_manifest_cannot_hide_chapter_decrease(self):
        old = V.record("manuscript/volume-01/001.md", "# 标题\n原始正文六字".encode())
        short = V.record(old["path"], "# 标题\n正文".encode())
        extra = V.record("manuscript/volume-01/002.md", ("# 新章\n" + "故事" * 100).encode())
        failures = V.growth_errors([old], [short, extra])
        self.assertTrue(any("chapter shrank" in f for f in failures))
        self.assertFalse(any("volume shrank" in f for f in failures))

    def test_missing_chapter_is_not_compensated_by_extra_volume(self):
        old = V.record("manuscript/volume-01/001.md", "# 标题\n原文".encode())
        new = V.record("manuscript/volume-08/001.md", ("# 新章\n" + "故事" * 100).encode())
        self.assertTrue(any("baseline chapter missing" in f for f in V.growth_errors([old], [new])))

    def test_crlf_matches_historical_hash_policy(self):
        rel = "manuscript/volume-08/001.md"
        self.assertEqual(V.record(rel, "# 标题\n正文\n".encode()),
                         V.record(rel, "# 标题\r\n正文\r\n".encode()))

    def test_all_historical_factual_guards_still_detect_substitution(self):
        baseline = V.load_document(V.ROOT, V.BASELINE)
        texts = {r["path"]: (V.ROOT / r["path"]).read_text(encoding="utf-8")
                 for r in baseline["chapters"] if r["volume"] < 8}
        self.assertTrue(all(ok for _, ok in V.factual_checks(texts)))
        changed = copy.copy(texts)
        changed["manuscript/volume-06/012.md"] = changed["manuscript/volume-06/012.md"].replace("刘逸凡", "刘弈帆", 1)
        checks = dict(V.factual_checks(changed))
        self.assertFalse(checks["liuyifan_not_substituted:012"])
        for path, protected in V.LEGACY.PROTECTED:
            changed = copy.copy(texts)
            changed[path] = changed[path].replace(protected, "")
            self.assertFalse(dict(V.factual_checks(changed))["protected:" + path])


if __name__ == "__main__":
    unittest.main()
