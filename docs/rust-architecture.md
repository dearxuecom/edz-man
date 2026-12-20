# Rust 层详细设计与架构

> 本文是 **Rust 部分的权威设计文档**：workspace 结构、两个自有 crate 的模块级设计、
> 与 vendor 引擎的边界、内存/磁盘策略、安全模型、构建与 CI。
> 操作性内容（怎么编、怎么跑、命令速查、排障）见 `rust-usage.md`。
> 系统级总览见 `architecture.md`；桥接协议契约见 `spec/agent-bridge-specification.md`；
> 环境/约定/诚实边界以 `development.md` 为准。

---

## 1. 为什么是 Rust

EDZ 是**不可信的二进制归档**（ZIP / 7z 容器，内含厂商 XML、图片、宏、3D 网格）。选 Rust 承担这一段有四个硬理由：

| 诉求 | Rust 提供的能力 |
|---|---|
| 处理不可信二进制不崩 | 内存安全 + `Result` 强制错误路径，解包/解析失败不 panic 宿主 |
| 大文件（解包上 GB）不 OOM | 可精确控制预算、逐段释放、无 GC 停顿 |
| 一份解析逻辑三处跑 | 同一 crate 编 `wasm32-unknown-unknown`（浏览器）与 native（CLI/HTTP），结果逐字段一致 |
| 单文件分发 | `edz.exe` 内嵌 QuickJS + mapper IIFE + skill 正文，用户零依赖 |

映射逻辑（中间模型 → ADS）刻意**不在 Rust**：它属于业务规则，真源是 TypeScript
`packages/ads-mapper`，Web / 扩展 / CLI 三端共用同一份 dist。Rust 侧只负责**把引擎跑起来**（QuickJS），不复制一行映射逻辑（见 §5）。

---

## 2. Workspace 结构

根 `Cargo.toml` 只有两个自有成员，vendor 六 crate 经 path 依赖自动入 workspace：

```
cursor-ws/
├── Cargo.toml                       # workspace + 全局 profile 策略（§7）
├── crates/
│   ├── edz-worker/                  # ★ 自有：EDZ → 中间模型（1759 行）
│   │   ├── src/{lib,extractor,intermediate,limits,b64,main}.rs
│   │   ├── examples/                # 7 个取证/验证工具（§4.7）
│   │   ├── tests/integration_test.rs # 8 个真样本集成用例
│   │   └── pkg/                     # wasm-pack 产物（gitignored）
│   ├── vendor/openecraft/crates/    # ★ 只读：上游引擎 ~92k 行
│   │   ├── openecraft-edz    (1990 行 / 7 文件)   ← 唯一入口 read/is_edz/import
│   │   ├── openecraft-parts  (12272 / 31)         ← Part 模型 + XML + base64
│   │   ├── openecraft-core   (71666 / 129)        ← 引擎内核（宏/几何/符号库）
│   │   ├── openecraft-base   (4804 / 21)
│   │   ├── openecraft-i18n   (913 / 6)            ← 加了下游 feature（§6.3）
│   │   └── openecraft-query  (430 / 3)
│   └── samples/                     # 真样本 .edz（gitignored，测试静默跳过若无）
└── apps/cli/                        # ★ 自有：edz 单文件 CLI（2699 行）
    ├── src/{main,bridge,embed,doctor,audit,mcp,skills}.rs
    └── embed/                       # 入库构建产物 + sha256（勿手改）
```

**自有 Rust 代码合计 4458 行**（edz-worker 1759 + cli 2699），vendor 约 9.2 万行只读。

### 2.1 依赖流向（单向，无环）

```mermaid
graph LR
    subgraph vendor["crates/vendor/openecraft（只读）"]
        EDZ[openecraft-edz]
        PARTS[openecraft-parts]
        CORE[openecraft-core]
        I18N[openecraft-i18n]
        BASE[openecraft-base]
        QUERY[openecraft-query]
        EDZ --> PARTS --> CORE --> BASE
        EDZ --> I18N
        PARTS --> QUERY
    end
    subgraph own["自有 crate"]
        WORKER[edz-worker<br/>lib + bin]
        CLI[edz-cli<br/>bin: edz]
    end
    WORKER -->|path dep| EDZ
    WORKER -->|path dep| PARTS
    WORKER -->|path dep| CORE
    WORKER -.->|"feature: lazy+no-catalog"| I18N
    CLI -->|"default-features=false<br/>（不背 axum 树）"| WORKER
    MAPPER[packages/ads-mapper dist<br/>→ embed/mapper.iife.js] -->|include_str!| CLI
    SKILLS[apps/skills 真源<br/>→ embed/skills/*.md] -->|include_str!| CLI
```

要点：
- `edz-worker` 依赖 vendor 的 `edz` / `parts` / `core`（core 只为取归档内原始 `partxml` 取证），
  以及**只为开 feature**而声明的 `i18n`（自身代码不调它的 API，§6.3）。
- `apps/cli` 以 `default-features = false` 依赖 `edz-worker` —— 复用解析引擎但**不拖进 axum/tokio-server 依赖树**。
- `embed/mapper.iife.js` 与 `embed/skills/*.md` 是**入库的构建产物**，由脚本从真源派生并做 sha256 同源校验；Rust 侧只 `include_str!`。

### 2.2 三个出口，一份解析

```mermaid
graph TB
    EDZFILE[".edz 文件（ZIP / 7z）"]
    subgraph worker["edz-worker"]
        EX["extractor::extract_bytes()<br/>唯一解析入口"]
        LIB["lib.rs（wasm-bindgen 导出）"]
        SRV["main.rs（axum HTTP）"]
    end
    INTER["IntermediatePackage JSON<br/>（供应商中立中间模型）"]
    MAP["TS ads-mapper（QuickJS 内嵌 / 浏览器 / Node）"]
    ADS[".ads（gzip JSON，format=ea-part-ads）"]

    EDZFILE --> EX
    EX --> INTER
    LIB -->|"① WASM：浏览器/扩展"| INTER
    SRV -->|"② HTTP：大文件服务端"| INTER
    CLI2["③ CLI：edz extract / convert"] --> INTER
    INTER --> MAP --> ADS
```

同一个 `extract_bytes()` 服务三条路径，这是「三端结果一致」的结构保证（回归口径见 `rust-usage.md` §7）。

---

## 3. `edz-worker` 详细设计

职责边界：**EDZ 归档或独立 EMA → 中间模型 JSON**。不做 ADS 映射、不做压缩、不碰网络（除 HTTP 出口）。

| 文件 | 行数 | 职责 | 改动风险 |
|---|---|---|---|
| `standalone.rs` | 189 | 按 .ema 后缀解析窗口宏、缩略图与合成编号，复用 build 的资产及 O17 管线 | 见开发指南 §5 |
| `lib.rs` | 170 | WASM 导出面 + native `convert_bytes` | 低（薄壳） |
| `ema_anchors.rs` | 460 | 按实测槽位重解未识别的 EMA 引用，保存来源并校验既有端子和电位桥 | 见开发指南 §5 |
| `ema_topology.rs` | 383 | 校验槽位和引出方向，定位传递关系，按轴扫描几何候选与阻断路径 | 见开发指南 §5 |
| `ema_topology/routes.rs` | 271 | 追踪完整分量的端点间路径，区分未闭合、成环、歧义和超限 | 见开发指南 §5 |
| `ema.rs` | 448 | 按文件、视图类型和变体读取 EMA 的 O17 对象、端子逻辑、信号和定义 | 见开发指南 §5 |
| `source_xml.rs` | 138 | 完整提取时重读归档，按部件顺序和编号核对 XML 属性及模板 | 见开发指南 §5 |
| `extractor.rs` | 938 | **核心**：引擎结果 → 中间模型映射 + `AssetStore` | 高（修 bug 首选这里） |
| `intermediate.rs` | 326 | 中间模型数据结构（TS 契约的 Rust 侧） | 中（改动须同步 TS） |
| `limits.rs` | 132 | 资源分档与压缩炸弹防护 | 低 |
| `b64.rs` | 78 | 资产字节的 JSON 表示 | 低（有单测护栏） |
| `main.rs` | 141 | axum HTTP 出口（`feature = "server"`） | 低 |

