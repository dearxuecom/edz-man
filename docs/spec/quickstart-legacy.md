# ⚡ 快速开始指南

5 分钟从零到运行第一个 EDZ → ADS 转换

---

## 🎯 目标

在 5 分钟内：
1. ✅ 安装所有依赖
2. ✅ 构建项目
3. ✅ 运行第一个转换示例
4. ✅ 查看转换结果

---

## 📦 一键安装（Windows）

### 步骤 1: 打开命令提示符

按 `Win + R`，输入 `cmd`，回车

### 步骤 2: 进入项目目录

```batch
cd D:\Aaron\workspace\projects\2026\opc\edz-man\cursor-ws
```

### 步骤 3: 运行自动安装

```batch
install-deps.bat
```

**这将自动**:
- ✅ 检查 Node.js 是否安装
- ✅ 安装所有 npm 依赖
- ✅ 构建 TypeScript 项目
- ✅ 运行测试验证

**预期时间**: 2-3 分钟

---

## 🚀 运行第一个转换

### 方法 A: 使用测试示例（推荐）

```batch
npm test -- src/tests/e2e/full-pipeline.test.ts
```

**这将**:
- 运行完整的转换流程测试
- 显示小型、中型、大型包的转换结果
- 验证 3D 模型和元数据增强
- 展示性能指标

**输出示例**:
```
✓ 应该成功转换包含基本部件的小型包 (1234 ms)
  ✓ 符号数量: 5
  ✓ 宏数量: 3
  ✓ 处理时间: 1.2s
  
✓ 应该成功转换包含 50 个部件的中型包 (8765 ms)
  ✓ 部件数量: 50
  ✓ 批处理启用: 是
  ✓ 处理时间: 8.7s
```

### 方法 B: 使用代码示例

创建测试文件 `quick-test.ts`:

```typescript
// quick-test.ts
import { createStage3AdvancedConverter } from './src/converters/stage3-advanced-converter.js';
import type { IntermediatePackage } from './src/types/intermediate-model.js';

// 创建简单的测试包
const testPackage: IntermediatePackage = {
  metadata: {
    sourceFormat: 'eplan-edz',
    sourceFile: 'test.edz',
    sourceVersion: '1.0',
    extractedAt: new Date().toISOString(),
    extractorVersion: '0.3.0',
    totalParts: 1,
    totalAssets: 0
  },
  brands: [{
    id: 'brand-1',
    name: '测试制造商',
    description: '这是一个测试制造商'
  }],
  categories: [{
    id: 'cat-1',
    name: '测试分类',
    path: ['电气', '终端块']
  }],
  parts: [{
    id: 'part-1',
    partNumber: 'TEST-001',
    orderNumber: 'ORDER-001',
    name: '测试部件',
    description: '这是一个测试部件',
    brandId: 'brand-1',
    categoryId: 'cat-1',
    attributes: [
      { key: '额定电压', value: '230', unit: 'V' },
      { key: '额定电流', value: '10', unit: 'A' }
    ],
    specifications: {
      electrical: {
        voltage: { nominal: 230, unit: 'V' },
        current: { nominal: 10, unit: 'A' }
      }
    },
    imageAssetIds: [],
    symbolAssetIds: [],
    macroAssetIds: [],
    model3dAssetIds: []
  }],
  assets: {
    images: [],
    symbols: [],
    macros: [],
    models3d: [],
    documents: []
  },
  diagnostics: []
};

// 创建转换器
const converter = createStage3AdvancedConverter({
  enableBatchProcessing: true,
  batchSize: 10,
  concurrency: 4
});

// 执行转换
console.log('🚀 开始转换...\n');
const result = await converter.convert(testPackage);

// 显示结果
console.log('✅ 转换完成！\n');
console.log('📊 转换结果:');
console.log(`   符号数量: ${result.resources.symbols.length}`);
console.log(`   宏数量: ${result.resources.macros.length}`);
console.log(`   3D 模型: ${result.resources.models3d?.length || 0}`);
console.log(`   部件数量: ${result.symbols.length}`);
console.log(`\n⏱️  性能指标:`);
console.log(`   总时间: ${result.processingTime.total}ms`);
console.log(`   Stage 2: ${result.processingTime.stage2}ms`);
console.log(`   Stage 3: ${result.processingTime.stage3}ms`);
console.log(`\n📋 诊断信息:`);
console.log(`   错误: ${result.summary.errors}`);
console.log(`   警告: ${result.summary.warnings}`);
console.log(`   信息: ${result.summary.info}`);
```

