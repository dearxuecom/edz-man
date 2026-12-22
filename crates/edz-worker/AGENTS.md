# AGENTS.md — crates/edz-worker（Rust 解包提取引擎）

EDZ（ZIP/7z）或独立 EMA → IntermediatePackage JSON。解析引擎复用 `../vendor/openecraft`（只读），本 crate 是**适配层 + 三出口**。

## 文件职责

| 文件 | 职责 |
|---|---|
| `src/lib.rs` | WASM 入口（wasm-bindgen 导出，见下表） |
| `src/extractor.rs` | 核心：EDZ → 中间模型 + `AssetStore`（内容去重/双预算/跳过原因）。**修 bug 首选这里** |
| `src/standalone.rs` | 独立 .ema 按 WindowMacro 解析，生成内容编号与分组，复用原始资产和 O17 定位 |
| `src/picture.rs` | `extractor.rs` 按文件签名识别 PNG、JPEG 和 TIFF，仅在受限的单页 RGB / RGBA 条件下无损转 PNG。保留清单文件名和 ICC 配置，输出类型按 PNG 记录，受单文件与内联总预算约束 |
| `src/ema.rs` | 按文件、视图和变体提取 EMA O17 来源、部件号、设备盒边框及端子逻辑。EDZ 已解码 2D 视图可独立读取最多 5 MiB 的源文件元数据（原上限更高时沿用），内嵌预算不变。仅在单线 S142x5 与源边界和原点一致时恢复 SPECIAL/14 边框 |
| `src/ema_topology.rs` | 端点方向、槽位对应、候选连接段与阻断记录。转向规则使用 OpenECraft Junction::links |
| `src/ema_topology/routes.rs` | 对完整的候选连接分量追踪端点路径，保留顺序和未成路径的原因 |
| `src/ema_anchors.rs` | 用已核对的库偏移重解未识别引用，SPECIAL/38/2 隐藏插头的点号只保留匿名槽位，保留端点与电位桥索引对应，来源见开发指南 §5 |
| `src/ema_topology.rs`、`src/ema.rs` | [设备默认标识](../../docs/ads-90/strict-gaps/README.md) 仅对位置、所属对象、格式及 P144/P150 一致的 P20010 保存 `tag_default`。 |
| `src/ema_topology.rs`、`src/ema.rs` | [原生二维符号](../../docs/ads-90/native-2d/README.md) 核对直接放置位置和方向，区分绘制的边框与选择范围内的包围框。 |
| `src/source_xml.rs` | [497 份核验](../../docs/ads-90/coverage.md) 兼容 `IS_ACCESSORY` 和 `ISACCESSORY`。按名称唯一匹配端子、安装和钻孔模板，原始位置保留在可选源数据中 |
| `src/source_xml.rs` | 核对实体文件与清单引用，按部件与变体保留 XML 属性、单位、模板位置、无代号设备盒、备注字段、附件和子件位置、嵌套属性及其唯一定义、按语言排列的说明 |
| `src/intermediate.rs` | 中间模型数据结构（与 mapper `types/intermediate.ts` 契约对齐） |
| `src/limits.rs` | 资源分档：wasm 512MB / native 2GB / meta 仅元数据；3D 独立子预算 |
| `src/b64.rs` | 资产字节 base64 表示（**禁止 number[]**，4x 膨胀曾写爆磁盘） |
| `src/main.rs` | native HTTP 服务（axum，`required-features = ["server"]`） |
| `examples/*.rs` | CLI：convert / probe / partxml / macroinspect / macrogeom / macroassets / layoutaudit |
| `tests/integration_test.rs` | 8 集成用例（去重/预算/悬空引用回归） |
| `pkg/` | wasm-pack 产物（gitignored，`pnpm build:wasm` 生成） |

## WASM 导出（lib.rs）

