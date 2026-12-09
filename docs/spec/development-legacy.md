# 开发指南

本文档介绍如何参与 EDZ to ADS Converter 的开发。

## 目录

- [开发环境](#开发环境)
- [项目结构](#项目结构)
- [开发流程](#开发流程)
- [代码规范](#代码规范)
- [提交规范](#提交规范)
- [调试技巧](#调试技巧)

## 开发环境

### 前置要求

请先阅读 [安装指南](./INSTALLATION.md) 完成基础安装。

### 推荐工具

- **编辑器**: VS Code
- **终端**: iTerm2 (macOS) / Windows Terminal
- **Git 客户端**: GitKraken / GitHub Desktop（可选）

### VS Code 扩展

安装推荐扩展：

```bash
# 自动安装推荐扩展
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension ms-vscode.vscode-typescript-next
code --install-extension vitest.explorer
```

或在 VS Code 中按 `Cmd/Ctrl + Shift + X`，搜索并安装：
- ESLint
- Prettier
- TypeScript and JavaScript Language Features
- Vitest

### 编辑器配置

`.vscode/settings.json`：

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

## 项目结构

```
genesis/
├── src/
│   ├── types/                    # 类型定义
│   │   ├── intermediate-model.ts
│   │   ├── ads-types.ts
│   │   ├── ads-3d-types.ts
│   │   └── enhanced-metadata-types.ts
│   ├── converters/               # 转换器
│   │   ├── diagnostics.ts
│   │   ├── geometry-converter.ts
│   │   ├── pin-mapper.ts
│   │   ├── symbol-converter.ts
│   │   ├── macro-converter.ts
│   │   ├── model3d-converter.ts
│   │   ├── metadata-enhancer.ts
│   │   ├── batch-processor.ts
│   │   ├── stage2-graphics-converter.ts
│   │   └── stage3-advanced-converter.ts
│   ├── examples/                 # 示例代码
│   │   ├── basic-usage.ts
│   │   └── stage3-usage.ts
│   ├── tests/                    # 测试
│   │   ├── e2e/
│   │   │   ├── full-pipeline.test.ts
│   │   │   └── performance.test.ts
│   │   └── **/*.test.ts
│   └── index.ts                  # 主导出
├── docs/                         # 文档
│   ├── INSTALLATION.md
│   ├── USAGE.md
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── TESTING.md
│   └── DEVELOPMENT.md
├── dist/                         # 编译输出
├── coverage/                     # 测试覆盖率
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── .gitignore
├── README.md
└── CHANGELOG.md
```

### 模块职责

- **types/**: 所有类型定义
- **converters/**: 核心转换逻辑
- **examples/**: 使用示例
- **tests/**: 测试代码
- **docs/**: 项目文档

## 开发流程

### 1. 创建功能分支

```bash
# 从最新的 main 分支创建
git checkout edz-man-phase1
git pull origin edz-man-phase1

# 创建功能分支
git checkout -b feature/your-feature-name
```

### 2. 开发

```bash
# 启动开发模式（监视文件变化）
npm run dev

# 运行测试（监视模式）
npm test -- --watch
```

### 3. 编写代码

遵循以下原则：
- 单一职责原则
- 开闭原则
- 接口隔离原则
- 依赖倒置原则

### 4. 编写测试

每个新功能都应该有测试：

```bash
# 创建测试文件
touch src/converters/my-converter.test.ts

# 编写测试
npm test -- my-converter.test.ts
```

### 5. 运行质量检查

```bash
# 类型检查
npm run build

# 代码格式化
npm run format

# 代码检查
npm run lint

# 运行所有测试
npm test
```

### 6. 提交代码

```bash
git add .
git commit -m "feat: 添加新功能"
```

遵循 [提交规范](#提交规范)。

### 7. 推送和创建 PR

```bash
git push origin feature/your-feature-name
```

然后在 GitHub 上创建 Pull Request。

## 代码规范

### TypeScript 规范

#### 命名约定

```typescript
// ✅ 好的命名
class GeometryConverter { }      // PascalCase 类名
interface SymbolMetadata { }     // PascalCase 接口名
type AdsPinDirection = ...;      // PascalCase 类型名
function convertElement() { }    // camelCase 函数名
const maxEmbedSize = 10;         // camelCase 常量名
const ADS_FORMAT = 'ea-part-ads'; // SCREAMING_SNAKE_CASE 全局常量

// ❌ 避免
class geometry_converter { }     // 不用 snake_case
function ConvertElement() { }    // 不用 PascalCase
```

#### 类型注解

```typescript
// ✅ 总是明确类型
function convertElement(element: GeometryElement): AdsSymbolShapeJson | null {
  // ...
}

// ✅ 使用类型别名
type ConversionResult = {
  success: boolean;
  data?: any;
};

// ❌ 避免
function convertElement(element) {  // 缺少类型
  // ...
}
```

#### 接口 vs 类型

```typescript
// ✅ 使用 interface 定义对象形状
interface GeometryElement {
  id: string;
  type: string;
}

// ✅ 使用 type 定义联合类型
type ShapeType = 'line' | 'rect' | 'circle';

// ✅ 使用 type 定义复杂类型
type ConversionOptions = {
  embedData?: boolean;
} & BaseOptions;
```

#### 空值处理

```typescript
// ✅ 使用可选链
const width = element.boundingBox?.width ?? 0;

// ✅ 使用空值合并
const name = asset.name || 'unnamed';

// ❌ 避免
const width = element.boundingBox ? element.boundingBox.width : 0;
```

#### 异步代码

```typescript
// ✅ 使用 async/await
async function convert(pkg: IntermediatePackage) {
  const result = await processPackage(pkg);
  return result;
}

// ✅ 并行处理
const [symbols, macros, models3d] = await Promise.all([
  convertSymbols(pkg),
  convertMacros(pkg),
  convertModels3D(pkg)
]);

// ❌ 避免 Promise 链
processPackage(pkg)
  .then(result => ...)
  .then(...)
  .catch(...);
```

### 代码组织

#### 文件结构

```typescript
// 1. 导入
import type { ... } from '../types/...';
import { ... } from './...';

// 2. 类型定义
export interface LocalType { }

// 3. 常量
const DEFAULT_VALUE = 10;

// 4. 类/函数定义
export class Converter {
  // ...
}

// 5. 工厂函数
export function createConverter() {
  return new Converter();
}
```

#### 注释

```typescript
// ✅ 好的注释（解释为什么）
// 使用外部引用以避免内存溢出
if (fileSize > maxEmbedSize) {
  dataEncoding = 'url';
}

// ✅ JSDoc 注释
/**
 * 转换 3D 模型到 ADS 格式
 * @param asset - 3D 模型资产
 * @param options - 转换选项
 * @returns 转换结果，包含模型和诊断信息
 */
export function convert3DModel(
  asset: Asset,
  options?: Model3DConversionOptions
): Model3DConversionResult {
  // ...
}

// ❌ 避免（解释做什么的注释）
// 设置数据编码为 url
dataEncoding = 'url';

// ❌ 避免（过时的注释）
// TODO: 修复这个 bug（已经修复但注释还在）
```

### 错误处理

```typescript
// ✅ 使用自定义错误
class ConversionError extends Error {
  constructor(message: string, public context?: any) {
    super(message);
    this.name = 'ConversionError';
  }
}

// ✅ 记录诊断而不抛出
try {
  convert(element);
} catch (error) {
  this.diagnostics.error('CONVERSION_FAILED', 
    `转换失败: ${error.message}`,
    { elementId: element.id }
  );
}

// ❌ 避免吞噬错误
try {
  convert(element);
} catch (error) {
  // 什么都不做
}
```

## 提交规范

### Commit 消息格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type

- `feat`: 新功能
- `fix`: Bug 修复
- `docs`: 文档更新
- `style`: 代码格式（不影响代码运行）
- `refactor`: 重构
- `perf`: 性能优化
- `test`: 测试相关
- `chore`: 构建过程或辅助工具的变动

### Scope

- `stage2`: Stage 2 相关
- `stage3`: Stage 3 相关
- `geometry`: 几何转换
- `pin`: 引脚映射
- `symbol`: 符号转换
- `macro`: 宏转换
- `model3d`: 3D 模型
- `metadata`: 元数据
- `batch`: 批处理
- `docs`: 文档
- `test`: 测试

### 示例

```bash
# 新功能
git commit -m "feat(model3d): 添加 STL 格式支持"

# Bug 修复
git commit -m "fix(pin): 修正方向推断算法"

# 文档更新
git commit -m "docs: 更新 API 文档"

# 重构
git commit -m "refactor(batch): 简化批处理逻辑"

# 性能优化
git commit -m "perf(geometry): 优化 SVG 生成性能"

# 测试
git commit -m "test(e2e): 添加大型包性能测试"
```

## 调试技巧

### VS Code 调试配置

`.vscode/launch.json`：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Tests",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["test", "--", "--run"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    },
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Current Test",
      "program": "${workspaceFolder}/node_modules/vitest/vitest.mjs",
      "args": ["run", "${relativeFile}"],
      "console": "integratedTerminal"
    }
  ]
}
```

### 使用 debugger

```typescript
function convert(element: GeometryElement) {
  debugger; // 断点
  
  const shape = this.convertElement(element);
  
  debugger; // 另一个断点
  
  return shape;
}
```

### 日志调试

```typescript
// 使用 console.log（开发时）
console.log('Converting element:', element.id, element.type);

// 生产环境移除或使用日志库
if (process.env.NODE_ENV === 'development') {
  console.log('Debug info:', data);
}
```

### 诊断调试

```typescript
// 添加详细诊断
this.diagnostics.info('DEBUG', 
  `处理元素: ${element.type}`,
  { 
    elementId: element.id,
    position: element.position,
    size: element.size
  }
);
```

## 性能优化

### 分析性能

```typescript
// 测量时间
const startTime = Date.now();
const result = await convert(pkg);
const duration = Date.now() - startTime;
console.log(`转换耗时: ${duration}ms`);

// 内存使用
const memBefore = process.memoryUsage().heapUsed;
const result = await convert(pkg);
const memAfter = process.memoryUsage().heapUsed;
console.log(`内存增加: ${(memAfter - memBefore) / 1024 / 1024} MB`);
```

### 优化建议

1. **避免不必要的对象创建**
   ```typescript
   // ❌ 每次都创建新对象
   for (const element of elements) {
     const converter = new GeometryConverter();
     converter.convert(element);
   }
   
   // ✅ 重用对象
   const converter = new GeometryConverter();
   for (const element of elements) {
     converter.convert(element);
   }
   ```

2. **使用批处理**
   ```typescript
   // ✅ 启用批处理
   const result = await converter.convert(pkg, {
     enableBatching: true
   });
   ```

3. **并行处理**
   ```typescript
   // ✅ 并行处理独立任务
   const [symbols, macros] = await Promise.all([
     convertSymbols(pkg),
     convertMacros(pkg)
   ]);
   ```

## 常见问题

### Q: 如何添加新的几何类型？

A: 参考 [架构文档](./ARCHITECTURE.md#添加新的几何类型)

### Q: 如何调试测试？

A: 使用 VS Code 的调试配置 "Debug Tests"

### Q: 如何提高构建速度？

A: 使用增量构建：
```bash
npm run build -- --incremental
```

## 下一步

- [测试文档](./TESTING.md) - 了解测试策略
- [架构文档](./ARCHITECTURE.md) - 了解系统设计
- [API 文档](./API.md) - 详细的 API 参考

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07
