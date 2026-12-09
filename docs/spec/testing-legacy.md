# 测试文档

本文档介绍 EDZ to ADS Converter 的测试策略、测试套件和如何运行测试。

## 目录

- [测试策略](#测试策略)
- [测试套件](#测试套件)
- [运行测试](#运行测试)
- [编写测试](#编写测试)
- [测试覆盖率](#测试覆盖率)

## 测试策略

### 测试金字塔

```
           ┌─────┐
          /  E2E  \           10% - 端到端测试
         ├─────────┤
        /           \
       / Integration \        20% - 集成测试
      ├───────────────┤
     /                 \
    /   Unit Tests      \     70% - 单元测试
   └─────────────────────┘
```

### 测试层次

#### 1. 单元测试 (70%)

**目标**：测试单个函数/类的行为

**覆盖**：
- 几何转换器的每个转换方法
- 引脚映射器的方向推断
- 元数据提取器的解析逻辑
- 诊断系统的记录功能

**示例**：
```typescript
describe('GeometryConverter', () => {
  it('应该正确转换矩形', () => {
    const converter = createGeometryConverter(diagnostics);
    const element = { id: 'rect-1', type: 'rect', ... };
    const shape = converter.convertElement(element);
    expect(shape.type).toBe('rect');
  });
});
```

#### 2. 集成测试 (20%)

**目标**：测试多个组件协作

**覆盖**：
- 符号转换器（几何 + 引脚）
- 宏转换器（图元 + 连线）
- Stage 2 转换器（所有 2D 功能）
- Stage 3 转换器（Stage 2 + 3D + 元数据）

**示例**：
```typescript
describe('SymbolConverter Integration', () => {
  it('应该生成完整的符号资源', () => {
    // 准备完整的符号数据
    const asset = { ... };
    
    // 执行转换
    const symbol = symbolConverter.convertSymbol(asset);
    
    // 验证所有部分
    expect(symbol.variants[0].content).toBeDefined();
    expect(symbol.variants[0].shapes).toBeDefined();
  });
});
```

#### 3. 端到端测试 (10%)

**目标**：测试完整转换流程

**覆盖**：
- 小型包转换
- 中型包转换（批处理）
- 大型包转换（并行处理）
- 3D 模型转换
- 错误处理和边缘情况

**示例**：
```typescript
describe('端到端测试', () => {
  it('应该成功转换完整的 EDZ 包', async () => {
    const pkg = createTestPackage();
    const result = await converter.convert(pkg);
    
    expect(result.symbols.length).toBeGreaterThan(0);
    expect(result.summary.errors).toBe(0);
  });
});
```

## 测试套件

### 现有测试

#### 单元测试

**几何转换器** (`geometry-converter.test.ts`)
- ✅ 直线转换
- ✅ 矩形转换
- ✅ 圆形转换
- ✅ 折线转换
- ✅ 批量转换
- ✅ 旋转变换
- ✅ 错误处理

#### 端到端测试

**完整流程** (`e2e/full-pipeline.test.ts`)
- ✅ 小型包转换（< 10 部件）
- ✅ 中型包转换（10-100 部件）
- ✅ 大型包转换（100+ 部件）
- ✅ 3D 模型转换（STEP 格式）
- ✅ 大型 3D 模型外部引用
- ✅ 空包处理
- ✅ 损坏资产处理
- ✅ 诊断系统

**性能测试** (`e2e/performance.test.ts`)
- ✅ 小型包处理速度（< 5 秒）
- ✅ 中型包处理速度（< 30 秒）
- ✅ 内存使用优化
- ✅ 吞吐量测试

### 待补充测试

#### 单元测试

- [ ] 引脚映射器完整测试
- [ ] 符号转换器单元测试
- [ ] 宏转换器单元测试
- [ ] 3D 模型转换器单元测试
- [ ] 元数据增强器单元测试
- [ ] 批处理器单元测试

#### 集成测试

- [ ] Stage 2 完整集成
- [ ] Stage 3 完整集成
- [ ] 诊断系统集成

## 运行测试

### 运行所有测试

```bash
npm test
```

### 运行特定测试文件

```bash
npm test -- geometry-converter.test.ts
```

### 运行端到端测试

```bash
npm test -- src/tests/e2e/
```

### 运行性能测试

```bash
npm test -- src/tests/e2e/performance.test.ts
```

### 监视模式

```bash
npm test -- --watch
```

### 生成覆盖率报告

```bash
npm test -- --coverage
```

覆盖率报告会生成在 `coverage/` 目录。

### 运行特定测试

```bash
# 运行特定 describe 块
npm test -- --grep "几何转换器"

# 运行特定 it 测试
npm test -- --grep "应该正确转换矩形"
```

### 调试测试

```bash
# 使用 Node.js 调试器
node --inspect-brk node_modules/.bin/vitest run

# 或在 VS Code 中使用调试配置
```

## 编写测试

### 测试文件命名

- 单元测试：`<module-name>.test.ts`
- 端到端测试：`e2e/<feature>.test.ts`

### 测试结构

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

describe('模块名', () => {
  // 设置
  beforeAll(() => {
    // 测试前准备
  });
  
  afterAll(() => {
    // 测试后清理
  });
  
  describe('功能组 1', () => {
    it('应该做某事', () => {
      // Arrange（准备）
      const input = ...;
      
      // Act（执行）
      const result = function(input);
      
      // Assert（断言）
      expect(result).toBe(expected);
    });
  });
});
```

### 测试数据工厂

创建可重用的测试数据：

```typescript
// test-utils.ts
export function createTestPart(overrides = {}) {
  return {
    id: 'part-001',
    partNumber: 'P-001',
    name: '测试部件',
    brandId: 'brand-1',
    attributes: [],
    features: [],
    relationships: [],
    imageAssetIds: [],
    symbolAssetIds: [],
    macroAssetIds: [],
    model3dAssetIds: [],
    documentAssetIds: [],
    diagnostics: [],
    ...overrides
  };
}

export function createTestPackage(partsCount = 10) {
  const parts = Array.from({ length: partsCount }, (_, i) =>
    createTestPart({ id: `part-${i}`, partNumber: `P-${i}` })
  );
  
  return {
    metadata: {
      sourceFormat: 'eplan-edz',
      sourceFile: 'test.edz',
      extractedAt: new Date().toISOString(),
      diagnostics: []
    },
    brands: [],
    categories: [],
    parts,
    assets: []
  };
}
```

### 断言最佳实践

```typescript
// ✅ 好的断言
expect(result.symbols.length).toBe(5);
expect(result.summary.errors).toBe(0);
expect(result.diagnostics.hasWarnings()).toBe(false);

// ✅ 更详细的断言
expect(result).toMatchObject({
  symbols: expect.arrayContaining([
    expect.objectContaining({
      name: '接触器',
      type: 1
    })
  ])
});

// ❌ 避免的断言
expect(result).toBeTruthy(); // 太模糊
expect(result.symbols).toHaveLength(5); // 使用 toBe 更清晰
```

### Mock 和 Spy

```typescript
import { vi } from 'vitest';

// Mock 函数
const mockProcessor = vi.fn().mockResolvedValue({ success: true });

// Spy
const spy = vi.spyOn(converter, 'convertElement');

// 验证调用
expect(mockProcessor).toHaveBeenCalledTimes(5);
expect(spy).toHaveBeenCalledWith(expect.objectContaining({ type: 'rect' }));
```

### 异步测试

```typescript
// Promise
it('应该异步转换', async () => {
  const result = await converter.convert(pkg);
  expect(result).toBeDefined();
});

// 超时
it('应该在时间内完成', async () => {
  const result = await converter.convert(largePackage);
  expect(result.processingTime.total).toBeLessThan(30000);
}, 35000); // 35 秒超时
```

### 错误测试

```typescript
it('应该抛出错误', () => {
  expect(() => {
    converter.convertElement(invalidElement);
  }).toThrow('不支持的几何类型');
});

it('应该返回错误而不抛出', async () => {
  const result = await converter.convert(corruptedPackage);
  expect(result.summary.errors).toBeGreaterThan(0);
  expect(result.diagnostics.hasErrors()).toBe(true);
});
```

## 测试覆盖率

### 覆盖率目标

- **总体覆盖率**：> 80%
- **关键模块**：> 90%
  - `geometry-converter.ts`
  - `pin-mapper.ts`
  - `symbol-converter.ts`
  - `macro-converter.ts`

### 查看覆盖率

```bash
# 生成覆盖率报告
npm test -- --coverage

# 查看 HTML 报告
open coverage/index.html  # macOS
xdg-open coverage/index.html  # Linux
start coverage/index.html  # Windows
```

### 覆盖率指标

- **语句覆盖率** (Statements): 被执行的语句百分比
- **分支覆盖率** (Branches): 被执行的分支百分比
- **函数覆盖率** (Functions): 被调用的函数百分比
- **行覆盖率** (Lines): 被执行的行百分比

### 忽略覆盖率

```typescript
/* istanbul ignore next */
function debugOnly() {
  // 仅用于调试的代码
}
```

## 持续集成

### GitHub Actions 配置

```yaml
# .github/workflows/test.yml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test -- --coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/coverage-final.json
```

## 性能测试

### 基准测试

```typescript
describe('性能基准', () => {
  it('小型包应该在 5 秒内完成', async () => {
    const pkg = createTestPackage(10);
    
    const startTime = Date.now();
    const result = await converter.convert(pkg);
    const duration = Date.now() - startTime;
    
    expect(duration).toBeLessThan(5000);
  });
});
```

### 内存测试

```typescript
it('应该优化内存使用', async () => {
  const memBefore = process.memoryUsage().heapUsed;
  
  const result = await converter.convert(largePackage, {
    enableBatching: true
  });
  
  const memAfter = process.memoryUsage().heapUsed;
  const memUsed = (memAfter - memBefore) / 1024 / 1024;
  
  expect(memUsed).toBeLessThan(1024); // < 1GB
});
```

## 故障排除

### 测试失败

1. **查看错误信息**
   ```
   Error: Expected 5 to be 10
   ```

2. **启用详细输出**
   ```bash
   npm test -- --reporter=verbose
   ```

3. **隔离失败的测试**
   ```typescript
   it.only('这个测试', () => {
     // 只运行这个测试
   });
   ```

### 测试超时

```typescript
// 增加超时
it('慢测试', async () => {
  // ...
}, 60000); // 60 秒
```

### Mock 问题

```typescript
// 重置 mock
afterEach(() => {
  vi.clearAllMocks();
});

// 恢复原始实现
afterAll(() => {
  vi.restoreAllMocks();
});
```

## 下一步

- [开发指南](./DEVELOPMENT.md) - 了解如何参与开发
- [架构文档](./ARCHITECTURE.md) - 了解系统设计

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07
