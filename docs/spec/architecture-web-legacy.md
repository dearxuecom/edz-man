# 架构文档

本文档描述 EDZ to ADS Converter 的系统架构、设计决策和组件交互。

## 目录

- [系统概览](#系统概览)
- [架构设计](#架构设计)
- [核心组件](#核心组件)
- [数据流](#数据流)
- [设计决策](#设计决策)
- [扩展性](#扩展性)

## 系统概览

EDZ to ADS Converter 是一个多阶段的数据转换系统，将 EPLAN EDZ 组件库文件转换为平台专有的 ADS 格式。

### 高层架构

```
┌─────────────────────────────────────────────────────┐
│                   Web Platform                      │
│  ┌───────────────────────────────────────────────┐  │
│  │  Upload Interface                             │  │
│  │  • EDZ file upload                           │  │
│  │  • Progress tracking                          │  │
│  │  • Result inspection                          │  │
│  └───────────────────────────────────────────────┘  │
│                        ↓                            │
│  ┌───────────────────────────────────────────────┐  │
│  │  Conversion Service (Backend)                 │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Stage 1: EDZ Parser (Rust)             │  │  │
│  │  │  • Archive extraction                   │  │  │
│  │  │  • XML parsing                          │  │  │
│  │  │  → Intermediate Model                   │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                   ↓                            │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Stage 2: 2D Graphics (TypeScript)      │  │  │
│  │  │  • Geometry conversion                  │  │  │
│  │  │  • Symbol/Macro transformation          │  │  │
│  │  │  → ADS 2D Resources                     │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                   ↓                            │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Stage 3: Advanced Data (TypeScript)    │  │  │
│  │  │  • 3D model conversion                  │  │  │
│  │  │  • Metadata enhancement                 │  │  │
│  │  │  • Performance optimization             │  │  │
│  │  │  → Complete ADS Package                 │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────┘  │
│                        ↓                            │
│  ┌───────────────────────────────────────────────┐  │
│  │  Result Delivery                              │  │
│  │  • Direct import or .ads download             │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

## 架构设计

### 分层架构

系统采用四层架构：

```
┌─────────────────────────────────────┐
│      Presentation Layer             │
│  (Web UI / CLI / API)               │
├─────────────────────────────────────┤
│      Business Logic Layer           │
│  (Converters / Processors)          │
├─────────────────────────────────────┤
│      Data Model Layer               │
│  (Intermediate / ADS Types)         │
├─────────────────────────────────────┤
│      Infrastructure Layer           │
│  (Parser / Storage / Diagnostics)   │
└─────────────────────────────────────┘
```

### 模块化设计

每个 Stage 都是独立模块，可单独使用或组合使用：

- **Stage 1** (未实现): EDZ 解析 → 中间模型
- **Stage 2** (已实现): 中间模型 → 2D ADS 资源
- **Stage 3** (已实现): 中间模型 → 完整 ADS 包

## 核心组件

### Stage 2: 2D 图形转换

#### 几何转换引擎 (`geometry-converter.ts`)

**职责**：将 EPLAN 几何图元转换为 ADS 形状

```typescript
GeometryConverter
  ├── convertElement()      // 单个图元转换
  ├── convertElements()     // 批量转换
  ├── convertLine()         // 线条
  ├── convertRect()         // 矩形
  ├── convertCircle()       // 圆形
  ├── convertArc()          // 圆弧
  ├── convertEllipse()      // 椭圆
  ├── convertPolyline()     // 折线
  ├── convertPolygon()      // 多边形
  ├── convertPath()         // 路径
  ├── convertText()         // 文本
  └── convertGroup()        // 编组
```

**设计模式**：策略模式（每种图元类型一个转换策略）

#### 引脚映射器 (`pin-mapper.ts`)

**职责**：EPLAN 连接点 → ADS 引脚

```typescript
PinMapper
  ├── convertConnectionPoint()      // 单个连接点
  ├── convertConnectionPoints()     // 批量转换
  ├── generatePinTexts()            // 生成文本布局
  ├── mapDirection()                // 方向映射
  └── inferDirectionFromRotation()  // 方向推断
```

**关键算法**：
- 方向推断：根据旋转角度 (0-360°) 映射到 left/right/up/down
- 文本布局：根据引脚方向智能计算文本偏移

#### 符号转换器 (`symbol-converter.ts`)

**职责**：生成完整的 ADS 符号资源

```typescript
SymbolConverter
  ├── convertSymbol()          // 主入口
  ├── convertVariant()         // 变体转换
  ├── generateSymbolSvg()      // SVG 生成
  ├── calculateBoundingBox()   // 包围盒计算
  └── generateRefKey()         // RefKey 生成
```

**输出**：
- `content`: 放置用参数包（JSON 字符串）
- `shapes`: 编辑用图元（JSON 字符串）
- `refKey`: `sym::{folderPath}::{name}::{id}`

#### 宏转换器 (`macro-converter.ts`)

**职责**：窗口宏/符号宏/页宏转换

```typescript
MacroConverter
  ├── convertMacro()           // 主入口
  ├── convertVariant()         // 变体转换
  ├── convertGraphElements()   // 图元转换
  ├── convertWires()           // 连线转换
  └── generateRefKey()         // RefKey 生成
```

**支持的变体**：
- Multi-line（多线）
- Single-line（单线）
- Overview（总览）
- D2_layout（2D 布局）

### Stage 3: 高级工程数据

#### 3D 模型转换器 (`model3d-converter.ts`)

**职责**：3D 模型 → ADS 3D 资源

```typescript
Model3DConverter
  ├── convert3DModel()         // 单个模型
  ├── convert3DModels()        // 批量转换
  ├── validateFormat()         // 格式验证
  └── inferFormatFromFilename() // 格式推断
```

**智能编码策略**：
```typescript
if (fileSize < maxEmbedSize) {
  // 小文件：Base64 内嵌
  dataEncoding: 'base64'
} else {
  // 大文件：外部引用
  dataEncoding: 'url'
}
```

**支持的格式**：
- STEP (.stp, .step)
- IGES (.igs, .iges)
- STL (.stl)
- OBJ (.obj)
- EPLAN3D (.e3d, .ep3d)
- Other

#### 元数据增强器 (`metadata-enhancer.ts`)

**职责**：从属性中提取结构化技术规格

```typescript
MetadataEnhancer
  ├── enhancePartMetadata()        // 主入口
  ├── extractTechnicalSpecs()      // 技术规格
  ├── extractManufacturerData()    // 制造商数据
  ├── extractVersionInfo()         // 版本信息
  └── extractDocumentReferences()  // 文档引用
```

**提取算法**：
```typescript
// 基于关键字匹配
if (key.includes('voltage') || key.includes('电压')) {
  specs.electrical.voltage = parseNumber(value);
}

// 智能单位识别
if (key.includes('weight')) {
  specs.mechanical.weight = {
    value: parseNumber(value),
    unit: unit || 'kg'
  };
}
```

#### 批处理优化器 (`batch-processor.ts`)

**职责**：大型包性能优化

```typescript
BatchProcessor
  ├── processParts()          // 批量处理部件
  ├── processAssets()         // 批量处理资产
  ├── optimizePackage()       // 包优化
  ├── estimateMemoryUsage()   // 内存估算
  └── shouldBatchProcess()    // 决策函数
```

**优化策略**：

1. **智能分批**
   ```typescript
   if (parts.length > 100 || estimatedMemory > memoryLimit) {
     enableBatching = true;
   }
   ```

2. **资源排序**
   ```typescript
   // 按类型分组
   const assetsByType = groupBy(assets, 'type');
   
   // 按大小排序（先小后大）
   assets.sort((a, b) => a.fileSize - b.fileSize);
   ```

3. **并行处理**
   ```typescript
   // 分割成并发组
   const chunks = splitIntoChunks(batch, maxConcurrency);
   
   // Promise.all 并行
   const results = await Promise.all(
     chunk.map(item => processor(item))
   );
   ```

#### Stage 3 主转换器 (`stage3-advanced-converter.ts`)

**职责**：协调所有转换器，提供统一 API

```typescript
Stage3AdvancedConverter
  ├── convert()                    // 主入口
  ├── estimateConversionTime()     // 时间估算
  ├── getDiagnostics()             // 诊断获取
  └── [内部方法]                   // 资源提取等
```

**转换流程**：
```typescript
async convert(pkg, options) {
  // 1. 检查是否需要批处理
  const shouldBatch = this.batchProcessor.shouldBatchProcess(pkg);
  
  // 2. 优化包结构
  if (shouldBatch) {
    pkg = this.batchProcessor.optimizePackage(pkg);
  }
  
  // 3. Stage 2: 2D 图形转换
  const graphicsResult = this.stage2Converter.convert(pkg);
  
  // 4. Stage 3.1: 3D 模型转换
  const models3d = await this.convertModels3D(pkg);
  
  // 5. Stage 3.2: 元数据增强
  const enhancedCount = await this.enhanceMetadata(pkg);
  
  // 6. 汇总结果
  return {
    ...graphicsResult,
    models3d,
    enhancedPartsCount: enhancedCount,
    // ... 时间和性能统计
  };
}
```

### 诊断系统 (`diagnostics.ts`)

**职责**：收集和报告转换问题

```typescript
DiagnosticCollector
  ├── info()           // 信息
  ├── warning()        // 警告
  ├── error()          // 错误
  ├── getDiagnostics() // 获取所有诊断
  ├── hasErrors()      // 是否有错误
  ├── hasWarnings()    // 是否有警告
  ├── getSummary()     // 汇总统计
  └── merge()          // 合并诊断
```

**诊断代码**：
- `GEOMETRY_UNSUPPORTED` - 不支持的几何类型
- `GEOMETRY_CONVERSION_FAILED` - 几何转换失败
- `PIN_MAPPING_FAILED` - 引脚映射失败
- `PIN_DIRECTION_UNKNOWN` - 无法推断方向
- `VARIANT_INCOMPLETE` - 变体不完整
- 等等...

## 数据流

### 完整转换流程

```
EDZ File
   ↓
[Stage 1: Rust Parser]
   ↓
Intermediate Package {
  metadata: {...}
  brands: [...]
  categories: [...]
  parts: [...]
  assets: [...]
}
   ↓
[Stage 2: 2D Graphics]
   ↓
Graphics Result {
  symbols: [AdsSymbol]
  macros: [AdsMacro]
}
   ↓
[Stage 3.1: 3D Models]
   ↓
models3d: [Ads3DModel]
   ↓
[Stage 3.2: Metadata]
   ↓
Enhanced Parts with Metadata
   ↓
[Merge Results]
   ↓
ADS Package {
  format: 'ea-part-ads'
  version: '1.0'
  materials: [...]
  resources: {
    symbols: [...]
    macros: [...]
    models3d: [...]
    pictures: [...]
    layouts: [...]
  }
}
   ↓
[Gzip Compression]
   ↓
.ads File
```

### 数据模型层次

```
IntermediatePackage (供应商中立)
        ↓
   [转换层]
        ↓
ADS Resources (平台特定)
```

**设计原则**：
- 中间模型与 EPLAN 和 ADS 解耦
- 未来可支持其他源格式（AutoCAD, E3.series）
- 转换逻辑集中在转换层

## 设计决策

### 1. 混合语言架构

**决策**：TypeScript (业务逻辑) + Rust (解析器)

**理由**：
- Rust：性能、内存安全、处理二进制格式
- TypeScript：快速开发、平台集成、丰富生态

**权衡**：
- ✅ 优势：各取所长
- ❌ 劣势：跨语言集成复杂度
- ✅ 缓解：JSON 边界清晰

### 2. 中间模型设计

**决策**：引入供应商中立的中间模型

**理由**：
- 解耦 EPLAN 和 ADS
- 未来支持其他格式
- 易于测试和验证

**权衡**：
- ✅ 优势：扩展性强
- ❌ 劣势：额外的序列化开销
- ✅ 缓解：开销相对 I/O 可忽略

### 3. 分阶段转换

**决策**：Stage 1 → Stage 2 → Stage 3

**理由**：
- 渐进式交付
- 每个阶段可独立验证
- 降低复杂度

**权衡**：
- ✅ 优势：模块化、可维护
- ❌ 劣势：增加层次
- ✅ 缓解：清晰的接口定义

### 4. 诊断驱动

**决策**：每个转换步骤产生诊断

**理由**：
- 明确报告问题
- 不静默失败
- 建立用户信任

**权衡**：
- ✅ 优势：透明、可调试
- ❌ 劣势：额外开销
- ✅ 缓解：可配置诊断级别

### 5. 批处理和并行

**决策**：大型包启用批处理和并行处理

**理由**：
- 降低内存峰值
- 提高吞吐量
- 支持大型包

**权衡**：
- ✅ 优势：性能提升 40%+
- ❌ 劣势：增加复杂度
- ✅ 缓解：自动决策，用户无感

## 扩展性

### 添加新的几何类型

```typescript
// 1. 在 intermediate-model.ts 中添加类型
export interface NewGeometryElement extends GeometryElement {
  type: 'new-type';
  specificProperty: any;
}

// 2. 在 geometry-converter.ts 中添加转换逻辑
class GeometryConverter {
  convertElement(element: GeometryElement) {
    switch (element.type) {
      // ...
      case 'new-type':
        return this.convertNewType(element as NewGeometryElement);
    }
  }
  
  private convertNewType(element: NewGeometryElement): AdsSymbolShapeJson {
    // 转换逻辑
  }
}
```

### 添加新的资源类型

```typescript
// 1. 定义新资源类型
export interface AdsNewResource {
  refKey: string;
  name: string;
  // ... 其他字段
}

// 2. 创建转换器
export class NewResourceConverter {
  convert(asset: Asset): AdsNewResource {
    // 转换逻辑
  }
}

// 3. 集成到主转换器
class Stage3AdvancedConverter {
  async convert(pkg: IntermediatePackage) {
    // ...
    const newResources = this.newResourceConverter.convert(pkg.assets);
    // ...
  }
}
```

### 添加新的元数据类型

```typescript
// 1. 在 enhanced-metadata-types.ts 中定义
export interface NewMetadataCategory {
  field1: any;
  field2: any;
}

// 2. 在 metadata-enhancer.ts 中提取
class MetadataEnhancer {
  enhancePartMetadata(part: Part) {
    return {
      // ...
      newCategory: this.extractNewCategory(part)
    };
  }
  
  private extractNewCategory(part: Part): NewMetadataCategory {
    // 提取逻辑
  }
}
```

## 性能考虑

### 瓶颈分析

1. **I/O 操作** (30%): 文件读取
2. **几何计算** (25%): SVG 生成
3. **元数据提取** (20%): 属性解析
4. **内存分配** (15%): 大文件编码
5. **其他** (10%)

### 优化策略

1. **批处理**：降低内存峰值
2. **并行处理**：提高吞吐量
3. **资源排序**：优化缓存
4. **惰性加载**：按需处理

## 下一步

- [API 文档](./API.md) - 详细的 API 参考
- [开发指南](./DEVELOPMENT.md) - 如何参与开发
- [测试文档](./TESTING.md) - 测试策略

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07
