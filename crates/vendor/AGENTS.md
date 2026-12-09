# AGENTS.md — crates/vendor/openecraft（上游引擎副本，只读）

OpenECraft 上游 6 个 Rust crate 的本地闭包副本（MIT/Apache-2.0），与线上
<https://openecraft.org/tools/edz-viewer/> 同一 `openecraft_edz::import/read` 入口。
上游：<https://github.com/nilres/OpenECraft>

## 内容

```
openecraft/crates/
├── openecraft-edz     # EDZ 容器解析（ZIP/7z）+ 部件提取入口
├── openecraft-parts   # EPLAN 部件模型 / functiontemplate 解析
├── openecraft-core    # 基础类型
├── openecraft-base    # 底层工具
├── openecraft-i18n    # 多语言
└── openecraft-query   # 查询
```

依赖链全为纯 Rust（sevenz-rust2 / image 等），无 native-only crate，可编译 wasm32-unknown-unknown。
`openecraft-step`（Rittal STEP 3D）vendor 时已剥离——**不支持 Rittal 配置器 ZIP-EDZ**。

## 规矩

1. **只读，勿改**。修 bug 优先在 `crates/edz-worker/src/extractor.rs`（适配层）或 `packages/ads-mapper` 侧解决。
2. 确需改引擎 → 改本副本并在 `docs/changelog.md` 记录 diff；**勿回写** `edz-man/references-archive`（那只是历史来源，构建零引用）。
3. 升级 = 整体替换 `openecraft/` 目录 + 全链回归（cargo test + vitest + 双样本 e2e + UI 冒烟）。
4. 已知预存在测试失败：`changelog::tests::the_changelog_of_the_repository_has_the_version_of_the_workspace`
   读 `CARGO_MANIFEST_DIR/../../CHANGELOG.md`，vendor 化时未带入该文件。非代码问题，勿为它改引擎。
5. 被 `crates/edz-worker/Cargo.toml` 以 path 依赖引用（`../vendor/openecraft/crates/...`）。独立闭包，OpenECraft 原仓库不需要在场。