| 函数 | 签名 | 用途 |
|---|---|---|
| `convert_edz` | `(bytes, filename) → JSON string` | 默认 wasm 档（512MB） |
| `convert_edz_with_profile` | `(bytes, filename, "wasm"\|"native"\|"meta")` | 命名档 |
| `convert_edz_with_limit` | `(bytes, filename, mb)` | 自定义解包档，硬顶 3072MB |
| `validate_edz` | `(bytes) → bool` | 仅 ZIP/7z 魔数快检，独立 .ema 使用 probe_edz |
| `probe_edz` | `(bytes, filename) → JSON` | 不解全包估 expandedBytes/fileCount/parts，判预算 |
| `summarize_edz` | `(bytes, filename) → JSON` | 快速清单 |
| `get_version` | `() → string` | 引擎版本 |

JS init **必须对象参数**：`mod.default({ module_or_path: url })`。旧位置参数已弃用（会打 deprecated 警告）。

## HTTP 路由（main.rs，默认 :3000，`EDZ_WORKER_PORT` 可改）

- `GET /` 健康检查
- `POST /convert` multipart file → IntermediatePackage JSON
- `POST /summary` multipart file → 摘要

## 命令

```bash
# 本目录内
cargo test -- --nocapture            # 必看 SAMPLES DIR 行 + 耗时非 0（防假绿）
cargo run --release --bin edz-worker # native 服务（default feature 含 server）
cargo run --example probe -- <file.edz>
cargo run --release --example convert -- <file.edz> -o out.json
cargo run --release --example partxml -- <file.edz>   # 直读原始 EPLAN XML 取证
# 根目录
pnpm build:wasm   # wasm-pack --target web --release -- --no-default-features（关 server 依赖树）
pnpm sync:wasm    # pkg → apps/extension/public/wasm（改 WASM 后必跑）
```

## 限额（limits.rs）

| 字段 | wasm | native | 说明 |
|---|---|---|---|
| max_expanded_size | 512MB | 2GB | 解包红线（压缩炸弹防护，压缩比 ≤100:1） |
| max_inline_asset_bytes | 48MB | 256MB | 内联总资产预算 |
| max_inline_mesh_bytes | 24MB | 128MB | 3D 子预算 |
| max_picture_bytes | 10 MiB | 10 MiB | 角色、类型、签名相符的 PNG 或 JPEG 产品图片，计入内联总量。去重后按部件保留文件名和生效资产 ID |
| max_asset_bytes / max_mesh_bytes | 2/4MB | 8/24MB | 单文件上限 |

- `wasm_with_expanded_mb(mb)` 只放宽解包档（硬顶 3072MB，wasm32 线性内存 4GB、JSON 峰值翻倍）；**内联 48MB 不随档变**。
- 超限跳过资产记 WARNING（`Skip::{TooLarge, TotalBudget, MeshBudget}` 三态，文案必须带具体阈值 + 该调哪个参数），不让整次转换失败。

## 硬约束

1. **资产去重**：`by_content` 键 `(len, fnv1a64)`，命中后**仍逐字节比对**才复用（防哈希碰撞）；复用方 `metadata.sharedBy` 追加归属；部件引用必须回填 `register` 返回的 **effective id**（否则悬空引用，集成测试有断言）。
2. **新增内联资产必须走 `AssetStore::register`**，勿直接 push `pkg.assets`（绕过去重与预算）。
3. **3D 判定**：`.ema` 文件名含 `3d`（不区分大小写）→ Macro3d，否则 Macro2d；判错套错单文件上限。
4. **中间模型契约**：改 `intermediate.rs` 字段必须同步 `packages/ads-mapper/src/types/intermediate.ts` + 测试。
5. 先对照上游 `openecraft-edz` 的归档读取与 `openecraft-parts` 的部件模型及 XML 规则。见[模型对应表](../../docs/ads-90/openecraft.md)。vendor 只读；上游升级 = 整体替换 `crates/vendor/openecraft` + 全链回归。
6. 编译环境：D 盘余量 >5GB；LNK1102/1180 → `CARGO_INCREMENTAL=0` + `-j 2`。首次全量 ~5-12min 正常。
7. `partxml` example 是「功能行不对」的取证工具：绕开引擎直读 7z 内 XML，判厂商源数据 vs 引擎丢数据。
