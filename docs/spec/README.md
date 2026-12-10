# 本地文档库

这个文件夹包含所有项目规格说明和参考文档的本地副本。

## 📚 文档列表

### 1. 核心规格文档

#### `edz-converter-specification.md`
**EDZ to ADS 转换器技术规格说明**

**内容**:
- 项目概述和目标
- 系统架构设计
- 输入格式：EPLAN EDZ 结构
- 输出格式：ADS 包结构
- 数据映射规则：EPLAN → ADS
- 存储库分析和重用策略
- 技术决策和理由
- 用户体验流程
- 成功标准
- 未来考虑

**关键部分**:
- **第 2 节**: 混合 TypeScript + Rust 架构
- **第 3 节**: EDZ 文件结构详解
- **第 4 节**: ADS 数据模型
- **第 5 节**: EPLAN → ADS 映射表
- **第 7 节**: 技术决策理由

**适用于**:
- 理解整体系统设计
- 了解数据转换规则
- 学习架构决策背景

---

#### `edz-converter-plan.md`
**EDZ to ADS 转换器实施计划**

**内容**:
- 分阶段实施策略
- Stage 0: 解析器验证
- Stage 1: 基本 EDZ 到 ADS 转换
- Stage 2: 2D 宏和符号转换
- Stage 3: 高级工程数据
- 验收标准
- 风险缓解策略

**关键部分**:
- **Stage 0**: 测试包收集和解析器集成
- **Stage 1**: 基本数据转换流程
- **Stage 2**: 图形资产处理
- **Stage 3**: 3D 模型和复杂元数据
- **验收标准**: 每个阶段的完成标准

**适用于**:
- 了解开发路线图
- 跟踪实施进度
- 理解各阶段目标

---

#### `ea-part-structure.types.ts`
**ADS 包结构 TypeScript 类型定义**

**内容**:
- ADS 文件格式完整类型定义
- 包结构：`AdsPackage`
- 资源类型：符号、宏、图片、布局、功能、品牌、分类
- 材料定义：`AdsMaterial`
- 引用键约定

**关键类型**:
- `AdsPackage`: 根包结构
- `AdsMaterial`: 部件/材料定义
- `AdsSymbol`: 2D 符号资源
- `AdsMacro`: 宏资源
- `AdsBrand`: 品牌信息
- `AdsCategory`: 分类树

**适用于**:
- 理解 ADS 数据结构
- 编写转换器代码时参考
- 验证输出格式正确性

---

## 🎯 使用指南

### 场景 1: 开始新功能开发

**步骤**:
1. 阅读 `edz-converter-plan.md` 确认当前阶段
2. 查看 `edz-converter-specification.md` 了解相关数据映射
3. 参考 `ea-part-structure.types.ts` 编写代码

**示例**:
```typescript
// 参考 ea-part-structure.types.ts
import type { AdsMaterial, AdsPackage } from './types/ads-types.js';

// 创建 ADS 材料
const material: AdsMaterial = {
  refKey: 'mat::part-001',
  partNumber: 'ABC-123',
  // ... 其他字段参考 ea-part-structure.types.ts
};
```

### 场景 2: 理解数据转换

**步骤**:
1. 在 `edz-converter-specification.md` 查找第 5 节（数据映射）
2. 找到对应的 EPLAN 字段
3. 查看映射到的 ADS 类型
4. 在 `ea-part-structure.types.ts` 中确认类型定义

**示例**:
```
EPLAN 字段 → ADS 字段
─────────────────────────────────────
T_ARTICLE_NR → AdsMaterial.partNumber
T_ORDER_NR → AdsMaterial.orderNumber
产品图片 → resources.pictures[]
2D 符号 → resources.symbols[]
```

### 场景 3: 验证实施计划

**步骤**:
1. 打开 `edz-converter-plan.md`
2. 找到当前 Stage 的验收标准
3. 对照检查已完成的功能
4. 确认下一步工作

**当前进度**:
- ✅ Stage 0: 解析器验证（已完成）
- ✅ Stage 1: 基本转换（已完成）
- ✅ Stage 2: 2D 图形（已完成）
- ✅ Stage 3: 高级数据（已完成）
- 🔄 Phase 1: 集成和文档（进行中）

### 场景 4: 调试转换问题

**步骤**:
1. 确定问题涉及的数据类型（部件、符号、宏等）
2. 在 `ea-part-structure.types.ts` 中查找相关类型定义
3. 在 `edz-converter-specification.md` 中查找映射规则
4. 检查代码是否按规格实现

---

## 📖 文档关系

```
edz-converter-specification.md
  ↓ (定义"做什么")
  │
  ├─→ 系统架构
  ├─→ 数据格式
  ├─→ 映射规则
  └─→ 技术决策
  
edz-converter-plan.md
  ↓ (定义"怎么做")
  │
  ├─→ Stage 0: 验证
  ├─→ Stage 1: 基础
  ├─→ Stage 2: 2D
  └─→ Stage 3: 高级
  
ea-part-structure.types.ts
  ↓ (定义"数据结构")
  │
  ├─→ AdsPackage
  ├─→ AdsMaterial
  ├─→ AdsSymbol
  ├─→ AdsMacro
  └─→ 其他资源类型
```

