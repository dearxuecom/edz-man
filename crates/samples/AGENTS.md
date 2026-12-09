# AGENTS.md — crates/samples（测试样本）

真实 .edz 样本，**大文件不入库**（根 .gitignore `*.edz`）。新机器需自备样本，缺失时 Rust 集成测试自动跳过（假绿风险）。

## 当前本地样本

| 文件 | 部件数 | 大小 | 通道 |
|---|---|---|---|
| `ABB.2CSA255908R9135.edz` | 1 | 19MB | WASM 可跑（解包 163MB < 512MB） |
| `西门子5SY小型断路器_3D大学.edz` | 276 | 2.5MB | 解包 991MB，**必须 native 通道**（或扩展调档 ≥1024MB） |
| `ACS510_电气CAD论坛.edz` | — | 0.5MB | 变频器，跨品牌泛化用 |

## 查找顺序（tests/integration_test.rs `samples_dir()`）

1. 环境变量 `EDZ_SAMPLES_DIR`（最高优先）
2. `crates/edz-worker/../samples`（即本目录）
3. 其余历史候选路径

**验收必看 `cargo test -- --nocapture` 的 `SAMPLES DIR = ...` 行**；缺样本打印 `SAMPLE MISSING`，8 用例 0.00s「全过」= 假绿。真跑约 170s。

## 规矩

- 样本只读，勿改勿删（删了测试就假绿）。
- 新增样本：放本目录 + 在 `docs/development.md` §4 登记部件数/通道；跨品牌样本优先（当前最大未知 = 泛化）。
- e2e 基准产物在 `scripts/e2e/baselines/`（入库），与样本配套。
