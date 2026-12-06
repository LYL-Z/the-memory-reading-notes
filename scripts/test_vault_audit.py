"""A new inventory must not destroy reading evidence or index technical secrets."""
import contextlib
import io
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path

import vault_audit as V


class VaultAuditRegressionTests(unittest.TestCase):
    def test_rescan_preserves_receipts_and_excludes_technical_paths(self):
        with tempfile.TemporaryDirectory() as d:
            base = Path(d)
            source, output = base / "facts", base / "derived"
            source.mkdir()
            (source / "家庭").mkdir()
            (source / "家庭" / "资料.md").write_text("# 原始材料\n一段事实资料。", encoding="utf-8")
            (source / ".git").mkdir()
            (source / ".git" / "credential.txt").write_text("must-not-be-indexed")
            (source / "external.md").symlink_to(source / "家庭" / "资料.md")
            private = output / "private_index"
            private.mkdir(parents=True)
            receipt = private / "read_receipts.jsonl"
            original = b'{"coverage":"close-read-full","relative_path":"original.md"}\n'
            receipt.write_bytes(original)
            with contextlib.redirect_stdout(io.StringIO()):
                result = V.audit(source, output)
                V.audit(source, output)
            self.assertEqual(receipt.read_bytes(), original)
            self.assertEqual(result["vault_file_count"], 1)
            inventory = [json.loads(line) for line in (private / "inventory.jsonl").read_text().splitlines()]
            self.assertEqual([row["relative_path"] for row in inventory], ["家庭/资料.md"])
            self.assertTrue((private / "scan_receipts.jsonl").exists())
            with sqlite3.connect(private / "vault.db") as db:
                self.assertEqual(db.execute("select count(*) from files").fetchone()[0], 1)

    def test_output_cannot_write_inside_source(self):
        with tempfile.TemporaryDirectory() as d:
            source = Path(d)
            with self.assertRaisesRegex(ValueError, "disjoint"):
                V.audit(source, source / "derived")
            self.assertEqual(list(source.iterdir()), [])

    def test_output_symlink_cannot_redirect_writes_into_source(self):
        with tempfile.TemporaryDirectory() as d:
            base = Path(d)
            source, output = base / "facts", base / "derived"
            source.mkdir()
            output.mkdir()
            (output / "private_index").symlink_to(source, target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "symlinks"):
                V.audit(source, output)
            self.assertEqual(list(source.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
