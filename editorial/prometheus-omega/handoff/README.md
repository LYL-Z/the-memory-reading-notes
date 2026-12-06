# 历史六项Extra High接力｜已按PR114接收

**历史状态说明：下文为第一轮交付时的151单元、945,229 Han记录。现已按PR114接收为156篇、974,181 Han并正常合并。不要原样复制启动旧01—06；现行入口为[GENESIS](../../genesis/README.md)。第二次Pro已经执行，后续不以第三次Pro为前提。**

原交付正文： 下面六项只覆盖仍未完成的具体工作；它们尚未被假装派发为后台任务。本轮实际启动的两条GPT-6.2 Extra High已经分别完成012和013，不在这里重复安排。

## 第一轮历史提示词（不再原样启动）

每份文件都有17个完整栏目，不需要此前聊天上下文。推荐使用当前环境实际提供的GPT-6.2 Extra High；如模型名称不可选，应真实报告可用模型，不购买额外API或伪称切换。

| ID | 完整提示词 | 实际完成目标 | 写入边界 |
|---|---|---|---|
| Ω-XH01 | [01-reality-and-ensemble.md](01-reality-and-ensemble.md) | II014、III009、IV014及VI005—007六章的生活、群像和重复问题 | 六个既有章、当前canon及本任务说明 |
| Ω-XH02 | [02-mainline-and-song.md](02-mainline-and-song.md) | M的材料试验、成年往返与B2双向古今人生 | XH02独立完稿、研究与interface |
| Ω-XH03 | [03-royal-lives.md](03-royal-lives.md) | B5独立新生与B1下一代的实际皇家生活 | XH03独立完稿及说明 |
| Ω-XH04 | [04-nonfiction-and-verification.md](04-nonfiction-and-verification.md) | IX001剩余核查与《一个世界的退出权》 | XH04独立新随笔/核查；不动作者原文 |
| Ω-XH05 | [05-civilizations-and-ending.md](05-civilizations-and-ending.md) | D2、E1/G1、D3与H的故事及结局 | XH05独立完稿及新接口记录 |
| Ω-XH06 | [06-final-integration.md](06-final-integration.md) | 接收01—05、正文正式登记、验证、main合并与最终报告 | 唯一共享整合写入者 |

## 启动顺序

01—04独立，可按实际并发能力同时或分批启动；02优先。若最多容纳三条子任务，先运行01、02、03，空位再运行04。05须接收02真实公开提交和interface后写跨文明汇合。06接收所有实际成果，完成一次性收口，不开启下一轮全书审稿。

```mermaid
flowchart TD
  A["01 现实六章"] --> F["06 最终整合并发布"]
  B["02 M与北宋"] --> E["05 文明与结局"]
  B --> F
  C["03 皇家人生"] --> F
  D["04 非虚构"] --> F
  E --> F
```

02—05直接写**完整交付单元**，使用各自`work/prometheus-omega/XH0N/finished/`隔离目录；不是试写征集，不要求先提交大纲审批。它们在06正式登记前单列计数，不能伪装为当前manuscript已完成章节。06移入正式连续编号并保留Git来源映射；既有001—013和原135章不重排。这样既保留完整创作自由，也避免争抢相同章号、canon和共享世界书。

## 确切输入与数量下限

文学仓：https://github.com/LYL-Z/the-memory-reading-notes ，默认main。

已公开核心内容基准：`ff50e3783a5f024d502d022e9d87ab9312494254`，Git树`36bc0c2b818d27ae59bb9aa2db55d9009ef6133f`，[交付PR #112](https://github.com/LYL-Z/the-memory-reading-notes/pull/112)。本目录是其后补入的接力说明。执行时从最新已验证main建分支，并确认上述基准为祖先；不要倒退已合入的后继成果。

事实仓：https://github.com/LYL-Z/the-memory ，默认master；合并基准`5ad150ff05f0acd1df32c45ad8009c167afd3a01`。原890blob的不可变基线`ef33c98d63b88283e840f5414db154eb9118c4e4`保持不变。

当前九部验证器仍保留2026-12-05运行最初的136单元基线，不能偷偷改掉它。接力须**再加一层已交付151单元下限**，避免将本轮新章缩短后仍拿旧基线PASS：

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

这项检查不代替原九部验证；两者都运行。艺术质量通过正文比较判断，不以字数或测试数量代替。

## 必须继承与停止条件

保留本轮已写的十三个VIII世界单元、两篇IX新增和八章现实改稿，保留《第四把钥匙》、VI017—020、身份保护和IX作者原文。已成文连续性在`../world-continuity.md`，已采用艺术判断在`../artistic-decisions.md`，CTH仍以唯一MASTERPLAN与实际复算为准。不要重新读取旧VIII试写来拼稿，不重新做135章三稿融合。

六项全部达到各自正文与验证条件后，06按作者已授权流程正常合并主支、核对合并后SHA和CI、交付作品与报告，工程即结束。真人盲读、公开出版权益与真实跨域物理证据没有在这里被伪造；它们也不能被用来自动生成一套新的无穷审批。未来可以继续写，不表示本次有界工程永远不能完成。