运行:

```batch
npm run build
node dist/quick-test.js
```

---

## 📂 查看转换结果

### 测试输出位置

转换结果可以在以下位置找到:

```
cursor-ws/
├── coverage/              # 测试覆盖率报告
│   └── index.html        # 打开查看详细覆盖率
├── dist/                 # 构建输出
│   └── *.js             # 编译后的 JavaScript 文件
└── test-results/         # 测试结果（如果配置）
```

### 查看覆盖率报告

```batch
npm run test:coverage
start coverage\index.html
```

这将：
- 生成详细的测试覆盖率报告
- 自动在浏览器中打开
- 显示每个文件的覆盖率百分比

---

## 🎨 Web UI 预览（即将推出）

### 当前状态

✅ **已完成**:
- 转换器核心逻辑
- 2D 图形转换
- 3D 模型支持
- 元数据增强
- 批处理和性能优化

⏳ **开发中**:
- Web UI 界面
- 文件上传功能
- 实时进度显示
- 结果预览

### 预览 Web UI 设计

未来的 Web UI 将提供:

1. **上传页面**:
   - 拖放上传 EDZ 文件
   - 进度条显示
   - 文件大小和类型验证

2. **转换页面**:
   - 实时转换进度
   - 当前操作显示
   - 预估剩余时间

3. **结果页面**:
   - 转换统计信息
   - 部件列表预览
   - 诊断日志查看
   - 下载 ADS 文件按钮

4. **API 端点**:
   - `POST /api/convert` - 上传并转换 EDZ
   - `GET /api/status/:id` - 查询转换状态
   - `GET /api/download/:id` - 下载 ADS 文件

---

## 🔍 验证安装

### 快速健康检查

运行以下命令验证一切正常:

```batch
# 1. 检查 Node.js
node --version
# 预期: v20.10.0 或更高

# 2. 检查 npm
npm --version
# 预期: 10.0.0 或更高

# 3. 检查构建
npm run build
# 预期: Build completed successfully!

# 4. 运行测试
npm test
# 预期: All tests passed!
```

### 完整健康检查

```batch
# 运行完整的测试套件（包括性能测试）
npm test -- --run

# 检查代码质量
npm run lint

# 检查代码格式
npm run format:check
```

---

## 📚 下一步学习

### 1. 了解项目架构 (5 分钟)

```batch
start docs\ARCHITECTURE.md
```

**关键概念**:
- 分层架构
- 中间模型设计
- Stage 2 vs Stage 3 转换器
- 批处理和并行优化

### 2. 学习 API 使用 (10 分钟)

```batch
start docs\USAGE.md
```

**学习内容**:
- 基本 API 调用
- 配置选项
- 常见用例
- 错误处理

### 3. 编写你的第一个转换脚本 (15 分钟)

创建 `my-first-converter.ts`:

```typescript
import { createStage3AdvancedConverter } from './src/converters/stage3-advanced-converter.js';

// 1. 创建转换器
const converter = createStage3AdvancedConverter({
  enableBatchProcessing: true,
  batchSize: 50,
  concurrency: 4
});

// 2. 准备输入数据
// （从 EDZ 解析器获取，或使用测试数据）
const intermediatePackage = { /* ... */ };

// 3. 执行转换
const result = await converter.convert(intermediatePackage);

// 4. 处理结果
console.log(`转换完成! 生成了 ${result.symbols.length} 个部件`);
if (result.summary.errors > 0) {
  console.error(`发现 ${result.summary.errors} 个错误`);
  result.diagnostics
    .filter(d => d.severity === 'error')
    .forEach(d => console.error(`  - ${d.message}`));
}
```

### 4. 运行端到端测试 (5 分钟)

```batch
npm run test:e2e
```

**这将测试**:
- 小型包转换（<10 部件）
- 中型包转换（10-100 部件）
- 大型包转换（100+ 部件）
- 3D 模型处理
- 性能基准

---

## 🛠️ 常见任务

### 添加新的测试用例

```typescript
// src/tests/my-test.test.ts
import { describe, it, expect } from 'vitest';
import { createStage3AdvancedConverter } from '../converters/stage3-advanced-converter.js';

describe('我的测试', () => {
  it('应该成功转换', async () => {
    const converter = createStage3AdvancedConverter();
    const result = await converter.convert(testData);
    
    expect(result.symbols.length).toBeGreaterThan(0);
    expect(result.summary.errors).toBe(0);
  });
});
```

