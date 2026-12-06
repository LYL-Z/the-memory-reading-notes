# 《时间的复数人称》Ⅰ—Ⅸ · GENESIS

**现行正式清单为157篇、979,359官方汉字；本轮新增IX005《同一个名字的几种生活》5,178字。** 接收PR114的156篇、974,181字已经正常合并并完成合并后核验。新的实名反事实长篇另有完整受控交付，不计入这里的公开正式数字。[本轮实际成果与边界](editorial/genesis/README.md)明确区分完成稿、正式登记和发布。

## 先读作品

- 新增[《同一个名字的几种生活》](manuscript/volume-09/005-同一个名字的几种生活.md)：同名与同一人、可辨认的生活、三个信封及故事之外的转述。属于AI依授权新增思想作品；不改称作者既有观点。
- [《明日营业》](manuscript/volume-08/005.md)：归汀本地人修桥、过生日、开饭馆；本轮受控替换稿完整保留这些成熟事件。
- [《灯满南城》](manuscript/volume-08/006.md)、[《第二十次国庆》](manuscript/volume-08/007.md)、[《我们·末班船》](manuscript/volume-08/016.md)：古代计量、皇家生活、现代公栈和下一代的独立选择。
- [《共同生活四十年》](manuscript/volume-08/012.md)与[《岁朝》](manuscript/volume-08/013.md)：建筑、教具、女儿、剧团和多年相处；完整成熟原创人生保留。
- [《两块铜》](manuscript/volume-08/014.md)与[《启明：朝外的一页》](manuscript/volume-08/017.md)：已有非生命往返和独立深空文明。新科学不冒称已实现尚缺的D2跨域及L6。
- [四种爱情人生的旧篇](manuscript/volume-08/README.md)保留；本轮W1—W4完成续篇的全文、人物来源与九卷候选读本见作者收到的受控交付包。
- [《父亲回来以后》](manuscript/volume-03/007.md)、[《第四把钥匙》](manuscript/volume-05/018.md)及VI017—020保持本轮接收原字节，不为新工程再次改短。

## 九部正式规模

起点为本轮真实接收的PR114树，最终合并提交`0b5e4991e49aa348451ca5a954afc93d9d8b3520`；接收候选为`71649593c944e47b4e6edda7175a2773a1b31244`。计数仍使用原字节未改的`scripts/hanzi_count.py`。标题、frontmatter、研究、任务书、读本副本及未登记候选不计入正式正文。

| 卷 | 书名 | 正式单元 | GENESIS接收字数 | 当前正式字数 | 本轮正式净增 |
|---|---|---:|---:|---:|---:|
| I | 现在有人回头 | 18 | 141,799 | 141,799 | 0 |
| II | 名单上的人 | 24 | 185,847 | 185,847 | 0 |
| III | 家里的另一种时间 | 16 | 162,475 | 162,475 | 0 |
| IV | 叫我名字的人 | 18 | 83,246 | 83,246 | 0 |
| V | 换座之后 | 19 | 82,521 | 82,521 | 0 |
| VI | 未写完的纸 | 20 | 115,970 | 115,970 | 0 |
| VII | 远方不是结尾 | 20 | 96,573 | 96,573 | 0 |
| VIII | 复数 | 17 | 87,627 | 87,627 | 0 |
| IX | 作者的思考 | 5 | 18,123 | 23,301 | +5,178 |
| **合计** | | **157** | **974,181** | **979,359** | **+5,178** |

正式VIII尚未达到最长卷：当前最大I—VII为II的185,847字，严格超过需要至少98,221个有效新增正式汉字。受控候选是否达到体量目标另行计算，不能据此令公开正式门禁显示完成。最终全工程须运行`genesis_delivery.py audit --final`；日常进度CI运行不带`--final`的完整性检查。

## 当前入口与真实边界

1. [AGENTS](AGENTS.md)、[后台规则](editorial/creative-charter/OPERATING-RULES.md)及[2026-12-06授权接收](editorial/genesis/author-authorization-20261206.md)：真实身份根、四种互斥人生、成熟156篇不减、§2.5受控保存及有终点的接力。
2. VIII唯一[MASTERPLAN](editorial/volume08/MASTERPLAN.md)及[已成文连续性](editorial/prometheus-omega/world-continuity.md)。旧方案与旧六任务只作历史，不再重新融合或重启。
3. [新科学与复算](research/genesis/cth/README.md)、[小说接口](research/genesis/cth/interface.md)、[新研究读幅](research/genesis/READING-LEDGER.md)：资源末态、外部参考、有限时钟与冷启动；P7/P8明确属于小说新增公理。
   [IX001遗留主张补充](research/genesis/ix001/README.md)另追核十二项财务、科学及公开表述问题，作者原稿、逐字备份与旧核查不变。
4. [GENESIS成果账](editorial/genesis/README.md)、[下一步](state/next_actions.md)、[机器状态](state/progress.json)。后续为13份完整独立Extra High任务书，唯一最终整合者为GEN-XH13；未声称未来会话已经运行。
5. [正式清单](editorial/prometheus-omega/canon.json)逐篇记录计数与哈希；[本轮156篇基线](editorial/genesis/baseline.json)固定接收树。完成正文须逐字节读回，不能以PR标题或任务状态代替。

[事实仓](https://github.com/LYL-Z/the-memory)已正常合并[PR #2](https://github.com/LYL-Z/the-memory/pull/2)，默认`master`合并SHA为`b3d450bb121c9044113d096ad2b92a99b9694714`。精确人物入口只接受精确文件名或明确声明的别名；不合并同音异人，不将正文提及当身份依据。原890个事实基线blob仍未变。小说绝不写回事实仓。

本轮没有重新精读I—VII全135章，也没有另做一次三方案融合。原IX001及作者逐字备份未改；IX002—005属于授权新增的AI协助思想研究。真人陌生读者盲读、所有新增实名亲密叙事的公开条件及真实跨域实验均未被宣称完成。受控保存依本轮作者指令§2.5执行，实际成文内容完整交付。

## 本地验证与阅读

```sh
python scripts/genesis_delivery.py audit
python scripts/verify_xh06_public_floor.py
python -m unittest discover -s scripts -p 'test_*.py' -v
node --test research/prometheus-omega/cth/model.test.mjs research/prometheus-omega/cth/matter-momentum.test.mjs research/genesis/cth/coherent-transfer.test.mjs
python scripts/replay_frozen_canon.py
python scripts/canon_reader.py --output ../genesis-formal-reading.html
```

输出须为仓外尚不存在的文件；离线读本不加载网络、脚本或远程字体。CI实际执行同一正式清单、151与156篇下限、回归及阅读本生成。封存工具可另验完整受控稿，但不会替人决定发表权、推断成文质量或自动登记正文。本轮的公开发布及合并后证据见最终交付报告与对应PR记录；本文件不自证包含自身的未来合并SHA。

收到本轮前的README、下一步与状态已原样保存到`editorial/archive/README-pre-genesis-20261206.md`和`state/archive/*-pre-genesis-20261206.*`。它们的旧统计仅为历史证据。