### 3.1 解析主流程

```mermaid
sequenceDiagram
    participant C as 调用方（WASM/HTTP/CLI）
    participant E as extract_bytes
    participant V as openecraft_edz::read
    participant B as build()
    participant A as AssetStore

    C->>E: bytes + filename + ResourceLimits
    E->>E: ① 压缩包体积 ≤ max_compressed_size
    E->>E: ② is_edz(bytes) 魔数/中央目录校验
    E->>E: ③ 容器判定（PK\x03\x04 → zip，否则 7z）
    E->>V: read(bytes)
    V-->>E: Edz { parts, files }
    E->>B: build(&edz, limits, &mut pkg)
    B->>B: ④ parts 非空 + ⑤ Σfile.data ≤ max_expanded_size
    B->>B: 附件按部件号建索引 BTreeMap<&str, Vec<&EdzFile>>
    loop 每个 Part
        B->>B: brand_of（缩写归一化）
        B->>B: category_of（三级路径 → 逐级登记 + parent_id）
        B->>B: map_part（属性/功能模板/连接点/关系）
        B->>A: register 缩略图（优先占预算）
        B->>A: register 附件（按 priority+体积升序）
        B->>B: 透传 eplan_variants / model_2d 并补充多线 EMA 对象
        B->>A: register 3D 网格（走 3D 子预算）
        B->>B: 覆盖率诊断（NO_PICTURE/NO_FUNCTIONS/NO_SIZE）
    end
    B->>B: 第二遍：关系 resolved 判定（UNRESOLVED_REF）
    B->>B: 包级诊断汇总（GENERIC_FUNCTION/INLINE_BUDGET/ASSET_DEDUP/EXTRACT_OK）
    B-->>E: IntermediatePackage
    E-->>C: pkg（调用方序列化）
```

**五道闸门顺序敏感**：压缩包体积 → 格式合法 → 容器判定 → 部件非空 → 解包体积。
前四道在 `extract_bytes`，第五道在 `build`（必须先让引擎解包才知道真实 expanded 字节）。

### 3.2 中间模型（`intermediate.rs`）

模型是**供应商中立**的：EPLAN 特定格式与 ADS 特定格式之间的一层缓冲，为将来接 AutoCAD Electrical / E3.series 留位。

```
IntermediatePackage
├── metadata            source_format="eplan-edz" / source_file / extracted_at(ISO8601)
│                       container("7z"|"zip") / file_count / expanded_bytes / engine / diagnostics[]
├── brands[]            id / name / logo_asset_id / source_code / normalized
├── categories[]        id / name / parent_id / path[]（自根到叶）
├── parts[]             ↓ 见下
├── assets[]            id / asset_type / filename / mime_type / data(base64) / metadata
├── series[]            （EPLAN 无系列概念，默认空，留扩展位）
└── feature_definitions[] id / name / path / source / needs_mapping
```

`Part` 关键字段分组：

| 组 | 字段 |
|---|---|
| 身份 | `id`、`part_number`、`order_number`、`source_number`（EPLAN `MANUFACTURER.TYPE`，归档 manifest 的 key）、`type_number`、`name`、`description` |
| 归属 | `brand_id`、`category_id`、`category_path[]`、`identifier`（IEC 81346 设备标识字母）、`accessory` |
| 属性 | `attributes[]`（key/value/unit/category），category ∈ physical\|electrical\|mechanical\|other |
| 功能 | `features[]`（feature_type ∈ terminal\|function-template\|connection-point\|other）、`connection_points[]` |
| 关系 | `relationships[]`（accessory\|component\|alternative\|fits）、`resolved` |
| 资产引用 | `image_asset_ids[]`、`symbol_asset_ids[]`、`macro_asset_ids[]`、`thumbnail_asset_id`、`model_3d_asset_id` |
| 图形 | `variants[]`（OpenECraft 可移植表示，多线 EMA 可含 ema_functions）、`model_2d` |
| 其它 | `links[]`、`source_data`（厂商原始记录快照）、`note`、`diagnostics[]` |

**三条设计约定**（改字段前必读）：

1. **所有 id 确定性**，不用随机 UUID —— ADS 的 `refKey` 必须跨次导出稳定：
   - `brand::{name}`、`cat::{a::b::c}`、`part::{number}`、`asset::{part_id}::{sanitized_filename}`
2. **`Attribute.key` 一律 camelCase**，与 TS 侧 `AdsMaterialAttributes` 字段名一一对应
   （`width`/`height`/`depth`/`weight`/`clipOnHeight`/`centerOffset`/…）。
   目的是让 ADS mapper **只做搬运不做语义翻译**。
3. **可移植图形**保留 OpenECraft 图元，EMA 变体可补充来源信息并用实测库端点重新解码。
   mapper 负责转换为 ADS shapes。原始二进制附件走 `assets`。

新增字段一律 `#[serde(default)]`，旧 JSON（如既有 `abb-full.json`）仍可反序列化。

### 3.3 属性映射规则（`map_part`）

| 目标属性 | 来源 | 单位 | 备注 |
|---|---|---|---|
| `width`/`height`/`depth` | 显式字段，为 0 时回落 `Part::size()`（3D 包围盒） | mm | 回落逻辑是实测需要 |
| `spaceRequirement` | `width × height`（两者 > 0 才产出） | mm² | |
| `weight` | `src.weight` | kg | |
| `clipOnHeight`/`centerOffset` | `mounting_data.rail` | mm | DIN 轨安装 |
| `top/bottom/left/right/frontClearance*`、`emcClearance`、`serviceSpace` | `mounting_data` | mm | |
| `powerLoss` | `mounting_data.power_loss` | W | 归 electrical |
| `mountingSite`/`holeThread`/`fastening`/`mountingHoles` | `mounting_data` | — | holes 序列化为 JSON 串 |
| `voltage`/`current`/`power`/`techData`/`certificates`/`datasheet` | 同名字段 | — | 空串不产出 |
| `price`/`priceUnit`/`packQuantity`/`supplier`/`quantityUnit` | 同名字段 | price 用 `currency` | 仅 > 0 才产出 |
| `identifier`/`symbolKey`/`planSymbolKey`/`successor` | 同名字段 | — | |

**`num()` 纪律**：`0.0` 与非有限值一律视为「未知」→ 返回空串 → 该属性**不产出**（`push` 闭包跳过空值）。
整数不带小数点（`18` 而非 `18.0`），避免下游把 `18.0mm` 当浮点比较。

**功能模板 → features**：每条 `FunctionTemplate` 产一行，`properties` 带
`kind`（`FnKind` 的 Debug 名）、`kindTitle`、`pins`（空格连接）、`index`；
`FnKind::Terminal` → `feature_type=terminal`，其余 → `function-template`；`index==0` 标 `is_main`。
同时按 title 登记 `feature_definitions`（`feat::{title}`），`Generic` 类型标 `needs_mapping=true`。

> ⚠️ `properties["symbol"]` 是 **EPLAN 标准符号号**（实测四段 `IEC_symbol;1;1139;0`），
> **不是 ADS 符号号**，下游不得直接查表；第二段含义未确证，原样透传不猜。

