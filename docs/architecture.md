# EDZ to ADS Converter 架构文档（系统总览）

> 路径为 monorepo 布局（2026-12-09 起）。扩展侧详见 `architecture-extension.md`，开发实操详见 `development.md`（权威）。

## 系统概览

混合TypeScript + Rust架构，服务端处理模式：

```
┌─────────────────────────────────────────────────────┐
│          Web前端 (TypeScript + Vite)                │
│  • 文件上传界面                                      │
│  • 转换进度显示                                      │
│  • 结果预览                                          │
└─────────────────────────────────────────────────────┘
                        ↓ HTTP
┌─────────────────────────────────────────────────────┐
│          Rust EDZ Worker (Axum)                     │
│  • 接收EDZ文件                                       │
│  • 调用openecraft-edz解析                            │
│  • 提取部件、品牌、属性、图片                         │
│  • 资源限制和安全检查                                │
│  • 输出：中间模型JSON                                │
└─────────────────────────────────────────────────────┘
                        ↓ JSON
┌─────────────────────────────────────────────────────┐
│       中间模型 (Vendor-Neutral JSON)                │
│  • 供应商中立的组件表示                              │
│  • 解耦EPLAN和ADS格式                                │
│  • 支持未来扩展其他格式                              │
└─────────────────────────────────────────────────────┘
                        ↓ 映射
┌─────────────────────────────────────────────────────┐
│       TypeScript ADS Mapper                         │
│  • 读取中间模型JSON                                  │
│  • 映射到AdsPackage结构                              │
│  • 生成稳定refKey                                    │
│  • 解析关系引用                                      │
│  • 验证完整性                                        │
└─────────────────────────────────────────────────────┘
                        ↓ 打包
┌─────────────────────────────────────────────────────┐
│       ADS Packager                                  │
│  • JSON序列化                                        │
│  • Gzip压缩                                          │
│  • 生成.ads文件                                      │
└─────────────────────────────────────────────────────┘
```

## 组件详细设计

### 1. Rust EDZ Worker (`crates/edz-worker/`)

**职责**：
- 安全解析EDZ文件（7-Zip和ZIP格式）
- 提取制造商、部件、属性、图片等资源
- 执行资源限制和安全检查
- 输出供应商中立的中间模型

**关键模块**：
- `main.rs` - Axum Web服务器
- `extractor.rs` - EDZ提取逻辑（集成openecraft-edz）
- `intermediate.rs` - 中间模型数据结构
- `limits.rs` - 资源限制配置

**依赖**：
- `openecraft-edz` - EDZ解析库
- `axum` - Web框架
- `serde/serde_json` - 序列化

**API端点**：
- `GET /` - 健康检查
- `POST /convert` - 转换EDZ文件

### 2. TypeScript ADS Mapper (`packages/ads-mapper/`)

**职责**：
- 读取中间模型JSON
- 映射到ADS包结构
- 生成稳定的引用键（refKey）
- 验证所有引用完整性
- 序列化并压缩为.ads文件

**关键模块**：
- `mapper.ts` - 核心映射逻辑
- `packager.ts` - ADS打包和压缩
- `types/intermediate.ts` - 中间模型类型
- `types/ads.ts` - ADS包类型

**依赖**：
- `pako` - Gzip压缩
- `uuid` - 生成唯一标识符
- `zod` - 运行时类型验证

### 3. Web前端 (`apps/web/`)；Chrome 扩展 (`apps/extension/`，见 architecture-extension.md)

**职责**：
- 提供文件上传界面
- 显示转换进度
- 展示转换结果统计
- 下载.ads文件

**技术栈**：
- Vite - 构建工具
- TypeScript - 类型安全
- Axios - HTTP客户端
- 原生CSS - 样式

## 中间模型设计

中间模型是供应商中立的JSON表示，解耦EPLAN和ADS的特定格式：

```typescript
interface IntermediatePackage {
  metadata: {
    source_format: "eplan-edz";
    source_file: string;
    extracted_at: string;
    diagnostics: Diagnostic[];
  };
  brands: Brand[];
  categories: Category[];
  parts: Part[];
  assets: Asset[];
}
```

**优势**：
1. **解耦** - EPLAN提取和ADS映射独立演化
2. **可测试** - 可以独立测试每一层
3. **可扩展** - 未来支持AutoCAD Electrical、E3.series等
4. **诊断** - 每层都可以添加诊断信息

## 数据流

```
EDZ文件 (二进制)
    ↓ Rust提取
中间模型JSON
    ↓ TypeScript映射
ADS包对象
    ↓ 序列化+压缩
.ads文件 (gzip JSON)
```

## 安全和资源限制

在`ResourceLimits`中配置：

```rust
max_compressed_size: 500 MB    // 最大压缩文件
max_expanded_size: 2 GB        // 最大解压大小
max_file_count: 10,000         // 最大文件数
execution_timeout: 5分钟       // 执行超时
max_memory: 2 GB              // 内存限制
```

**防护措施**：
- 压缩炸弹检测（压缩比>100:1拒绝）
- 路径遍历防护
- 恶意XML拒绝
- 超时保护

## RefKey生成规则

ADS包内所有实体通过`refKey`互相引用，不使用数据库ID：

### 品牌
```
brand::{brandName}
例: brand::Siemens
```

### 系列
```
series::brand::{brandName}::{seriesName}
例: series::brand::Siemens::3RT
```

### 材料
```
mat::{partNumber}::{uuid8}
例: mat::3RT2015-1AP01::a3b4c5d6
```

### 符号/主图/布局
```
sym::{folderPath...}::{name}::{id}
例: sym::电气::开关::主图A::123
```

### 宏
```
macro::{folderPath...}::{name}::{id}
例: macro::电气::宏::宏B::456
```

## Stage 1 实现范围

✅ **已实现**：
- 项目结构搭建
- Rust EDZ Worker（模拟数据）
- 中间模型定义
- TypeScript ADS映射器
- ADS打包器
- Web前端界面

⏳ **待完成**：
- 集成真实openecraft-edz
- 完整的属性映射
- 图片资源处理
- 功能模板映射
- 端到端测试
- 生产部署配置

## 下一步：Stage 2

Stage 2将添加2D图形支持：
- EPLAN宏解析
- 符号几何转换
- 连接点映射
- 变体处理

## 技术选型说明

### 为什么选Rust做解析？
1. 内存安全 - 处理不可信的二进制文件
2. 性能 - 7-Zip解压和XML解析
3. openecraft-edz兼容性
4. 资源控制 - 防止恶意文件攻击

### 为什么选TypeScript做映射？
1. 现有平台集成
2. 快速开发ADS业务逻辑
3. 丰富的JSON处理生态
4. 团队熟悉度

### 为什么需要中间模型？
1. 分离关注点 - 解析vs业务逻辑
2. 可测试性 - 独立验证每层
3. 未来扩展 - 支持其他源格式
4. 诊断追踪 - 每层添加诊断信息

## 性能指标（目标）

- 典型EDZ包(<500部件): <2分钟
- 文件上传: <10秒
- EDZ提取: <1分钟
- ADS映射: <30秒
- 压缩打包: <10秒

## 监控和日志

- Rust层：tracing日志框架
- TypeScript层：console + 诊断收集
- 前端：用户友好的进度显示
- 诊断信息：每层收集warning/error