### 调试转换问题

```typescript
// 启用详细日志
const converter = createStage3AdvancedConverter({
  diagnostics: {
    verbose: true,
    captureWarnings: true,
    captureInfo: true
  }
});

const result = await converter.convert(packageData);

// 查看所有诊断信息
result.diagnostics.forEach(d => {
  console.log(`[${d.severity}] ${d.message}`);
  if (d.details) {
    console.log(`  详情: ${JSON.stringify(d.details, null, 2)}`);
  }
});
```

### 性能分析

```typescript
const result = await converter.convert(packageData);

console.log('性能分析:');
console.log(`  总时间: ${result.processingTime.total}ms`);
console.log(`  Stage 2 (2D 图形): ${result.processingTime.stage2}ms`);
console.log(`  Stage 3.1 (3D 模型): ${result.processingTime.stage3?.model3d || 0}ms`);
console.log(`  Stage 3.2 (元数据): ${result.processingTime.stage3?.metadata || 0}ms`);
console.log(`  批处理: ${result.performance.batchingEnabled ? '已启用' : '未启用'}`);
console.log(`  并行处理: ${result.performance.parallelismUsed ? '是' : '否'}`);
```

---

## 🎓 学习路径

### 初学者路径

1. ✅ **完成本快速开始指南** (5 分钟)
2. 📖 阅读 `docs/USAGE.md` (10 分钟)
3. 🧪 运行所有测试并查看输出 (5 分钟)
4. 💻 修改示例代码并重新运行 (10 分钟)

**预计总时间**: 30 分钟

### 中级路径

1. 🏗️ 阅读 `docs/ARCHITECTURE.md` (15 分钟)
2. 📝 编写自定义转换脚本 (30 分钟)
3. 🧪 添加新的测试用例 (20 分钟)
4. 🐛 调试一个失败的转换 (20 分钟)

**预计总时间**: 1.5 小时

### 高级路径

1. 🔬 深入研究转换器源码 (1 小时)
2. ⚡ 进行性能优化实验 (1 小时)
3. 🎨 设计并实现 Web UI (3 小时)
4. 📦 添加新的 Stage 3 功能 (2 小时)

**预计总时间**: 7 小时

---

## 💡 有用的命令速查表

```batch
# 安装和构建
npm install              # 安装依赖
npm run build           # 构建项目
npm run build -- --watch # 监听模式构建

# 测试
npm test                # 运行所有测试
npm run test:e2e        # 运行端到端测试
npm run test:watch      # 监听模式测试
npm run test:coverage   # 生成覆盖率报告

# 代码质量
npm run lint            # 运行 ESLint
npm run format          # 格式化代码
npm run format:check    # 检查格式

# Git 操作
git status              # 查看状态
git add .               # 添加所有更改
git commit -m "..."     # 提交
git push                # 推送

# 清理
rmdir /s /q node_modules  # 删除依赖
rmdir /s /q dist          # 删除构建
rmdir /s /q coverage      # 删除覆盖率报告
```

---

## ❓ 遇到问题？

### 检查常见问题

```batch
# 查看详细的故障排除指南
start LOCAL_SETUP.md
# 跳转到 "常见问题" 部分
```

### 获取帮助

1. 📖 查看文档: `docs/` 目录
2. 🐛 查看已知问题: GitHub Issues
3. 💬 联系技术支持
4. 📧 发送邮件反馈

---

## ✅ 完成检查清单

完成快速开始后，你应该能够:

- [x] 成功安装所有依赖
- [x] 构建项目无错误
- [x] 运行测试并看到通过
- [x] 理解基本的转换流程
- [x] 知道如何查看转换结果
- [x] 了解项目的基本结构
- [x] 准备好开始开发或集成

---

## 🎉 恭喜！

你已经完成了快速开始指南！

**现在你可以**:
- 🚀 开始使用转换器
- 📝 编写自己的转换脚本
- 🧪 添加新的测试用例
- 🏗️ 参与项目开发

**继续学习**:
- 📖 [完整使用手册](docs/USAGE.md)
- 🏗️ [架构文档](docs/ARCHITECTURE.md)
- 👨‍💻 [开发指南](docs/DEVELOPMENT.md)
- 🧪 [测试指南](docs/TESTING.md)

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07  
**预计完成时间**: 5 分钟
