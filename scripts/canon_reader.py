#!/usr/bin/env python3
"""Export explicitly enrolled, verified prose as an offline HTML reading copy.

No network, external assets, scripts, source writes or automatic enrollment.
The output must be outside the repository and must not already exist.
"""
from __future__ import annotations

import argparse
import html
import json
from pathlib import Path
import re
import sys

import verify_nine_volume_integrated as V


TITLES = {1: "现在有人回头", 2: "名单上的人", 3: "家里的另一种时间",
          4: "叫我名字的人", 5: "换座之后", 6: "未写完的纸",
          7: "远方不是结尾", 8: "复数", 9: "作者的思考"}
KINDS = {"real_life_novel": "依据现实与文学重构的小说",
         "counterfactual_novel": "独立反事实与虚构未来",
         "author_nonfiction": "作者原稿及已采纳附录",
         "assisted_nonfiction": "AI依据作者授权新增的研究随笔"}


def reader_metadata(text: str) -> dict[str, str]:
    """Read only the current canon's flat, reader-facing scalar fields.

    Source paths are display text only: never open or fetch them. Unsupported
    multiline values fail explicitly instead of silently losing the context.
    """
    match = re.match(r"\A---\r?\n(.*?)\r?\n---\r?\n", text, re.S)
    if not match:
        return {}
    allowed = {"world", "period", "boundary", "authorship", "sources"}
    result = {}
    for line in match[1].splitlines():
        if line[:1].isspace():
            continue
        key, sep, value = line.partition(":")
        if not sep or key not in allowed:
            continue
        value = value.strip()
        if key in result or value in {"|", ">", "|-", ">-", "|+", ">+"}:
            raise ValueError("unsupported reader metadata field: " + key)
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        result[key] = value
    return result


def paragraphs(text: str) -> str:
    """Conservative text rendering: source markup is never executable HTML."""
    text = re.sub(r"\A---\r?\n.*?\r?\n---\r?\n", "", text, count=1, flags=re.S)
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"\A\s*# [^\n]*\n", "", text, count=1)
    pieces = []
    for block in re.split(r"\n\s*\n", text.strip()):
        if not block:
            continue
        escaped = html.escape(block)
        heading = re.fullmatch(r"#{1,6}\s+([^\n]+)", block.strip())
        if heading:
            pieces.append("<h3>" + html.escape(heading[1]) + "</h3>")
        elif block.strip() in {"＊", "* * *", "---"}:
            pieces.append('<hr aria-label="场景转换">')
        else:
            pieces.append("<p>" + escaped.replace("\n", "<br>\n") + "</p>")
    return "\n".join(pieces)


