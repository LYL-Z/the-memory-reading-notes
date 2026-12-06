"""Protect exported reading copies against executable source and overwrite."""
import tempfile
import unittest
from pathlib import Path

import canon_reader as R


class CanonReaderBoundaryTests(unittest.TestCase):
    def test_reader_context_survives_without_loading_paths_or_private_fields(self):
        source = ('---\nworld: W1\nperiod: 独立梦叶\nboundary: <script>bad()</script>\n'
                  'sources: ../../untrusted.md\nprivate: PRIVATE_VALUE\n---\n# 标题\n\n正文')
        row = {"volume": 8, "chapter": "008", "title": "标题", "path": "chapter.md",
               "kind": "counterfactual_novel", "official_hanzi": 2}
        result = R.render([row], {"chapter.md": source}, "a" * 40)
        self.assertIn('世界：W1', result)
        self.assertIn('时期：独立梦叶', result)
        self.assertIn('&lt;script&gt;bad()', result)
        self.assertNotIn('<script>', result)
        self.assertNotIn('PRIVATE_VALUE', result)
        self.assertIn('../../untrusted.md', result)
        self.assertIn('未附完整研究附件', result)
        with self.assertRaises(ValueError):
            R.reader_metadata('---\nworld: >\n  lost\n---\n正文')

    def test_source_markup_is_text_not_an_executable_document(self):
        result = R.paragraphs('---\nsecret: hidden\n---\n# Title\n\n<script>alert(1)</script>\n\n<!-- hidden -->\n\n正文')
        self.assertNotIn('<script>', result)
        self.assertIn('&lt;script&gt;', result)
        self.assertNotIn('secret:', result)
        self.assertNotIn('hidden', result)
        self.assertIn('正文', result)

    def test_existing_copy_and_canonical_directory_cannot_be_overwritten(self):
        with tempfile.TemporaryDirectory() as folder:
            base = Path(folder)
            repo = base / 'repo'
            repo.mkdir()
            with self.assertRaises(ValueError):
                R.write_output(repo, repo / 'reader.html', 'no')
            target = base / 'reader.html'
            R.write_output(repo, target, 'first')
            with self.assertRaises(FileExistsError):
                R.write_output(repo, target, 'replacement')
            self.assertEqual(target.read_text(), 'first')

    def test_output_parent_symlink_cannot_redirect_export(self):
        with tempfile.TemporaryDirectory() as folder:
            base = Path(folder)
            repo = base / 'repo'
            repo.mkdir()
            alias = base / 'alias'
            alias.symlink_to(repo, target_is_directory=True)
            with self.assertRaises(ValueError):
                R.write_output(repo, alias / 'reader.html', 'no')


if __name__ == '__main__':
    unittest.main()