**连接点 → features**：每个 `ConnectionPoint` 额外产一行 `connection-point`，
`properties` 带 `pin`/`pos`（JSON 串）/`exit`/`min|maxCrossSection`/`maxWires`，几何原样保留供布局与接线用；
`index` 接在功能模板之后（`functions.len() + i`）。

### 3.4 品牌与分类

**品牌**：`src.manufacturer` 大写后查 `MANUFACTURERS` 表（34 条缩写→展示名，如 `SIE`/`SIEMENS`→`Siemens`、
`MOELLER`→`Eaton`、`ENTRELEC`→`ABB`）。未命中 → 原样透传 + `normalized=false` + `BRAND_UNMAPPED` 警告（提示人工确认）。
空代码 → `Unknown`，不报警告。

**分类**：EPLAN 三级 `top_group.title()` → `group` → `subgroup`（空级跳过）逐级登记，
每级 id = `cat::{已走过的路径用 :: 连接}`，`parent_id` 指向上一级，返回叶子 id。
`BTreeMap` 保证输出顺序确定（可复现 diff）。

### 3.5 资产存储：去重 + 双预算（`AssetStore`）

这是 extractor 里**最容易改错**的一段，历史教训都写在这。

**问题**：EPLAN 包里同一张图/同一个宏会被几十个部件各引用一次。旧实现按
`asset::{part}::{file}` 逐部件各存一份字节 → 西门子 5SY 包把 256 MB 预算烧在 55 份唯一内容上，
1255 个资产里 856 个被跳过（ADS 主图大面积缺失）。

**设计**：

```mermaid
graph TB
    IN["register(id, type, filename, mime, bytes, owner, md)"]
    IN --> EMPTY{bytes 空?}
    EMPTY -->|否| KEY["key = (len, fnv1a64(bytes))"]
    KEY --> HIT{by_content 命中?}
    HIT -->|是| CMP{"逐字节比对<br/>assets[idx].data == bytes"}
    CMP -->|相同| REUSE["复用既有 id<br/>metadata.sharedBy 追加 owner<br/>dedup_hits++ / dedup_saved += len<br/>★不扣预算"]
    CMP -->|"不同（哈希碰撞）"| BUDGET
    HIT -->|否| BUDGET{"① len > 单文件上限?<br/>② allow(len, is3d) 预算够?"}
    BUDGET -->|都过| CHARGE["charge(len, is3d)<br/>data = bytes.to_vec()<br/>写入 by_content"]
    BUDGET -->|不过| SKIP["data = 空<br/>metadata: skipped=true<br/>reason / limit<br/>skipped++"]
    CHARGE --> PUSH["push Asset → 返回 effective id"]
    SKIP --> PUSH
    REUSE --> RET["返回 (effective_id, Option&lt;Skip&gt;)"]
    PUSH --> RET
```

四条硬约束：

1. **哈希命中后仍逐字节比对**才复用 —— FNV-1a 64 只作一级键，杜绝碰撞误合并。
2. **新增内联资产必须走 `register`**，不得直接 `pkg.assets.push(...)`（会绕过去重与预算）。
3. **调用方必须回填 `register` 返回的 effective id**（去重命中时它是**既有资产的 id**，不是传入的 id）。
   否则部件引用一个不存在的 asset → 悬空引用（集成测试有断言守这条）。
4. **双预算**：3D 先过子预算 `max_inline_mesh_bytes`，再过总预算 `max_inline_asset_bytes`。
   子预算的意义是防 3D 宏（动辄数 MB）把 ADS 真正需要的主图/布局挤掉。

**跳过原因三态**（`Skip`）—— 旧实现把「超单文件上限」和「预算耗尽」混在一句话里，用户无法判断该调哪个参数：

| 态 | 含义 | 文案带 |
|---|---|---|
| `TooLarge` | 单文件超 `max_asset_bytes` / `max_mesh_bytes` | 实际字节 + 阈值 + 「调 max_asset_bytes / max_mesh_bytes」 |
| `TotalBudget` | 总预算 `max_inline_asset_bytes` 放不下 | 预算 + 已用量 + 「调 max_inline_asset_bytes」 |
| `MeshBudget` | 3D 子预算 `max_inline_mesh_bytes` 放不下 | 子预算 + 已用量 + 「调 max_inline_mesh_bytes」 |

**内联优先级**（`asset_priority` + 体积升序）：图片/图纸 `0` → 2D 宏与 `.ema`（非 3d）`1` → 文档 `2` → 3D `3`。
同优先级按体积升序 —— 小文件先占预算，预算耗尽时牺牲的是大 3D 而不是主图。
缩略图（引擎已生成 192px JPEG base64）在附件之前单独登记，理由同上。

**3D 判定**：`.ema` 文件名含 `3d`（不区分大小写）→ `Macro3d`，否则 `Macro2d`。
判错会套错单文件上限并挤占错误预算（3D 宏源可达上百 MB）。

### 3.6 资源限额（`limits.rs`）

| 字段 | `wasm()` | `default()`（native） | `metadata_only()` | 作用 |
|---|---|---|---|---|
| `max_compressed_size` | 64 MB | 500 MB | 500 MB | 压缩包红线 |
| `max_expanded_size` | 512 MB | 2 GB | 2 GB | 解包红线（超限直接失败） |
| `max_file_count` | 5 000 | 10 000 | 10 000 | 超限只出 `FILE_COUNT` 警告，仍全登记 |
| `max_inline_asset_bytes` | 48 MB | 256 MB | 1 B | 内联总资产预算 |
| `max_inline_mesh_bytes` | 24 MB | 128 MB | 1 B | 3D 子预算 |
| `max_asset_bytes` | 2 MB | 8 MB | 1 B | 单文件上限 |
| `max_mesh_bytes` | 4 MB | 24 MB | 1 B | 单个 3D 网格上限 |
| `execution_timeout` | 120 s | 300 s | 300 s | （声明位，实际由调用方约束） |
| `max_memory` | 1 GB | 2 GB | 2 GB | （声明位） |

- **`metadata_only()`** 把所有内联预算压到 1 字节 —— 只登记元数据不内联任何二进制，
  用于超大归档的快速预览/清单（`probe` 命令与 `probe_edz` 用它，秒级返回）。
- **`wasm_with_expanded_mb(mb)`** 只放宽解包档，**硬顶 3072 MB**：wasm32 线性内存上限 4 GB，
  解包数据 + JSON 序列化峰值约 2~3 倍，超 3 GB 几乎必然 OOM → 明确报错而不是让浏览器崩页。
  压缩包上限同步放宽到 500 MB（压缩比防炸弹检查仍生效），`max_file_count` 提到 10 000、超时 300 s；
  **内联预算 48 MB 不随档变**（提高的是「能解多大」，不是「能内联多少」）。
- **压缩炸弹防护**：`check_compression_ratio` 拒绝 expanded/compressed > 100:1。

### 3.7 取证工具（`examples/`，7 个）

| example | 用途 |
|---|---|
| `convert` | 真 EDZ → 中间模型 JSON（`-o`/`--summary`/`--pretty`），端到端验证与 mapper 输入 |
| `probe` | 上游引擎解析内容探针，确定字段映射 |
| `partxml` | **绕开引擎直读 7z 内原始 XML**，核对变体级功能模板归属（判「厂商源数据问题」vs「引擎丢数据」） |
| `macroassets` | 归档内 `.ems`/`.ema` 清单 + `GROUPSYMBOLMACRO*` 属性覆盖 + 宏引用路径能否解析命中 |
| `macroinspect` | 对 2D 宏跑 `ema::decode`，打印每个 `MacroVariant` 原始属性与对象统计 |
| `macrogeom` | 直接读宏 XML 原始图元坐标（不经 Frame 变换），判定 `UserSymbol.prims` 的 y 方向 |
| `layoutaudit` | 只读审计 ft6 面板宏 → ADS 布局资源的几何保真度（原生包围盒 vs 物理宽高、`fitSymbol` 会丢什么） |

