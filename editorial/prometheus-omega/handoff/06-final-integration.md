# Ω-XH06 / 唯一最终整合｜完整独立提示词

将本文件全文作为新任务输入；不假设执行者拥有此前对话。以下范围来自已交付后真实剩余工作。

## 1. 唯一任务ID及执行目标

Ω-XH06 / 唯一最终整合。由GPT-6.2 Extra High接收01—05真实成果，保护已交付作品、事实与字数，完成一次普通主支发布；不需要第二次Pro，不重新发起全书文学大审稿。

## 2. 实际仓库、基准SHA和分支

文学仓 https://github.com/LYL-Z/the-memory-reading-notes ，默认main，已公开内容基准 `ff50e3783a5f024d502d022e9d87ab9312494254`（PR #112）；事实仓 https://github.com/LYL-Z/the-memory ，默认master，工具合并基准 `5ad150ff05f0acd1df32c45ad8009c167afd3a01`。原始事实不可变基线 `ef33c98d63b88283e840f5414db154eb9118c4e4`。先fetch并核对实时默认分支和未提交内容；从已验证的最新main建下述独立分支，确认公开内容基准是祖先，不把后来已合入的成果回退到旧SHA。不要要求作者重新说明此前对话。 分支：`integration/omega-extra-high-final`。汇总01—05的真实PR、HEAD和树，正常合并或按清晰取舍cherry-pick，不用不存在的提交名。

## 3. 已完成成果与禁止重复事项

已交付151个正式单元、945,229官方汉字：I—VII135章864,943；VIII001—013共66,450；IX001—003共13,836。VIII的M通信与婚姻、D1救援、B1国庆、B3计量盛世、四个梦、L四十年婚姻及B4岁朝均已有完整故事；前七部已改I017、II012、III007/014、IV005、V009、VI011、VII012。IX002/003是明确署名层的AI新增随笔。不要重复这些创作，不重新融合旧三稿、VIII旧设计或试写，不重建全书审稿体系。

## 4. 本任务的文学或工程功能

把分工成果变成一个可阅读、可复算、来源明确的正式版本，并结束本工程。你的工作是最终选择和接缝修复，不是为证明独立再推翻全部成熟艺术设计。

## 5. 必须精读的具体输入

先读 `AGENTS.md`、`editorial/creative-charter/OPERATING-RULES.md`、`editorial/prometheus-omega/REPORT.md`、`artistic-decisions.md`、`coverage.tsv`、`canon.json`（后四个同属editorial/prometheus-omega目录），以及 `editorial/prometheus-omega/author-authorization-20261205.md` 中与你工作相关的授权。按下列目标精读，不把目录、搜索命中或哈希当全文阅读。 全文读01的六章改稿及其真实diff、02—05所有交付小说/随笔、各自handoff-results与新增接口/代码/来源；按实际接缝读既有章节。完整读 `editorial/prometheus-omega/world-continuity.md`、当前MASTERPLAN相关新增部分、`scripts/verify_nine_volume_integrated.py`的清单入口、ENGINEERING及相关CI。既有151单元除有具体影响的接缝外继承本轮证据，不能宣称全部重读。

## 6. 继承的研究结论与艺术裁决

继承已落实的判断：人物可以相互喜欢，同时有各自正在完成的事；朋友不能轮流用同一种声音训诫主人公；快乐、能力、财富与爱情应有真实兑现，不强制配套失败或死亡。非线性要改变具体理解，不强迫所有世界共享同一物件或形式。科学规则必须改变人物行动。研究详见 `research/prometheus-omega/literary-research.md`，各原著大多只读了指定选段；不得改称全本通读。 只因具体文本、事实、数学或接口证据拒绝/修复内容；普通审美分歧不能无期限阻止交付。允许保留原文和新作不同的声音。未完成现实实验、真人盲读或出版许可不能写成已完成，也不凭空新增技术合并审批。

## 7. 代表性正文或实现

保留根代理003/004/007、012/013等已定作品及现行CTH有限模型，继承当前九部验证、历史回放与原事实890blob保护。以canon_reader导出阅读本，保持世界、时期、非虚构来源定位与离线边界。

## 8. 尚未完成的具体工作

核对01—05确有完整交付；接收01的既有章和canon；把02—05的finished完稿按可读顺序移入正式VIII连续新编号与IX004等新编号，记录旧路径→正式路径映射，不重新编号001—013或既有135章。统一少量新增科学/世界规则、人物年龄、阶段与因果接口，修复真实冲突。更新根README、VIII/IX入口、canon、coverage、state和一份最终报告，完成主支合并及合并后核验。

## 9. 创作自由

可以为接缝新增有价值正文、调整新单元读序、修复已发现的错误；可以舍弃真正重复的交付片段，但不得用全书统计增长掩盖某个既有章缩短。不要为方便合并把科学反例或事实保护删掉。不要自发召集新一轮审稿网络。

## 10. 事实与安全边界

