# 《时间的复数人称》Ⅰ—Ⅸ

**现行正式正文：151个单元，945,229官方汉字；本轮净增82,237。** 第八部已由设计进入13篇正式小说，前七部8章发生实际创作修改，第九部保留作者原稿并新增两篇明确标注AI研究身份的随笔。此处是当前创作版本，不把完成局部单元说成九部全部定稿。

## 先读作品

- [《共同生活四十年》](manuscript/volume-08/012.md)：从七十岁演贼回到二十八岁搬床，建筑、教具、朋友、女儿和婚姻各有漫长的生活。
- [《岁朝》](manuscript/volume-08/013.md)：皇帝错过的六月，两位老戏主追问二十年前的一场笑；一年一日最终长成共同生活。
- [《请按错一次》](manuscript/volume-08/003.md)与[《明日营业》](manuscript/volume-08/005.md)：从独立反驳与双向挑战，到当地人真正完成维修、过生日、开饭馆。
- [《灯满南城》](manuscript/volume-08/006.md)与[《第二十次国庆》](manuscript/volume-08/007.md)：古代计量、皇家爱情和现代公栈的实际交易与庆典。
- [四种独立爱情人生](manuscript/volume-08/README.md)：008—011分别写合租、礼堂、返乡、交流会，并继续写告白以后的生活。
- [《父亲回来以后》](manuscript/volume-03/007.md)：父亲主动学骑平衡车，输了还想再绕一圈；[《物理和AI之间》](manuscript/volume-07/012.md)把真正的数值学习写进朋友的日常。
- [第九部](manuscript/volume-09/README.md)：保存记录是否等于保存一个人，未来承诺由谁承担，均有独立文章与来源边界。

## 九部正式规模

本次起点为文学仓`f781097b5e02590ef61faa85acd7598e26f6f060`，并非历史PR92或更早草稿。仍使用原字节未改的`scripts/hanzi_count.py`；标题、frontmatter、代码、注释、研究、世界书、候选、读本副本均不计入。

| 卷 | 书名 | 正式单元 | 运行前官方汉字 | 现行官方汉字 | 净增 |
|---|---|---:|---:|---:|---:|
| 1 | [现在有人回头](manuscript/volume-01/) | 18 | 140,363 | 141,799 | +1,436 |
| 2 | [名单上的人](manuscript/volume-02/) | 24 | 183,706 | 184,950 | +1,244 |
| 3 | [家里的另一种时间](manuscript/volume-03/) | 16 | 158,374 | 161,573 | +3,199 |
| 4 | [叫我名字的人](manuscript/volume-04/) | 18 | 81,560 | 82,721 | +1,161 |
| 5 | [换座之后](manuscript/volume-05/) | 19 | 81,293 | 82,521 | +1,228 |
| 6 | [未写完的纸](manuscript/volume-06/) | 20 | 114,670 | 114,806 | +136 |
| 7 | [远方不是结尾](manuscript/volume-07/) | 20 | 94,901 | 96,573 | +1,672 |
| 8 | [复数](manuscript/volume-08/) | 13 | 0 | 66,450 | +66,450 |
| 9 | [作者的思考](manuscript/volume-09/) | 3 | 8,125 | 13,836 | +5,711 |
| **合计** | | **151** | **862,992** | **945,229** | **+82,237** |

I—VII共135章、864,943汉字；VIII为13篇反事实小说、66,450汉字；IX为3篇、13,836汉字。逐章路径、类型、汉字及哈希见[当前正典清单](editorial/prometheus-omega/canon.json)；本轮前后差异及实际阅读范围见[覆盖表](editorial/prometheus-omega/coverage.tsv)。所有原有章节、各卷及全书均未低于运行前基线。

## 统一入口

1. [作者宪章](AGENTS.md)与[后台规则](editorial/creative-charter/OPERATING-RULES.md)。本轮[作者授权](editorial/prometheus-omega/author-authorization-20261205.md)开放I—IX创作、工程及验证后的正常合并；旧冻结、模型独占与候选限定不再支配本轮。
2. [已落实的艺术裁决](editorial/prometheus-omega/artistic-decisions.md)：人物各自的事、明确的相互回应、真实的快乐和行动；不是全书通用写作模板。
3. 第八部唯一[MASTERPLAN](editorial/volume08/MASTERPLAN.md)及[已成文连续性](editorial/prometheus-omega/world-continuity.md)。旧总体方案、试写及其评审留作历史，不再重新融合。
4. [文学研究](research/prometheus-omega/literary-research.md)、[CTH推导与复算](research/prometheus-omega/cth/README.md)、[工程说明](editorial/prometheus-omega/ENGINEERING.md)。来源逐项说明实际读到的部分，未通读即不声称通读。
5. [本轮报告](editorial/prometheus-omega/REPORT.md)、[后续任务](state/next_actions.md)及[机器状态](state/progress.json)。剩余工作只按具体范围接续，不再次启动无边界全书审稿。

## 正典、事实与历史

`manuscript/`中经当前清单显式登记的文件是唯一正式正文；`editorial/seven-volume-integration/fused/`为冻结历史快照。V6-018A、V7-001A仍不进入正典。第九部001及作者原文备份原字节保留；002、003是本次AI协助新增研究，不能改称作者此前亲自形成的观点。

[事实仓](https://github.com/LYL-Z/the-memory)现行`master`已合入[PR #1](https://github.com/LYL-Z/the-memory/pull/1)，合并SHA为`5ad150ff05f0acd1df32c45ad8009c167afd3a01`。原890个事实基线blob未变；新增本地检索、来源追溯、完整性保护与CI。原始资料不可篡改，工具与组织可在授权内改善；虚构不回写事实。

本轮完整重读的前七部目标章为16章（主代理与子代理合计）；另有相邻首尾/定点节选14章。其余105章继承历史审稿并做当前机器完整性检查，不冒称重新精读。全部15篇新增正式单元及8章实改均经实际审读。真人陌生读者盲读、公开出版权利逐项确认和真实跨域实验没有在本轮完成。

优秀旧文保留：《第四把钥匙》的完整游戏与此前VI017—020的去循环版本没有再次被改短。符雄辉女性、两位刘同学、赵问竹保护句、新加坡27人等定点断言仍有效。

## 本地验证与阅读

```sh
python scripts/verify_nine_volume_integrated.py --json
python -m unittest discover -s scripts -p 'test_*.py' -v
node --test research/prometheus-omega/cth/model.test.mjs
python scripts/replay_frozen_canon.py
python scripts/canon_reader.py --volume 8 --output ../volume08-reading-copy.html
```

当前九部检查1380项、0失败；Python回归15项、CTH回归24项均通过。旧七卷回放1108项通过，但只验证旧提交，不代替当前九部检查。科学复算为合成数据与有限模型，未证明CTH现实成立。离线HTML保留世界、时期及小说边界，拒绝覆盖源文件或已有输出，不加载网络资源。输出须为仓外尚不存在的路径。

上一版README和状态已保存到[本轮前README](editorial/archive/README-pre-prometheus-omega-20261205.md)及`state/archive/`同日期文件。历史统计与报告不再冒称现行状态，历史记录也未为新计数而改写。