`partxml` 的典型用途：`openecraft_parts::eplan::part_of` 在变体无 `functiontemplate` 时回落到父 `<part>` 的模板，
若父部件挂「1NO+1NC」而某变体名为「2NO」，该变体会继承错误触点构成 —— 用 `partxml` 直读原始 XML 证实/证伪。

### 3.8 HTTP 出口（`main.rs`，`feature = "server"`）

| 路由 | 语义 |
|---|---|
| `GET /` | 健康检查（纯文本） |
| `POST /convert` | multipart file → 完整 `IntermediatePackage` JSON（含资产字节） |
| `POST /summary` | multipart file → 轻量摘要（不含资产字节与图元） |

- 绑定 `127.0.0.1`，端口 `EDZ_WORKER_PORT`（默认 3000）—— **只监听回环，不对外**。
- `DefaultBodyLimit::max(max_compressed_size)` + 上传后二次校验 → `413 PayloadTooLarge`。
- 解析跑在 `tokio::task::spawn_blocking`（CPU 密集，不阻塞 async runtime）。
- `CorsLayer::permissive()` + `TraceLayer`；错误统一 `AppError` → `{error: message}` + 恰当状态码。
- WASM 构建用 `--no-default-features` 关掉整棵 server 依赖树（tokio/axum/tower/tracing）。

---

## 4. WASM 导出面（`lib.rs`）

| 函数 | 签名 | 档位 | 用途 |
|---|---|---|---|
| `convert_edz` | `(bytes, filename) → String` | wasm | 浏览器 UI 主入口（512 MB 解包 / 48 MB 内联） |
| `convert_edz_with_profile` | `(bytes, filename, profile) → String` | `wasm`\|`native`\|`meta` | Node/插件后台处理大归档（实测西门子 5SY 解包 1039 MB，wasm 档会拒绝） |
| `convert_edz_with_limit` | `(bytes, filename, mb) → String` | 自定义 | 大内存机把解包档提到 2048；硬顶 3072 |
| `validate_edz` | `(bytes) → bool` | — | 选文件后的快速反馈（魔数/中央目录） |
| `probe_edz` | `(bytes, filename) → String` | meta | 转换前判该走哪一档：回 `wasmProfileOk`/`nativeProfileOk` |
| `summarize_edz` | `(bytes, filename) → String` | wasm | 快速摘要 + 前 50 部件预览 |
| `get_version` | `() → String` | — | 引擎版本 |

**两条易踩的坑**：

1. **初始化函数不能叫 `init`**：`wasm-bindgen --target web` 的胶水用 `export default function init(...)`
   作模块加载器，同名导出会把它顶掉，调用方 `await init()` 变成
   `TypeError: Cannot read properties of undefined`。本仓用 `#[wasm_bindgen(start)] pub fn __wasm_start()`
   自动装 panic hook，无需手动调用。
2. **JS 侧 init 必须传对象**：`mod.default({ module_or_path: url })`，旧位置参数已弃用。

浏览器 UI 一律走 `convert_edz`（wasm 档），避免低配机 OOM；需要大文件时由调用方**显式**选 `native` 档。

---

## 5. `apps/cli`（`edz` 单文件 exe）详细设计

链路：`desktop agent（自然语言）→ edz.exe → 本地桥 → Chrome 扩展 → eleace 导入弹窗`。
设计契约是 `spec/agent-bridge-specification.md`，Windows 优先（macOS/Linux 后置）。

| 文件 | 行数 | 职责 | feature |
|---|---|---|---|
| `main.rs` | 715 | 命令分发 + stdout JSON 契约 + 退出码 | — |
| `bridge.rs` | 600 | 本地 WebSocket 桥：serve/status/send/put_payload/daemon | `bridge` |
| `embed.rs` | 329 | QuickJS 执行内嵌 mapper：convert/validate/unpack | — |
| `doctor.rs` | 382 | D1–D13 全链体检 + `--fix` | `bridge` |
| `audit.rs` | 303 | 本地 JSONL 审计留痕（白名单元数据） | — |
| `mcp.rs` | 239 | stdio MCP server（11 tools） | — |
| `skills.rs` | 183 | 内嵌 agent 指令的读取与安装（薄壳化） | — |

`default = ["bridge"]`；`--no-default-features` 得到**纯转换瘦身版**（去掉 tokio/tungstenite/rand/dirs 依赖树），
M1 场景（只转换不过桥）用它。`bridge` 相关命令用 `#[cfg(feature = "bridge")]` 整体条件编译。

### 5.1 命令面与契约

**stdout 一律 JSON**：`{ok:true, data}` 或 `{ok:false, error:{code, message}}`；**人读信息走 stderr**。
唯一例外：`skills get --raw`（直出 markdown）与 `doctor` 缺省人读表格 —— 要机器解析就别加 `--raw` / 加 `--json`。

三个统一出口（`ok` / `fail` / `emit`）都会登记审计结果，`main` 在 dispatch 后统一落一行：

```rust
fn main() -> ExitCode {
    let code = dispatch(cmd, &args);
    let (exit, ok, err, meta) = audit::take_result();   // 统一出口写入的侧信道
    audit::record_command(cmd, &args[..], exit, ok, err, start.elapsed(), meta);
    code
}
```

> **纪律**：新增命令出口必须经 `ok/fail/emit`；非 JSON 出口（help / `skills get --raw` / mcp 成功）
> 手工调 `audit::set_result_raw`。绕过统一出口 = 该命令不留痕。

**退出码语义**（宿主 agent 靠它判补救路径，MCP 侧映射进 `isError`）：

| 码 | 含义 |
|---|---|
| 0 | 成功 |
| 1 | 业务失败（解析/映射/校验不过/写盘失败） |
| 2 | 用法错（未知命令/缺参/多余参/非法 JSON） |
| 3 | 桥不可达（`bridge.down` / `bridge.payloadFailed` / `bridge.sendFailed`） |
| 4 | 用户拒绝确认 |
| 5 | 先决条件不满足（扩展离线 `ext.offline`；`eleace.*`/`design.*`/`cap.*` 类错误） |

命令清单（12 个入口）：`info` / `probe` / `extract` / `convert` / `validate` / `skills` /
`audit` / `bridge`（serve\|status\|send\|stop）/ `import` / `doctor` / `mcp` / `help`。
逐条参数与示例见 `rust-usage.md` §4。

`convert` 的关键实现细节：native 档提取 → **`drop(pkg); drop(bytes)`** 后再进 mapper →
只 parse 小元数据（`validation`/`diagnostics`/`report`），**ads 全文不进 Rust serde**（西门子 131 MB 教训）→
写盘 → 校验不过时**产物仍落盘供诊断**但 `exit 1`（与 mapper 语义一致：不 throw，交调用方裁决）。

### 5.2 `embed.rs`：QuickJS 大载荷内存策略

内嵌 mapper 由 `scripts/build-mapper-iife.mjs` 从 `packages/ads-mapper/dist/index.js`（扩展/Web 同一份 dist）打包，
`--check` 校验 sha256。**`embed.rs` 只 `include_str!`，不复制任何 mapper 逻辑**（同源铁律）。

西门子 131 MB ads 曾**两次 OOM**，现在的分阶段策略：