---

## 🔄 文档同步

这些文档是从项目存储库复制的快照。

**源位置**:
- Project Store: `/cursor/stores/bc-0c4a2b4d-4806-4975-8ec5-001ff340c16a/`

**本地位置**:
- 仓库内: `cursor-ws/docs-local/`
- 推荐位置: `edz-man/docs-local/`（父目录）

**同步方式**:

1. **仓库内副本** (当前位置):
```batch
cd D:\Aaron\workspace\projects\2026\opc\edz-man\cursor-ws\docs-local
dir
```

2. **创建父目录副本** (推荐):
```batch
cd D:\Aaron\workspace\projects\2026\opc\edz-man
mkdir docs-local
xcopy cursor-ws\docs-local\* docs-local\ /Y
```

**更新频率**:
- 文档相对稳定，无需频繁同步
- 当规格或类型定义更新时手动同步
- 检查 Git 提交历史确认是否有更新

---

## 📝 快速参考

### 常用查询

#### "如何转换部件编号？"
→ 查看 `edz-converter-specification.md` 第 5.1 节（身份映射）

#### "ADS 包的根结构是什么？"
→ 查看 `ea-part-structure.types.ts` 中的 `AdsPackage` 类型

#### "Stage 2 的验收标准是什么？"
→ 查看 `edz-converter-plan.md` Stage 2 末尾的验收标准部分

#### "支持哪些 3D 模型格式？"
→ 查看 `edz-converter-specification.md` 第 4.3 节（当前限制）
→ Stage 3 中定义了 STEP、IGES 等格式支持

#### "如何处理多语言描述？"
→ 查看 `edz-converter-specification.md` 第 10.1 节（后 V1 增强）
→ 当前版本尚不支持，计划在未来版本添加

---

## 🛠️ 文档工具

### 在 VS Code 中搜索

```
Ctrl + Shift + F 搜索所有文档
Ctrl + P 快速打开文件
Ctrl + F 在当前文件中搜索
```

### 使用 grep 搜索（命令行）

```batch
# 搜索 "AdsMaterial"
findstr /s /i "AdsMaterial" *.md *.ts

# 搜索 "Stage 2"
findstr /s /i "Stage 2" *.md

# 搜索 "3D model"
findstr /s /i "3D model" *.md
```

### 使用 Git 跟踪变更

```batch
# 查看文档修改历史
git log --follow -- docs-local/

# 比较文档差异
git diff HEAD~1 docs-local/edz-converter-specification.md
```

---

## 📊 文档统计

| 文档 | 行数 | 大小 | 更新日期 |
|------|------|------|----------|
| `edz-converter-specification.md` | ~480 行 | ~30 KB | 2026-12-07 |
| `edz-converter-plan.md` | ~850 行 | ~50 KB | 2026-12-07 |
| `ea-part-structure.types.ts` | ~1,400 行 | ~90 KB | 2026-12-07 |

**总计**: ~2,730 行代码/文档

---

## 🔗 相关文档

项目仓库中的其他文档（monorepo 布局，2026-12-09 起）:

- `../development.md` - **权威开发指南**（含安装/测试/构建）
- `../architecture.md` - 系统架构总览
- `../architecture-extension.md` - Chrome 扩展架构
- `../api-map.md` - eleace 接口逆向地图
- `../wasm-guide.md` - WASM 指南
- `../changelog.md` - 变更史
- `../../README.md` - 项目说明

### 前瞻规格（未实现）

- `agent-bridge-specification.md` — **Agent ↔ CLI ↔ eleace 桥接设计**（apps/cli 单 exe 内嵌转换引擎 + apps/skills 能力包 + 扩展 ws 桥，v1.0 设计定稿 2026-12-10，未实现；先决条件链/AICmd 运行时探测/可扩展性已含）

本目录 `*-legacy.md`（installation / usage / testing / quickstart / local-setup / development / architecture-web / stage1）为 **gen-1 历史文档**，
描述的 `createStage3AdvancedConverter` 等 API 已删除（git 历史可查），仅作史料，勿照做。

---

## ❓ 常见问题

### Q1: 为什么需要本地文档副本？

**A**: 便于离线访问和快速参考。这些规格文档是项目的"单一真相来源"，
本地副本确保即使没有网络连接也能查阅。

### Q2: 文档和代码不一致怎么办？

**A**: 文档是规格说明，代码是实现。如果发现不一致:
1. 检查是否是实现 bug
2. 确认是否是有意的设计偏差
3. 更新文档或修复代码使其一致

### Q3: 如何知道文档是否过期？

**A**: 
- 检查文档底部的"最后更新"日期
- 对比 Git 历史: `git log -- docs-local/`
- 查看 CHANGELOG.md 了解最新变更

### Q4: 可以修改这些文档吗？

**A**: 
- 本地副本可以随意标注和修改（供个人使用）
- 要更新官方规格，应该通过 Git 提交到源位置
- 建议在源位置更新，然后同步到本地副本

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07  
**维护者**: EDZ Converter Team
