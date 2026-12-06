# 九部正典与本地资料工具

本轮基线：文学仓 `f781097b5e02590ef61faa85acd7598e26f6f060`。I–VII 为 135 章、854,867 官方汉字；VIII 正式正文为零；IX 已有一章为 8,125 官方汉字。九部初始共 136 个正式单元、862,992 官方汉字。IX 的备份、事实核查、研究与README均未计入。

## 当前验收

```bash
python scripts/verify_nine_volume_integrated.py --json
python -m unittest discover -s scripts -p 'test_*.py' -v
```

唯一正式正文目录仍是 `manuscript/`；机器入口为本目录 `canon.json`。`baseline.json` 和 `baseline-chapters.tsv` 保存本次起点，不随创作改写。验证器从基线Git提交重读原始内容，验证基线清单完整、逐章哈希与计数；当前清单逐章比对，逐章、逐卷及全书不得净减。README、世界书、研究、候选与旧快照不参加统计。检查拒绝目录穿越、符号链接、重复章号、重复正文、未登记正文、乱码、冲突及候选元信息。

正文经实际审读后才更新清单。已有章修改：

```bash
python scripts/verify_nine_volume_integrated.py --refresh-manifest
```

新增章须显式登记；工具不会扫描整个仓库自动提升候选地位。例如：

```bash
python scripts/verify_nine_volume_integrated.py --refresh-manifest \
  --add manuscript/volume-08/001.md \
  --add manuscript/volume-09/002-文章名.md
```

新VIII必须是反事实小说正文；新IX默认标为AI协助非虚构，不能冒充作者原始文章。清单中的类型是作品归属说明，不等于现实事实核实。若有必要拆并既有章节，应另作具有明确映射的迁移；本轮没有启用删除既有章来规避逐章不减的快捷选项。

官方 `scripts/hanzi_count.py` 原字节未改，继续统计其既定Unicode汉字范围，排除现行算法识别的frontmatter、ATX标题、三反引号代码围栏和HTML注释。它不是词数、字素数或全部Unicode CJK字符计数器；本轮不偷换统计口径。哈希沿用历史CRLF转LF规则；Git基线对象另从固定提交读取，Windows换行不应制造正文变更。

## 事实断言与历史回放

符雄辉女性、刘逸凡与刘弈帆不同、五处保护句、V4-007七字、V3-013无幽灵对白、V7-016新加坡二十七人和两个历史候选排除，均继续执行原七卷断言。刘逸凡两个定点出现次数仍保持15、9，没有为新稿放宽标准。它们是既有定点回归证据，不能证明全部现实事实已经核实。

七卷旧脚本和其V1.3表原字节不变。旧脚本直接检验增长后的当前稿会因冻结哈希不同而失败，因此历史与现行验收分开运行：

```bash
python scripts/replay_frozen_canon.py
```

该命令只提取固定Git提交中所需135章与原验证脚本，放入临时目录真实执行，报告 `current_manuscript_checked: false`。当前稿由九卷验证器检查。CI需完整Git历史（`fetch-depth: 0`），否则不能声称完成基线重算。新自动工作流为 `nine-volume-integrity.yml`；七卷旧工作流退为手动历史回放，六卷历史证据继续保留。

## 已修复的真实资料审计缺陷

旧 `scripts/vault_audit.py` 每次扫描以写模式截断 `read_receipts.jsonl`，可能丢掉之后积累的人工/代理精读记录；扫描全文也不应冒称精读。现在扫描凭据独立写到 `scan_receipts.jsonl`，原精读凭据原字节保留。索引先写临时文件，成功后再替换；发生扫描错误保留旧索引。技术目录、隐藏目录、符号链接不进入全文索引；输出目录与事实源必须分离，不能借输出符号链接写回事实源。硬编码Windows路径改为显式参数和可移植默认路径。

```bash
python scripts/vault_audit.py --vault ../the-memory --studio /absolute/separate/local-output
```

这是本地派生索引，可含个人材料；它不进行网络请求或公开导出。日常按需取材优先使用事实仓新增 `scripts/memory_context.py`，无需全量建立第二套资料平台。

## 离线阅读与导出

`scripts/canon_reader.py` 只从已登记并通过验证的正典导出离线HTML阅读本；它不扫描候选稿，不从事实仓取材，不调用网络。目录、章节跳转、系统明暗样式和打印样式均为本地HTML/CSS，不含脚本或外部字体。源文本中的HTML只按文字显示，frontmatter中的世界、时期、边界和成文说明经允许列表转义展示，来源路径仅作文字定位、不自动读取；其余元数据与注释不进入读本；这是保守文字排版，不是完整Markdown/公式排版引擎。使用浏览器查找即可全文检索所选卷。

```bash
python scripts/canon_reader.py --volume 8 --output ../volume08-reading-copy.html
python scripts/canon_reader.py --volume 8 --volume 9 --output ../volumes08-09-reading-copy.html
```

输出必须为仓库之外、尚不存在的`.html`文件，拒绝符号链接与覆盖。每份正文在验证后、读取时再次比较清单哈希，避免验证后文件变化被悄悄导出。源仓库文件零改写。快照注明导出时HEAD及当前清单来源，不把尚未提交的已登记稿误称为该Git提交中的原字节。四项实际边界测试覆盖可执行标记、覆盖、路径重定向和必要阅读语境保留；实际第八部导出验证随后随正式登记执行。

## 初始辅助分支验证与最终入口

- 基线七卷历史检查：1108项，0失败，854,867汉字。
- 九卷初始验收：1259项，0失败，862,992汉字。
- 初始回归11项通过；加入阅读工具后现行15项通过，覆盖隐蔽缩章、缺章、同号副本、换行一致性、历史事实误改、穿越/符号链接、重复扫描保留精读凭据与安全导出。
- CTH独立Node24任务运行24项回归（原21项加有限能量账3项）。复算结果中的`sourceBaselineCommit`表示本轮固定源基线，`executionHead`表示实际执行时HEAD，模型、脚本和主方案另留SHA-256；不能把两种提交含义混同，也不限制设计文档只能小于演示编码器的记录长度。
- 辅助分支初验不等于最终远端结果；最终现行总数、CI、PR与合并证据统一见[本轮报告](REPORT.md)，避免旧PASS冒充当前通过。