```mermaid
graph LR
    A["Rust: 中间模型 UTF-8 字节"] -->|"TypedArray::new_copy<br/>一次 memcpy，零 base64"| B["JS Uint8Array"]
    B -->|"__parseBytes<br/>TextDecoder + JSON.parse"| C["JS 对象树"]
    C -->|"new AdsMapper(opts).mapToAds()"| D["ads 对象树"]
    D -->|run_gc| E["getDiagnostics / getReport<br/>（小对象 __jsonBytes 拷出）"]
    E -->|"drop(mapper) + run_gc<br/>释放索引 Map"| F["validateAds(ads)"]
    F --> G["serialize_ads_chunked(ads)<br/>分段拷出 → Rust Vec&lt;u8&gt;"]
    G -->|"drop(ads) + run_gc"| H["flate2 gzip level 6"]
    H --> I["ConvertOutcome{ads_gz, material_count, diagnostics, validation, report}"]
```

**分段序列化 `serialize_ads_chunked`** 是核心，粒度选择是实测出来的：

| 方案 | 结果 |
|---|---|
| 整包 `JSON.stringify` | 131 MB 字符串在 QuickJS 里是 UTF-16（~232 MB）+ TextEncoder 输出 + 对象树同时驻堆 → **必超 2 GB** |
| 逐标量 stringify | 11k 字符串 + 10k 键 ≈ **4 万次 FFI**，debug 档分钟级（第一版踩坑） |
| ✅ **按体量阈值递归拆分** | `CHUNK_THRESHOLD = 64 KB`：`approx_size(v) ≤ 64KB` 整体一次拷出；大数组逐条、大对象逐键递归。西门子 FFI ≈ 资源总数（~800），峰值 JS 堆增量 = 最大单条 layout（~915 KB） |

`approx_size` 只求**上界估算**（字符串按 `len×2+2` 算 UTF-16 最坏全转义，对象/数组递归求和），用于决定拆分粒度，不要求精确。
输出与整包 `JSON.stringify` **字节级一致**（键序 = JS 插入序，无空格）。

其它约束：`rt.set_memory_limit(2 GB)`、`set_max_stack_size(8 MB)`；
gzip 在 **Rust 侧**（flate2/zlib-rs，level 6 = pako 默认），JS 堆不背 pako 的输入副本+输出+内部窗口；
`js_to_bytes` 的 `unsafe { ab.as_bytes() }` 有明确 SAFETY 注释（拷出期间不跑任何 JS）。

> ⚠️ `edz validate <大.ads>` 会把整包重新 `JSON.parse` 进 QuickJS 做 zod 全量遍历，
> debug 档**分钟级**（西门子实测 >3 min）。`convert` 内嵌的 `validateAds` 才是快路径（ads 树已在内存）。
> `unpack_ads` 因此只验 `"format":"ea-part-ads"` 头，不做 JS 往返。

### 5.3 `bridge.rs`：零配对本地桥

**用户不贴任何配对码**（2026-12-10 用户裁决）。身份靠**浏览器强制的 Origin 头**：

| 角色 | 校验 | 依据 |
|---|---|---|
| `extension` | Origin 必须 `chrome-extension://` 或 `moz-extension://` | 网页 JS 无法伪造 Origin → 恶意站点（`http(s)://`）连不进 |
| `cli` | 必须**无 Origin** | 浏览器页面一律带 Origin；本机非浏览器进程才发得出无 Origin 的 ws |
| 两者 | `protocol` 必须匹配（当前 = 1） | 防假桥 / 旧版混连 |

握手拒绝与通过都写日志（此前扩展「连不上」时桥侧一个字都不记，只能靠猜）。

```mermaid
sequenceDiagram
    participant EXT as Chrome 扩展
    participant SRV as edz bridge serve<br/>(127.0.0.1:47632-47641)
    participant CLI as edz status/send/import
    participant FS as %LOCALAPPDATA%\edz\bridge.json

    Note over SRV: 端口占用则顺延，实际端口原子写发现文件
    SRV->>FS: write {port, pid, protocol}（无 token/pairingCode）
    EXT->>SRV: ws connect（扫候选段）+ hello{role:extension, protocol}
    SRV->>SRV: accept_hdr_async 捕获 Origin → 校验通过
    SRV-->>EXT: hello.ok{protocol, port}
    Note over SRV,EXT: 新扩展顶掉旧会话（发 kicked）；心跳 60s 判 stale

    CLI->>FS: read_discovery()
    CLI->>SRV: ws connect + hello{role:cli}（无 Origin）
    CLI->>SRV: putPayload{dataB64}
    SRV-->>CLI: payloadUrl{http://127.0.0.1:PORT/payload/<one-shot-token>}
    CLI->>SRV: send{cmd:"importAds", args:{adsUrl}}
    SRV->>EXT: cmd{id, cmd, args, requireConfirm:true}
    EXT->>SRV: GET /payload/<token>
    SRV-->>EXT: 200 + bytes（取后即焚；半关写侧 + drain 读）
    EXT->>EXT: 打开 eleace 导入弹窗
    Note over EXT: ★ 入库永远由用户人工点确定（L3）
    EXT-->>SRV: result / event(import.result, import.confirmed)
    SRV->>SRV: 审计留痕 + 转发给所有 cli 控制连接
    SRV-->>CLI: result（--wait 时）
```

实现要点（每条都对应一次真实故障）：

- **端口**：默认 47632，占用顺延 10 个候选（47632–47641），全占则 `bridge.portExhausted`。
- **帧上限 256 MiB**（`ws_config()`）：`putPayload` 把整包 ads gzip base64 作**单条文本帧**，
  西门子级 gzip ~15 MB → base64 ~20 MB，超 tungstenite 默认 16 MiB。serve 接收侧与 cli 发送侧同配。
- **会话唯一 id `NEXT_EXT_ID`**：新扩展顶掉旧会话发 `kicked`；断开清理**只清自己的 id**
  （防旧连接的滞后 close 清掉刚建立的新会话）。
- **一次性载荷**：同端口 `GET /payload/<token>`（`peek` 首块分流，非 ws 升级即走 HTTP），
  token 32 位去易混淆字符，**取后即焚**（`HashMap::remove`）。
- **大响应体优雅关闭**：写完直接 full shutdown + drop socket 会 RST 截断（客户端 fetch 报 terminated）。
  改为**半关写侧**（发 FIN）再 drain 读到 EOF，30 s 上限防慢客户端挂死。
- **命令白名单**：`getStatus` / `importAds` / `readContext`，其余 `cmd.notWhitelisted`；
  转发帧一律带 `requireConfirm:true`。
- **守护进程**：`spawn_daemon` 幂等（发现文件在且 300 ms 内可连 → 直接返回现有 pid）；
  Windows `DETACHED_PROCESS|CREATE_NEW_PROCESS_GROUP|CREATE_NO_WINDOW`（关终端不死、无黑窗），unix `process_group(0)`；
  stdio 全 null，日志走 `serve.log`（>4 MB 截半，简单滚动，不引日志框架）。
- **`stop` 只停自家 serve**：先核实 pid 的**命令行**确实含 `edz`+`bridge`+`serve`，再按 pid 终止，
  **绝不按映像名杀**。平台差异踩过的坑：Windows 用 PowerShell CIM（`wmic` 在沙箱黑名单）；
  Linux 读 `/proc/<pid>/cmdline`；**macOS 没有 `/proc`** —— 早先挂在 `#[cfg(unix)]` 下导致恒 false、
  `stop` 返回「成功但什么都没停」、桥继续占端口、升级 exe 撞端口，改用 BSD `ps -p <pid> -o command=`；
  其余 unix 保守返回 false（宁可停不掉也绝不误杀）。
- **发现文件路径**：`dirs::data_local_dir()`（Win `%LOCALAPPDATA%` / mac `~/Library/Application Support` /
  其余 `$XDG_DATA_HOME` 或 `~/.local/share`），与 `audit::base_dir()` **逐平台对齐**（改前 macOS 上两边会分家）。

### 5.4 `audit.rs`：本地留痕

每条命令与桥事件落一行 JSONL 到 `<data_local>/edz/audit.log`：时间/命令/参数摘要/exit/错误码/耗时/关键结果元数据。