def render(rows: list[dict], texts: dict[str, str], source_commit: str) -> str:
    contents, sections = [], []
    for row in rows:
        anchor = f"v{row['volume']}-{row['chapter']}"
        label = f"第{row['volume']}部 · {row['chapter']} · {row['title']}"
        contents.append(f'<li><a href="#{anchor}">{html.escape(label)}</a></li>')
        context = f"{TITLES[row['volume']]} · {KINDS[row['kind']]} · {row['official_hanzi']:,} 官方汉字"
        metadata = reader_metadata(texts[row["path"]])
        details = []
        for field, caption in (("world", "世界"), ("period", "时期"), ("boundary", "小说边界"),
                               ("authorship", "成文说明")):
            if metadata.get(field):
                details.append('<p class="note">' + caption + '：'
                               + html.escape(metadata[field]) + '</p>')
        source = ('<p class="note">来源记录（仓库相对路径）：'
                  + html.escape(metadata["sources"])
                  + '。本阅读快照未附完整研究附件。</p>') if metadata.get("sources") else ''
        sections.append(f'<article id="{anchor}">\n<header><p class="eyebrow">{html.escape(context)}</p>'
                        f'<h2>{html.escape(row["title"])}</h2>' + '\n'.join(details) + '</header>\n'
                        + paragraphs(texts[row["path"]])
                        + '\n<footer>' + source + '<a href="#contents">回到目录</a></footer></article>')
    total = sum(r["official_hanzi"] for r in rows)
    return '''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>时间的复数人称 · 阅读本</title>
<style>
:root { color-scheme: light dark; }
body { margin:0; background:#f7f4ec; color:#242b31; font-family:"Songti SC","Noto Serif CJK SC",serif; }
main { max-width:38em; margin:auto; padding:3rem 1.35rem 6rem; }
h1 { font-size:2.2rem; line-height:1.4; letter-spacing:.06em; margin:.6rem 0 1rem; }
h2 { font-size:1.8rem; line-height:1.5; margin:.4rem 0 2rem; }
h3 { margin-top:2.4rem; font-size:1.2rem; }
p { font-size:1.08rem; line-height:2; margin:0 0 1.15em; overflow-wrap:anywhere; }
.eyebrow, .note, footer { font-family:system-ui,sans-serif; font-size:.83rem; line-height:1.7; color:#5e676d; }
a { color:#265c67; text-underline-offset:.2em; }
nav { margin:2.4rem 0 4rem; border-top:1px solid #aeb5b3; padding-top:1rem; }
nav ol { padding-left:1.4rem; } nav li { padding:.35rem 0; line-height:1.6; }
article { padding-top:2.8rem; margin-top:3rem; border-top:1px solid #b7bdb8; scroll-margin-top:1rem; }
footer { margin:3rem 0 1rem; } hr { width:3em; border:0; border-top:1px solid #9caba9; margin:2.4rem auto; }
@media (prefers-color-scheme:dark) { body{background:#1c2226;color:#e2e3dc} a{color:#9dced0} .eyebrow,.note,footer{color:#afb9bb} }
@media print { body{background:white;color:black} main{max-width:none;padding:0} nav,footer{display:none} article{break-before:page;border:0;margin:0} a{color:inherit} p{font-size:11pt;line-height:1.8} }
</style></head><body><main>
<p class="eyebrow">时间的复数人称 / 离线阅读本</p>
<h1>时间的复数人称</h1>
''' + f'<p class="note">{len(rows)}篇 · {total:,}官方汉字。只导出已验证的正式正典。可使用浏览器查找或打印；研究、旧稿和未登记章节不进入本阅读本。</p>\n' \
        + '<nav id="contents" aria-label="章节目录"><h2>目录</h2><ol>' + "\n".join(contents) + '</ol></nav>\n' \
        + "\n".join(sections) \
        + f'<p class="note">导出时Git HEAD：{html.escape(source_commit)}。正文取自已验证清单及对应的当前文件，可包含已登记但未提交的修改。本文件为阅读快照；现行版本以仓库manuscript与正典清单为准。</p>' \
        + '</main></body></html>\n'


def write_output(root: Path, target: Path, content: str) -> None:
    absolute = target.absolute()
    if absolute.suffix.lower() != ".html":
        raise ValueError("output must have .html suffix")
    for path in (absolute, *absolute.parents):
        if path.is_symlink():
            raise ValueError("output must not follow symlinks")
    if absolute.resolve().is_relative_to(root.resolve()):
        raise ValueError("reading copies must be outside the source repository")
    # Exclusive creation avoids both accidental replacement and a symlink race
    # at the final path. The caller chooses an existing trusted parent directory.
    with absolute.open("x", encoding="utf-8") as stream:
        stream.write(content)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--volume", type=int, choices=range(1, 10), action="append",
                        help="repeat to include several volumes; default: all nine")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(argv)
    try:
        baseline = V.load_document(V.ROOT, V.BASELINE)
        manifest = V.load_document(V.ROOT, V.MANIFEST)
        validation = V.verify(V.ROOT, baseline, manifest)
        if validation["result"] != "PASS":
            raise ValueError("canon verification failed: " + "; ".join(validation["failures"]))
        volumes = set(args.volume or range(1, 10))
        rows = [r for r in manifest["chapters"] if r["volume"] in volumes]
        if not rows:
            raise ValueError("selected volumes have no enrolled prose")
        texts = {}
        for row in rows:
            raw = V.safe_path(V.ROOT, row["path"]).read_bytes()
            # Reject a source edited between verification and rendering.
            if V.record(row["path"], raw, row["kind"]) != row:
                raise ValueError("source changed during export: " + row["path"])
            texts[row["path"]] = raw.decode("utf-8")
        import subprocess
        head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=V.ROOT, text=True).strip()
        result = render(rows, texts, head)
        write_output(V.ROOT, args.output, result)
        print(json.dumps({"result": "PASS", "chapters": len(rows),
                          "official_hanzi": sum(r["official_hanzi"] for r in rows),
                          "output": str(args.output.absolute()),
                          "source_manifest": V.MANIFEST, "source_files_written": 0}, ensure_ascii=False))
        return 0
    except (OSError, ValueError, KeyError) as exc:
        print(json.dumps({"result": "FAIL", "error": str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
