# 使用指南

本文档介绍如何使用 EDZ to ADS Converter 进行文件转换。

## 目录

- [快速开始](#快速开始)
- [API 使用](#api-使用)
- [命令行工具](#命令行工具)
- [配置选项](#配置选项)
- [常见用例](#常见用例)
- [故障排除](#故障排除)

## 快速开始

### 基本转换

```typescript
import { createStage3AdvancedConverter } from 'edz-to-ads-converter';

// 创建转换器
const converter = createStage3AdvancedConverter();

// 准备中间包（通常来自 EDZ 解析器）
const intermediatePackage = {
  // ... 从 EDZ 文件解析的数据
};

// 执行转换
const result = await converter.convert(intermediatePackage);

console.log(`转换完成！`);
console.log(`- 2D 符号: ${result.symbols.length}`);
console.log(`- 2D 宏: ${result.macros.length}`);
console.log(`- 3D 模型: ${result.models3d.length}`);
```

## API 使用

### Stage 3 转换器（推荐）

Stage 3 转换器包含所有功能：2D 图形 + 3D 模型 + 元数据增强 + 性能优化。

#### 完整选项

```typescript
import {
  createStage3AdvancedConverter,
  type AdvancedConversionOptions
} from 'edz-to-ads-converter';

const converter = createStage3AdvancedConverter();

const options: AdvancedConversionOptions = {
  // 是否转换 3D 模型
  convert3DModels: true,
  
  // 是否增强元数据
  enhanceMetadata: true,
  
  // 是否启用批处理（大型包自动启用）
  enableBatching: true,
  
  // 批处理选项
  batchOptions: {
    batchSize: 50,              // 每批处理数量
    parallel: true,              // 启用并行处理
    maxConcurrency: 4,          // 最大并发数
    memoryLimit: 512 * 1024 * 1024,  // 512MB
    onProgress: (processed, total) => {
      console.log(`进度: ${(processed/total*100).toFixed(1)}%`);
    }
  },
  
  // 3D 模型选项
  model3dOptions: {
    embedData: true,            // 内嵌小文件
    maxEmbedSize: 10 * 1024 * 1024,  // 10MB 以下内嵌
    generateThumbnail: false    // 是否生成缩略图
  }
};

const result = await converter.convert(intermediatePackage, options);
```

#### 结果结构

```typescript
interface AdvancedConversionResult {
  // 2D 资源
  symbols: AdsSymbol[];         // 功能符号
  macros: AdsMacro[];          // 窗口宏/符号宏/页宏
  
  // 3D 资源
  models3d: Ads3DModel[];      // 3D 模型
  
  // 元数据
  enhancedPartsCount: number;  // 增强元数据的部件数
  
  // 时间统计
  processingTime: {
    total: number;             // 总时间（ms）
    graphics: number;          // 2D 图形时间
    models3d: number;          // 3D 模型时间
    metadata: number;          // 元数据时间
  };
  
  // 性能指标
  performance: {
    partsPerSecond: number;    // 处理速度
    assetsPerSecond: number;   // 资产处理速度
    batchingEnabled: boolean;  // 是否启用批处理
    parallelProcessing: boolean;  // 是否并行处理
  };
  
  // 诊断
  diagnostics: DiagnosticCollector;
  summary: {
    totalAssets: number;
    convertedSymbols: number;
    convertedMacros: number;
    skippedAssets: number;
    errors: number;
    warnings: number;
  };
}
```

### Stage 2 转换器（仅 2D）

如果只需要 2D 图形转换：

```typescript
import { createStage2GraphicsConverter } from 'edz-to-ads-converter';

const converter = createStage2GraphicsConverter();
const result = converter.convert(intermediatePackage);
```

### 单独使用子模块

#### 几何转换

```typescript
import {
  createGeometryConverter,
  createDiagnosticCollector
} from 'edz-to-ads-converter';

const diagnostics = createDiagnosticCollector();
const geometryConverter = createGeometryConverter(diagnostics);

const shapes = geometryConverter.convertElements([
  {
    id: 'rect-1',
    type: 'rect',
    position: [0, 0],
    size: [100, 50],
    strokeColor: '#000000',
    fillColor: '#FFFFFF'
  }
]);
```

#### 引脚映射

```typescript
import { createPinMapper } from 'edz-to-ads-converter';

const pinMapper = createPinMapper(diagnostics);

const pins = pinMapper.convertConnectionPoints([
  {
    id: 1,
    position: [0, 0],
    direction: 'left',
    rotation: 180,
    type: 'source',
    index: '1',
    description: 'Input'
  }
]);

const pinTexts = pinMapper.generatePinTexts(connectionPoints);
```

#### 3D 模型转换

```typescript
import { createModel3DConverter } from 'edz-to-ads-converter';

const model3dConverter = createModel3DConverter(diagnostics);

const result = model3dConverter.convert3DModel(
  asset,
  ['机械', '外壳'],
  'housing',
  12345,
  {
    embedData: true,
    maxEmbedSize: 10 * 1024 * 1024,
    generateThumbnail: false
  }
);
```

## 命令行工具

### 基本命令

```bash
# 转换单个 EDZ 文件
npm run convert -- input.edz output.ads

# 批量转换
npm run convert-batch -- input-dir/ output-dir/

# 显示帮助
npm run convert -- --help
```

### 命令选项

```bash
# 启用 3D 模型转换
npm run convert -- input.edz output.ads --3d

# 启用元数据增强
npm run convert -- input.edz output.ads --metadata

# 启用详细输出
npm run convert -- input.edz output.ads --verbose

# 启用进度显示
npm run convert -- input.edz output.ads --progress

# 设置批处理大小
npm run convert -- input.edz output.ads --batch-size 50

# 设置并发数
npm run convert -- input.edz output.ads --concurrency 4
```

## 配置选项

### 性能配置

#### 小型包（< 100 部件）

```typescript
const options = {
  enableBatching: false,  // 不需要批处理
  enhanceMetadata: true,
  convert3DModels: true
};
```

#### 中型包（100-500 部件）

```typescript
const options = {
  enableBatching: true,
  batchOptions: {
    batchSize: 50,
    parallel: true,
    maxConcurrency: 4
  }
};
```

#### 大型包（500+ 部件）

```typescript
const options = {
  enableBatching: true,
  batchOptions: {
    batchSize: 50,
    parallel: true,
    maxConcurrency: 8,  // 更多并发
    memoryLimit: 1024 * 1024 * 1024,  // 1GB
    onProgress: (processed, total) => {
      console.log(`处理进度: ${processed}/${total}`);
    }
  }
};
```

### 3D 模型配置

#### 内嵌小文件

```typescript
const options = {
  model3dOptions: {
    embedData: true,
    maxEmbedSize: 10 * 1024 * 1024  // 10MB 以下内嵌
  }
};
```

#### 全部使用外部引用

```typescript
const options = {
  model3dOptions: {
    embedData: false  // 所有模型都使用外部引用
  }
};
```

## 常见用例

### 用例 1：快速转换小型包

```typescript
const converter = createStage3AdvancedConverter();

const result = await converter.convert(pkg, {
  enableBatching: false
});

console.log(`完成！用时 ${result.processingTime.total}ms`);
```

### 用例 2：批量处理大型目录

```typescript
import fs from 'fs/promises';
import path from 'path';

async function convertDirectory(inputDir: string, outputDir: string) {
  const files = await fs.readdir(inputDir);
  const edzFiles = files.filter(f => f.endsWith('.edz'));
  
  const converter = createStage3AdvancedConverter();
  
  for (const file of edzFiles) {
    console.log(`处理: ${file}`);
    
    // 1. 解析 EDZ（需要 Stage 1 解析器）
    const pkg = await parseEDZ(path.join(inputDir, file));
    
    // 2. 转换
    const result = await converter.convert(pkg, {
      enableBatching: true
    });
    
    // 3. 保存 ADS
    const outputFile = file.replace('.edz', '.ads');
    await saveADS(result, path.join(outputDir, outputFile));
    
    console.log(`完成: ${outputFile}`);
  }
}
```

### 用例 3：只转换 3D 模型

```typescript
const result = await converter.convert(pkg, {
  convert3DModels: true,
  enhanceMetadata: false,  // 跳过元数据
  batchOptions: {
    // 只处理 3D 资产
  }
});

console.log(`转换了 ${result.models3d.length} 个 3D 模型`);
```

### 用例 4：监控转换进度

```typescript
let lastProgress = 0;

const result = await converter.convert(pkg, {
  enableBatching: true,
  batchOptions: {
    onProgress: (processed, total) => {
      const progress = (processed / total * 100).toFixed(1);
      if (parseFloat(progress) - lastProgress >= 10) {
        console.log(`进度: ${progress}% (${processed}/${total})`);
        lastProgress = parseFloat(progress);
      }
    }
  }
});
```

### 用例 5：错误处理和重试

```typescript
async function convertWithRetry(pkg: IntermediatePackage, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await converter.convert(pkg);
      
      if (result.summary.errors > 0) {
        console.warn(`转换完成但有 ${result.summary.errors} 个错误`);
        
        // 检查诊断
        const diagnostics = result.diagnostics.getDiagnostics();
        for (const diag of diagnostics.filter(d => d.severity === 'error')) {
          console.error(`错误: ${diag.message}`);
        }
      }
      
      return result;
    } catch (error) {
      console.error(`尝试 ${attempt} 失败:`, error);
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      // 等待后重试
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
}
```

## 故障排除

### 问题：内存不足

**症状**：`JavaScript heap out of memory`

**解决方案**：

1. 启用批处理：
   ```typescript
   enableBatching: true,
   batchOptions: {
     batchSize: 25,  // 减小批次
     memoryLimit: 512 * 1024 * 1024
   }
   ```

2. 增加 Node.js 内存限制：
   ```bash
   NODE_OPTIONS="--max-old-space-size=4096" npm run convert
   ```

### 问题：转换很慢

**症状**：大型包转换时间过长

**解决方案**：

1. 启用并行处理：
   ```typescript
   batchOptions: {
     parallel: true,
     maxConcurrency: 8  // 根据 CPU 核心数调整
   }
   ```

2. 只转换需要的内容：
   ```typescript
   convert3DModels: false,  // 跳过 3D
   enhanceMetadata: false   // 跳过元数据
   ```

### 问题：3D 模型丢失

**症状**：`result.models3d` 为空

**解决方案**：

1. 确保启用 3D 转换：
   ```typescript
   convert3DModels: true
   ```

2. 检查资产类型：
   ```typescript
   const model3dAssets = pkg.assets.filter(a => a.type === 'model-3d');
   console.log(`找到 ${model3dAssets.length} 个 3D 模型`);
   ```

### 问题：诊断报错

**症状**：转换完成但有警告/错误

**解决方案**：

```typescript
const result = await converter.convert(pkg);

// 检查诊断
const diagnostics = result.diagnostics.getDiagnostics();

// 按严重性分组
const errors = diagnostics.filter(d => d.severity === 'error');
const warnings = diagnostics.filter(d => d.severity === 'warning');

console.log(`错误 (${errors.length}):`);
errors.forEach(e => console.error(`  - ${e.message}`));

console.log(`警告 (${warnings.length}):`);
warnings.forEach(w => console.warn(`  - ${w.message}`));
```

## 下一步

- [API 文档](./API.md) - 详细的 API 参考
- [架构文档](./ARCHITECTURE.md) - 了解系统设计
- [开发指南](./DEVELOPMENT.md) - 参与开发

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07