**隐私与安全设计**（不是可选项）：

- **绝不写 ads 全文与凭据**。结果只按 `META_KEYS` 白名单抽取小标量（`materials`/`adsBytes`/`valid`/`port`/…），
  **深度 ≤ 3**、**至多 24 项**、字符串**字符安全截断** 160（按字节切中文会 panic）。
- `CREDENTIAL_KEYS`（`token`/`authorization`/`jwt`/`password`/`secret`/…，大小写不敏感）**整棵子树剔除**，
  与扩展侧 `stripCredentials` 同一集合。
- 参数摘要 `summarize_args`：flag 原样（截 40）、**路径只留文件名**、内联 JSON 一律 `<json>`
  （防大载荷与 `adsUrl` 里的 one-shot token 落盘）。
- 滚动上限默认 1 MB，超限转存 `audit.log.1`（**只留一代**），磁盘永不膨胀。
- **best-effort**：写失败绝不影响命令本身（不 panic、不改 exit code）。
- 不依赖 `dirs` crate（它是 `bridge` feature 的可选依赖，瘦身档也要能留痕）→ 自己按平台解析 env。
- 时间戳自己算（`iso_utc`，Howard Hinnant `civil_from_days`），不为审计引 chrono。
- 环境变量：`EDZ_AUDIT_DIR`（重定向，e2e 隔离）、`EDZ_AUDIT_MAX_BYTES`（调上限，测试用）。

**两类记录者**：命令由 `main` 统一出口留痕（`kind:"cmd"`）；扩展回来的 `result`/`event`
（`import.result` / `import.confirmed` / `cmd.result`）由 **serve 守护进程**留痕（`kind:"event"`）——
取消/入库确认这类事后事件只有常驻的 serve 看得到。

### 5.5 `doctor.rs`：D1–D13 全链体检

每项独立报告，**不因前项失败跳过后续可查项**（不可查的显式 `skip` 并说明原因）。

| ID | 检查 | 手段 |
|---|---|---|
| D1 | CLI 版本 / 内嵌 mapper sha | 编译期常量 |
| D2 | 桥 serve | 发现文件 + status 握手 |
| D3 | 浏览器进程 | Windows `tasklist` **只读枚举**（不杀任何进程） |
| D4 | 扩展 ws 连接 | status 快照 `ext.ok` / `lastSeenSecs` |
| D5 | 扩展身份（Origin 校验） | 同上 |
| D6 | eleace 登录（页面就绪代理） | `getStatus` → `capabilities.aicmd` |
| D7 | design 页 | `getStatus` → `designTab.url` |
| D8 | AICmd 能力 | `hello.capabilities`（运行时探测，不信文档快照） |
| D9 | QuickJS 引擎冒烟 | `validate_ads` 对最小合法包 |
| D10 | 工作目录可写 | `<data_local>/edz/work` 写删探针 |
| D11 | 宿主技能安装 | 薄壳存在 + 与 exe **同源**比对 |
| D12 | exe 在 PATH | 纯函数 `path_hit`（不改 PATH，只报） |
| D13 | 磁盘余量 | Win `GetDiskFreeSpaceExW` / 其余 `df -Pk`；<512 MB fail、<2 GB warn |

**`--fix` 只修自有组件**：拉起 serve（D2）、装宿主技能薄壳（D11）。
**绝不碰浏览器、绝不改 PATH、绝不删文件。**

工作目录落 `<data_local>/edz/work`（`EDZ_WORK_DIR` 可重定向），
**绝不在调用方 cwd 建 `.scratch`** —— agent 可能从用户主目录调 `edz`，在那儿建目录会污染 C 盘。

### 5.6 `mcp.rs`：stdio MCP server

JSON-RPC 2.0 over stdio（newline-delimited），**无第三方 MCP SDK 依赖**；协议面
`initialize` / `tools/list` / `tools/call` / `ping`（MCP 2024-11-05 核心子集）。

11 个 tools：`edz_info`、`edz_skills`、`edz_probe`、`edz_convert`、`edz_validate`、`edz_doctor`、
`edz_bridge_status`、`edz_bridge_serve`、`edz_import`、`edz_audit`、`edz_read_context`。

实现方式：**每个 tool 复用子进程 `edz <cmd>`（自身 exe）**，stdout JSON 原样透传，
`exit != 0` → `isError:true` + 附一行退出码语义说明（宿主无需理解 exit code）。
好处是 CLI 与 MCP **永远同版本、同契约**，不存在两套实现漂移。

安全边界不变：`importAds` 仍只开弹窗（L2），入库永远人工（L3）；`readContext` 只读白名单（L1）；凭据零经手。
`initialize` 的 `instructions` 直接把工作流与安全规矩告诉宿主 agent（先 `edz_skills(name=core)` 再动手）。

### 5.7 `skills.rs`：薄壳化 agent 指令

**为什么内嵌**：分发出去的 `SKILL.md` 只是发现用薄壳，正文由 `edz skills get` 现吐，
与 exe 同版本 → 杜绝「skill 教旧命令面」的漂移。薄壳本身也内嵌（`STUB`），
所以 `edz skills install` **不依赖仓库、不依赖网络**，解压 exe 即可装技能。

三份正文（`core` / `commands` / `workflows`）+ 整包指纹 `bundle`（64 位 sha，`edz info` 回显，agent 可判指令是否更新过）。
`install` **只写一个文件、不删任何东西**；已存在且内容不同 → 需 `--force`（避免静默覆盖用户改过的技能）。
目标目录 `%USERPROFILE%\.workbuddy\skills\edz-eleace\SKILL.md`（unix `$HOME/.workbuddy/skills`）。

---

## 6. 安全模型

### 6.1 不可信输入的分层防护

| 层 | 防护 | 位置 |
|---|---|---|
| 容器 | 魔数 / ZIP 中央目录校验（`is_edz`）；非 EDZ 直接拒 | `extract_bytes` |
| 体积 | 压缩包上限、解包上限、文件数上限 | `limits.rs` |
| 压缩炸弹 | expanded/compressed > 100:1 拒绝 | `check_compression_ratio` |
| 内存 | 内联总预算 + 3D 子预算 + 单文件上限；超限**只跳资产不失败** | `AssetStore` |
| WASM | 解包档硬顶 3072 MB（线性内存 4 GB，序列化峰值翻倍） | `wasm_with_expanded_mb` |
| JS 引擎 | QuickJS `memory_limit 2 GB` / `max_stack_size 8 MB` | `embed.rs` |
| 网络 | HTTP 只绑 `127.0.0.1`；桥只绑回环 + Origin 校验 | `main.rs` / `bridge.rs` |
| 载荷 | one-shot token 取后即焚；大帧有 256 MiB 上限 | `bridge.rs` |
| 日志 | 白名单元数据 + 凭据子树剔除 + 路径只留文件名 | `audit.rs` |
| 进程 | 只按**核实过命令行**的 pid 停自家 serve，绝不按映像名杀 | `bridge.rs` |

### 6.2 三级确认模型（不可妥协）

| 级 | 语义 | 实现 |
|---|---|---|
| **L1** | 只读，免确认 | `readContext` 白名单键（loginInfo/organizations/folderTree/…） |
| **L2** | 开弹窗，不入库 | `importAds` 只让扩展打开 eleace 导入弹窗 |
| **L3** | **入库永远人工点确定** | 任何 agent 不得代点；e2e 只走取消路径 |

转发帧恒带 `requireConfirm:true`；MCP tool 描述里也明写「返回 materialCount 后必须提醒用户去浏览器确认」。

### 6.3 vendor 只读与唯一的下游改动