作者已授权实际创作、必要研究、工具改进、提交、PR及符合条件的正常合并；无需另请一次Pro。事实仓原始文件不改，虚构不回写；I—VII普通L1动作对白可重构，真实第三人的重大经历、关系、私密心理不得无据当事实。VIII明确区分梦、反事实与真实物理；成年原创人物可有非露骨亲密，未成年人不性化。IX001与原文备份原字节保留，AI新思想须标注。保留全部历史、保护句与身份订正；不强推、不付费、不外部部署，不向搜索引擎发送私人档案。

## 11. 字数要求

原计数器 `scripts/hanzi_count.py` 不改。每个已有正式章节、每卷及全书，均不得低于公开内容基准 `ff50e3783a5f024d502d022e9d87ab9312494254` 的canon数值；这比本轮最初136单元基线更严格，不能只靠老基线PASS宣称守住151单元。不设机械增幅或字数上限，不用重复、标题、注释、研究和候选充数。新增完稿在整合者正式登记之前单列，不能提前计入现行正典。

## 12. 独立写入范围

拥有最终文学仓整合分支的正式正文登记、必要接缝修复、MASTERPLAN采用增补、科学资产整合、当前README/state/coverage/CI与最终报告；尊重01—05分支原件与事实仓不可变源。必要时将已移入正文的finished目录移除并保留Git历史及映射，避免出现第二套现行正典。

## 13. 接口与依赖

必须收到01—05实际成果后才宣布全链收口；缺项明确是未完成，不虚构后台执行。02的interface是05跨域内容前置，03的皇家后继不得与05结局冲突。无法联系某任务时可在当前授权内补完具体缺项，但不能只发新的无限待办替代最终整合。

## 14. 必须交付的实际内容

唯一正式版本、逐卷/逐章官方前后数、确切来源与真实阅读覆盖、必要新科学代码与结果、可离线连续阅读的成品、已验证主支PR和SHA、有限完成报告。报告先给作品和最值得阅读的内容，再给研究与工程证据；明确实际模型/工具、未执行事项，禁止世界级认证。

## 15. 验证方法

对实际新写和改动全文自读，核对接缝、年龄、空间、人物知情、世界与来源。运行官方计数及 `git diff --check`。当前已登记稿运行 `python scripts/verify_nine_volume_integrated.py --json`；Python用 `python -m unittest discover -s scripts -p 'test_*.py' -v`；科学代码有改动才追加相关Node回归与独立反例，不为凑数重跑无关测试。不得改旧计数器、冻结清单、作者原文或削弱断言以求PASS。文学判断与机器验证分别报告。 额外运行公开交付下限检查：用Python导入scripts中的verify_nine_volume_integrated，以 `json.loads(git show ff50e3783a5f024d502d022e9d87ab9312494254:editorial/prometheus-omega/canon.json)` 的chapters为before，对当前canon调用growth_errors，要求空列表；同时逐字节比对该提交中的IX001与作者备份。执行 `python scripts/replay_frozen_canon.py` 仅作为1108项历史证据；事实仓运行 `python scripts/memory_context.py verify-source --baseline ef33c98d63b88283e840f5414db154eb9118c4e4`。有新科学测试时明确加入CI执行，不让未被工作流调用的文件假称远端通过。导出后核对章节目标、标签、正文内容和无外部资源。

可直接运行的151单元下限检查：

```sh
python - <<'PY_FLOOR'
import json, subprocess, sys
sys.path.insert(0, 'scripts')
import verify_nine_volume_integrated as V
ref = 'ff50e3783a5f024d502d022e9d87ab9312494254'
prior = json.loads(subprocess.check_output(
    ['git', 'show', ref + ':editorial/prometheus-omega/canon.json'], text=True))
current = V.load_document(V.ROOT, V.MANIFEST)
errors = V.growth_errors(prior['chapters'], current['chapters'])
assert not errors, errors
print('PASS: all previously delivered 151 units and every volume remain nondecreasing')
PY_FLOOR
```

## 16. 完成条件与停止点

全部任务范围已经写成并采纳/有证据裁决；每个原有151单元及各卷不减，真实事实与IX原稿完好，必要本地/远端CI成功，main读回验证，最终成品和报告已交付。至此结束。不再自动开启下一轮全书审稿、不要求第二次Pro、不把未来无限可写内容重新列为本工程未完成。

## 17. Git提交与合并流程

在最新main上建隔离整合分支，检查每个交付的实际改动范围，普通merge或有记录cherry-pick，解决冲突而不覆盖他人结果。正常提交并开最终PR；读取最终head的CI、审查意见和预期合并状态，有具体阻断就修复。CI通过后按作者已授予的权限正常合并，禁止force push。fetch默认分支，重新运行当前正文完整性和受影响回归，核对Git树、官方数与事实原稿；远端main SHA、PR和CI链接写入最终交付。报告中的内容基准、曾经的合并SHA和当前HEAD须分清，不制造自引用版本号。