**铁律：`crates/vendor/openecraft` 只读**。修 bug 优先在 `edz-worker/src/extractor.rs` 适配层或 mapper 侧；
确需改引擎 → 改 vendor 副本并记 `docs/changelog.md` 的 vendor diff。

**唯一既存先例**（commit 5136bd5）：`openecraft-i18n` 加下游 feature `no-catalog`。
必须照这个模式：`#[cfg(feature = "…")]` **纯新增**块 + 原代码体**逐字不动** +
上下包 `DOWNSTREAM ADDITION (edz-man)` 注释标记 → 上游同步时 diff 是纯新增、零冲突，
且默认 feature 路径下 vendor 自身行为与其测试完全不变。**禁止直接改 vendor 现有行**（每次升级都冲突）。

`edz-worker` 给 `openecraft-i18n` 开两个 feature，省下 **15.4 MB** 纯死重：

| feature | 作用 | 省 |
|---|---|---|
| `lazy` | 不把 16 种「非必需语言」目录编进产物（上游注释即为 WASM 场景设计的开关） | 13.05 MB |
| `no-catalog` | 连 4 种必需语言（en/de/fr/es）的 `required.tsv` 也不编进产物（下游新增） | 2.36 MB |

**零行为影响的证据链**（逐条实测，非推断）：① 自有代码 grep `i18n` 零命中；② 无人调 `set_lang()/init()/install()`
→ `CURRENT` 恒 0 → `lang()` 恒 `Lang::En`；③ `translate()` 的 En 分支直接返回入参，连表都不查；
④ `table()` 是 `OnceLock` 懒初始化，只有 De/Fr/Es 分支才碰 → 永不初始化；
⑤ 唯一大量用 `tr_fmt!` 的 `report.rs` 是孤岛，我们只调 `read/Edz/EdzFile/is_edz`；
⑥ 德语探针：9 个德语词在 wasm 里都能 grep 到，但转换出的 `.ads` 一个德语字都没有；
⑦ **端到端实证**：清空 `required.tsv` 后重编（1.45 MB）跑真实 ABB.edz，与含表版（3.82 MB）
`ads-compare` 结果 **IDENTICAL**（解压后仅 `exportedAt` 时间戳不同）。
兜底：即使将来有人 `set_lang(De)`，空表 get 失败会 `unwrap_or(en)` 回落英文，不 panic。

> ⚠️ cargo feature **全局合并**：`apps/cli` 经 `edz-worker` 依赖也会带上，
> 改完必须 `cargo check -p edz-cli` + `cargo test -p edz-cli` 复验。
>
> ⚠️ **既存失败基线（别再查第二遍）**：`cargo test -p openecraft-i18n` 恒有 **4 个失败**
> （`scan::tests::{members_map_to_areas,the_workspace_is_scanned}`、
> `translate::tests::{all_texts_used_in_the_sources_are_in_the_catalog,texts_are_in_the_file_of_their_area}`），
> 全部 panic 在 `scan.rs:48` 读 `crates/vendor/openecraft/Cargo.toml` → `NotFound`：
> 该根 manifest vendor 化时未带入，与任何 catalog/翻译改动无关。默认路径 25 通过 / 4 失败 = 正常基线。
> CI 只 `cargo build`、不跑 vendor 测试，不阻塞发布。

---

## 7. 构建配置与磁盘策略

### 7.1 profile 策略（根 `Cargo.toml`）

```toml
[profile.release]
lto = "thin"          # 非 fat：支持多 codegen unit 且仍跨 unit 内联，体积损失极小
codegen-units = 1
strip = "symbols"
```

**两组逐 crate 覆盖，都必须逐个指名**（关键陷阱）：

| 覆盖 | 对象 | 原因 |
|---|---|---|
| `[profile.dev.package.<vendor>] debug = false` | vendor 六 crate | 实测 `openecraft-core` 单份 debug rlib **1.4 GB**，四份副本吃 4.3 GB。vendor 只读、无断点调试需求 |
| `[profile.release.package.<vendor>] codegen-units = 16` | vendor 六 crate | CI 实测 `openecraft-edz` 仅 13 文件/192 KB 却独占 418 s（总 616 s 的 68%），期间 4 核机只用 1 核 |

> ⚠️ **`[profile.*.package."*"]` 对 workspace 成员无效**：vendor 六 crate 经 path 依赖**已是 workspace 成员**，
> `"*"` 只覆盖非成员的外部依赖 —— 实测体积不降。必须逐个指名（已踩）。
> 自有 `edz-worker`（最终 wasm，体积敏感）/ `edz-cli` **不在**覆盖列表，保留完整调试信息与 CGU=1。

`codegen-units = 16` 的代价被 thin LTO 吸收（仍跨 unit 内联），体积损失极小；
`openecraft-edz` 慢的根因是它依赖 `image`(png/jpeg) + `sevenz-rust2` + serde derive，泛型展开量大，
`opt-level=3` 单线程优化就是分钟级。

### 7.2 WASM 构建配置（`edz-worker/Cargo.toml`）

```toml
[package.metadata.wasm-pack.profile.release]
wasm-opt = ["-O", "--all-features"]
```

`--all-features` 是**必须的**，两轮 CI 实录：

- run 48695639889：`Bulk memory operations require bulk memory`（`memory.copy` / `memory.fill`）
- run 48699235142：加了 `--enable-bulk-memory` 后又报 `i32.trunc_sat_f64_u` / `i64.trunc_sat_f64_s` → nontrapping-float-to-int

逐个加 `--enable-*` 是打地鼠。**根因**是根 `Cargo.toml` 的 `strip = "symbols"` 会移除 `target_features`
自定义段，wasm-bindgen 因此探测不到产物启用了哪些 feature，只能给 wasm-opt 传空集合。
rustc ≥1.82 对 `wasm32-unknown-unknown` 默认产出多种「新」指令 → 校验阶段直接
`Fatal: error validating input`，Build WASM 整步失败。
（本机 Windows binaryen 130 `b80e3225` 恰好都认，CI 的 `24f8fc61` 不认 → 曾表现为「本地能过 CI 挂」。）

不用 `wasm-opt = false` 兜底：产物 17 MB，放弃 `-O` 体积会明显变大。代价是 wasm-opt 多跑一遍校验
（本地实测 17.7 MB / 14.4 s，可接受）。

`crate-type = ["cdylib", "rlib"]`：cdylib 给 wasm-pack，rlib 给 native（`apps/cli` 依赖它）。

### 7.3 磁盘止血（D 盘常年紧张）

- **cargo 按「feature 组合 × 产物类型」各存一份 build 副本，且永不自动回收旧的**：
  切一次 `--no-default-features`、跑一次 `cargo test` 就多一份。实测 `openecraft-core` 攒 4 份 = 4.3 GB、
  整仓 `target/` 涨到 11 GB（当前 8.3 GB）。
- 回收：`node scripts/clean-build-cache.mjs [--dry-run]`（按 crate × 产物类型分组，各留最新一份 → 不触发全量重编）。
  `cargo clean gc` 只动全局 registry cache，**不动 target**。
- 编译前查余量（>5 GB）；`LNK1102`/`LNK1180`/`no space on device` = 磁盘或内存不足 →
  `CARGO_INCREMENTAL=0` + `-j 2` 重试。首次全量 ~5–12 min 正常。
- 重编前查 **exe 锁**：serve/convert/validate 进程占用 `target/debug/edz.exe` 时 cargo 报
  `failed to remove edz.exe (os error 5)` → 按 **PID** 停 serve 再编（绝不按映像名杀）。

---

## 8. CI 与发布（`.github/workflows/release.yml`）

触发：推 `v*` tag，或 `workflow_dispatch`。

```mermaid
graph LR
    subgraph ext["job: ext（windows-latest）"]
        E1[pnpm install --frozen-lockfile] --> E2[Rust stable + wasm32 target]
        E2 --> E3[装 wasm-pack]
        E3 --> E4["build:wasm → build:mapper → sync:wasm"]
        E4 --> E5["★ check:embed（sha256 同源校验）"]
        E5 --> E6["package:ext（bsdtar 出 zip）"]
    end
    subgraph cli["job: cli（windows-latest / macos-latest）"]
        C1[build:mapper + check:embed] --> C2["cargo build -p edz-cli --release"]
        C2 --> C3["冒烟：edz info + edz skills list"]
        C3 --> C4["macOS：双 target + lipo 合成 universal"]
        C4 --> C5["可选：codesign + notarytool（无 secrets 则跳过）"]
        C5 --> C6[package-release.mjs 出平台 zip]
    end
    subgraph rel["job: release（ubuntu-latest，仅 tag）"]
        R1[下载全部平台 zip] --> R2["sha256sum *.zip > checksums.txt"]
        R2 --> R3["建 GitHub Release（draft: true）"]
    end
    ext --> cli --> rel
```

设计要点：

- **扩展 zip 两平台共用**（纯 WASM + JS，无 native），只在 `ext` job 打一次。
  放 `windows-latest` 而非 `macos-latest`：GitHub 对 macOS runner **按 10 倍计分钟**、macOS arm64 排队紧、
  且本仓 WASM 一直在 Windows 上用 wasm-pack 构建（路径最熟）。
  **不能放 ubuntu**：`package-extension.mjs` 用 `tar -a -cf` 出 zip，只有 bsdtar 支持（GNU tar 不行）。
- `windows-latest` 默认 shell 是 pwsh，没有 sh 管道 → 装 wasm-pack 那步必须显式 `shell: bash`。
- `pnpm/action-setup@v4` **不传 version**：根 `package.json` 有 `packageManager` 字段，
  两者同时存在会报「Multiple versions of pnpm specified」。
- **`check:embed` 是同源闸门**：过期说明有人改了 skill/mapper 却没重跑 embed，此时编出来的 exe 会带旧正文 —— 必须在此拦下。
- macOS 签名凭据放 **workflow 级 env**：step 的 `if` 能可靠读到 env 上下文，但读不到「同一 step 自己 `env:` 块里」的值
  —— 放 step 级会导致 `if` 恒 false、签名整段被静默跳过，产出未签名包却不报错。
- `checksums.txt` 在 **release job** 里算而不是在 `package-release.mjs` 里：只有这里能看到 merge 之后的全部平台产物，
  一个文件覆盖所有平台。格式是 sha256sums 标准 `"<hex>  <filename>"`（两空格），
  供 `scripts/release/bootstrap.{ps1,sh}` 下载后校验。
- Release 建为 **draft**，人工核对后再发布（`/releases/latest` 排除 draft/prerelease，草稿期匿名访问 404）。

---

## 9. 测试策略（Rust 侧 23 个用例）

| 位置 | 数量 | 覆盖 |
|---|---|---|
| `edz-worker/src/b64.rs` | 3 | base64 往返、兼容旧 `number[]`、空数组 → 空串 |
| `edz-worker/tests/integration_test.rs` | 8 | 真样本端到端（见下） |
| `apps/cli/src/audit.rs` | 4 | 白名单+凭据剔除+截断、参数摘要、`iso_utc` 已知纪元、滚动与 tail |
| `apps/cli/src/doctor.rs` | 4 | `path_hit`、`parse_df_avail_kb`、`fmt_bytes`、`norm_lf` |
| `apps/cli/src/skills.rs` | 4 | 文档非空且已剥 frontmatter、bundle sha 64 位、薄壳含硬规矩、`--full` 含全部文档 |

**8 个集成用例**：`package_defaults`、`ids_are_deterministic`、`rejects_non_edz`、`json_roundtrip`、
`siemens_5sy_parse`、`abb_single_part_parse`、`siemens_assets_deduped_and_no_skips`、`skip_reason_is_unambiguous`。

样本：`ABB.2CSA255908R9135.edz`(19.9 MB) / `西门子5SY小型断路器_3D大学.edz`(2.6 MB) / `ACS510_电气CAD论坛.edz`(480 KB)。

> ⚠️ **防假绿**：样本缺失时相关测试**静默跳过**（CI 无大文件环境仍能通过）。
> 本地验收必须确认样本被找到 —— 跑 `cargo test -- --nocapture` 看 `SAMPLES DIR = ...` 一行，
> 且**耗时非 0**（真跑约 170 s；全在 0.00 s 内「8 passed」= 全跳过的假绿）。
> 可用 `EDZ_SAMPLES_DIR` 显式指定。

关键断言举例（去重回归）：唯一资产数 < 100（未去重会是 1255）、内联字节 < 64 MB、
无空数据资产、无 `ASSET_SKIPPED`/`MESH_SKIPPED` 诊断。

---

## 10. 设计权衡备忘（为什么不是别的做法）

| 决策 | 备选 | 为什么这样 |
|---|---|---|
| 中间模型放 Rust、映射放 TS | 全 Rust | 映射是业务规则且需与 Web/扩展**同源**；Rust 重写会产生第二套真相 |
| CLI 内嵌 QuickJS 跑 mapper | 让 agent 调 Node | 单文件分发、零依赖、版本与 exe 绑定；QuickJS 足够（纯 JSON 变换） |
| ads gzip 在 Rust 侧 | JS 侧 pako | JS 堆会同时背输入副本+输出+内部窗口 → 131 MB 级 OOM |
| 分段序列化 | 整包 stringify / 逐标量 | 前者 OOM，后者 4 万次 FFI 分钟级；64 KB 阈值是实测平衡点 |
| 桥用 Origin 校验 | 配对码 / token | 用户裁决「傻瓜式」零配对；Origin 由浏览器强制、网页 JS 无法伪造 |
| 大载荷走一次性 HTTP | ws 分块 | 单帧 256 MiB 已够；HTTP 取后即焚语义简单，扩展侧用 fetch 即可 |
| MCP tool 复用子进程 CLI | 直接调内部函数 | 保证 CLI 与 MCP 永远同契约、无两套实现漂移 |
| 审计白名单抽取 | 记全量 JSON | ads 全文与凭据绝不能落盘 |
| vendor 只读 + 纯新增 feature | 直接改引擎 | 上游可整体替换同步；改现有行会导致每次升级冲突 |
| 资产 base64 而非 `number[]` | serde 默认 | `number[]` 每字节 3.9 字符，268 MB 资产 → 1.04 GB JSON，实测写爆磁盘（`StorageFull`） |
| id 确定性而非 UUID | 随机 UUID | ADS `refKey` 必须跨次导出稳定，否则重复导入产生重复实体 |

---

## 11. 关联文档

| 文档 | 内容 |
|---|---|
| `rust-usage.md` | **Rust 层使用手册**：构建/运行/WASM API/HTTP API/CLI 命令/examples/测试/排障 |
| `development.md` | 权威开发指南（环境、通道选择、开发约定、诚实边界、故障排查） |
| `architecture.md` | 系统总览（Rust worker + mapper + 前端） |
| `architecture-extension.md` | 扩展架构（4 mermaid：数据流/导入时序/依赖地图/更新流水线） |
| `spec/agent-bridge-specification.md` | **桥接设计契约**（CLI/桥/扩展/skill 的权威规格） |
| `wasm-guide.md` | WASM 构建 / API / 部署 / 故障排除 |
| `api-map.md` | eleace REST + AICmd 逆向地图（导入侧唯一依据） |
| `changelog.md` | 变更史（含 vendor diff 记录） |
| `../AGENTS.md`、`../crates/edz-worker/AGENTS.md`、`../apps/cli/AGENTS.md` | 操作手册与硬规矩（违反必出错） |
