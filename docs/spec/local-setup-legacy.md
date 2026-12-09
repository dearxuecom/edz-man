# 本地开发环境设置指南

## 📋 目录

- [系统要求](#系统要求)
- [快速开始](#快速开始)
- [详细安装步骤](#详细安装步骤)
- [启动开发服务器](#启动开发服务器)
- [测试转换器](#测试转换器)
- [项目结构](#项目结构)
- [常见问题](#常见问题)

---

## 系统要求

### 必需软件

| 软件 | 最低版本 | 推荐版本 | 用途 |
|------|---------|---------|------|
| **Node.js** | 18.0.0 | 20.10.0+ | TypeScript 运行时 |
| **npm** | 9.0.0 | 10.0.0+ | 包管理器 |
| **Git** | 2.30.0 | 最新版 | 版本控制 |

### 可选软件

| 软件 | 版本 | 用途 |
|------|------|------|
| **Rust** | 1.70.0+ | EDZ 解析器（Stage 0/1） |
| **7-Zip** | 19.0+ | 手动查看 EDZ 文件 |
| **VS Code** | 最新版 | 推荐编辑器 |

### 硬件要求

- **内存**: 至少 4 GB RAM（推荐 8 GB+）
- **磁盘空间**: 至少 2 GB 可用空间
- **处理器**: 双核 CPU（推荐四核+）

### 操作系统

- ✅ **Windows 10/11** (主要开发平台)
- ✅ Windows Server 2019+
- ⚠️ macOS / Linux（需修改 .bat 脚本为 .sh）

---

## 快速开始

### 自动安装（推荐）

```batch
# 1. 进入项目目录
cd D:\Aaron\workspace\projects\2026\opc\edz-man\cursor-ws

# 2. 运行自动安装脚本
install-deps.bat

# 3. 启动开发服务器
start-dev.bat
```

服务器将在 **http://localhost:3000** 启动

### 手动安装

```batch
# 1. 安装依赖
npm install

# 2. 构建项目
npm run build

# 3. 运行测试
npm test

# 4. 启动开发服务器
npm run dev
```

---

## 详细安装步骤

### 步骤 1: 检查 Node.js 安装

打开 **命令提示符** (cmd) 或 **PowerShell**:

```batch
node --version
npm --version
```

**预期输出**:
```
v20.10.0  (或更高)
10.2.0    (或更高)
```

#### 如果 Node.js 未安装:

1. 访问 https://nodejs.org/
2. 下载 **LTS 版本** (推荐 20.x)
3. 运行安装程序
4. 重启命令提示符
5. 验证安装: `node --version`

### 步骤 2: 克隆项目（如已克隆，跳过）

```batch
cd D:\Aaron\workspace\projects\2026\opc\edz-man
git clone <repository-url> cursor-ws
cd cursor-ws
git checkout edz-man-phase1
```

### 步骤 3: 安装项目依赖

```batch
cd D:\Aaron\workspace\projects\2026\opc\edz-man\cursor-ws
npm install
```

**这将安装**:
- TypeScript 编译器
- Vitest 测试框架
- ESLint / Prettier 代码质量工具
- 类型定义文件

**预期输出**:
```
added 234 packages in 15s
```

### 步骤 4: 构建项目

```batch
npm run build
```

**这将**:
- 编译 TypeScript → JavaScript
- 生成 `dist/` 目录
- 创建类型声明文件

**预期输出**:
```
> edz-to-ads-converter@0.3.0 build
> tsc

Build completed successfully!
```

### 步骤 5: 验证安装

```batch
npm test
```

**预期输出**:
```
✓ src/converters/geometry-converter.test.ts (5 tests)
✓ src/tests/e2e/full-pipeline.test.ts (8 tests)
✓ src/tests/e2e/performance.test.ts (3 tests)

Test Files  3 passed (3)
     Tests  16 passed (16)
  Duration  2.34s
```

---

## 启动开发服务器

### 方法 1: 使用 start-dev.bat（推荐）

双击 **`start-dev.bat`** 或在命令行运行:

```batch
start-dev.bat
```

脚本将:
1. ✅ 检查 Node.js 安装
2. ✅ 检查项目依赖
3. ✅ 构建项目（如需要）
4. ✅ 启动开发服务器
5. 🌐 自动打开浏览器

### 方法 2: 手动启动

```batch
npm run dev
```

### 访问 Web 界面

打开浏览器访问:

- **主页**: http://localhost:3000
- **转换页面**: http://localhost:3000/convert
- **API 文档**: http://localhost:3000/api/docs

### 停止服务器

在命令行窗口按 **Ctrl + C**，然后输入 `Y` 确认。

---

## 测试转换器

### 运行所有测试

```batch
npm test
```

### 运行端到端测试

```batch
npm run test:e2e
```

### 运行特定测试文件

```batch
npm test -- src/tests/e2e/full-pipeline.test.ts
```

### 生成覆盖率报告

```batch
npm run test:coverage
```

报告将生成在 `coverage/` 目录，打开 `coverage/index.html` 查看。

### 监听模式（开发时）

```batch
npm run test:watch
```

这将在文件更改时自动重新运行测试。

---

## 项目结构

```
D:\Aaron\workspace\projects\2026\opc\edz-man\
├── cursor-ws/                  # Git 仓库 (edz-man-phase1 分支)
│   ├── src/                    # 源代码
│   │   ├── converters/         # 转换器模块
│   │   │   ├── stage2-graphics-converter.ts    # 2D 图形转换
│   │   │   ├── stage3-advanced-converter.ts    # 高级数据转换
│   │   │   ├── geometry-converter.ts           # 几何转换
│   │   │   ├── symbol-converter.ts             # 符号转换
│   │   │   ├── macro-converter.ts              # 宏转换
│   │   │   ├── model3d-converter.ts            # 3D 模型转换
│   │   │   ├── metadata-enhancer.ts            # 元数据增强
│   │   │   ├── batch-processor.ts              # 批处理器
│   │   │   ├── pin-mapper.ts                   # 引脚映射
│   │   │   └── diagnostics.ts                  # 诊断系统
│   │   ├── types/              # TypeScript 类型定义
│   │   │   ├── intermediate-model.ts           # 中间模型
│   │   │   ├── ads-types.ts                    # ADS 类型
│   │   │   ├── ads-3d-types.ts                 # ADS 3D 类型
│   │   │   └── enhanced-metadata-types.ts      # 增强元数据类型
│   │   ├── tests/              # 测试文件
│   │   │   ├── e2e/            # 端到端测试
│   │   │   │   ├── full-pipeline.test.ts       # 完整流程测试
│   │   │   │   └── performance.test.ts         # 性能测试
│   │   │   └── unit/           # 单元测试
│   │   ├── examples/           # 示例代码
│   │   │   ├── basic-usage.ts                  # 基本用法
│   │   │   └── stage3-usage.ts                 # Stage 3 用法
│   │   ├── server/             # Web 服务器（待创建）
│   │   │   ├── index.ts        # 服务器入口
│   │   │   ├── routes.ts       # 路由定义
│   │   │   └── upload.ts       # 文件上传处理
│   │   └── index.ts            # 主导出文件
│   ├── docs/                   # 文档
│   │   ├── INSTALLATION.md     # 安装指南
│   │   ├── USAGE.md            # 使用手册
│   │   ├── ARCHITECTURE.md     # 架构文档
│   │   ├── TESTING.md          # 测试文档
│   │   └── DEVELOPMENT.md      # 开发指南
│   ├── dist/                   # 构建输出（由 npm run build 生成）
│   ├── coverage/               # 测试覆盖率报告
│   ├── node_modules/           # 依赖包
│   ├── package.json            # 项目配置
│   ├── tsconfig.json           # TypeScript 配置
│   ├── vitest.config.ts        # Vitest 测试配置
│   ├── LOCAL_SETUP.md          # 本地设置指南（本文件）
│   ├── QUICKSTART.md           # 快速开始指南
│   ├── install-deps.bat        # Windows 依赖安装脚本
│   ├── start-dev.bat           # Windows 开发服务器启动脚本
│   ├── README.md               # 项目说明
│   └── CHANGELOG.md            # 变更日志
└── docs-local/                 # 本地文档副本
    ├── README.md               # 文档索引
    ├── edz-converter-specification.md
    ├── edz-converter-plan.md
    └── ea-part-structure.types.ts
```

---

## 常见问题

### 1. npm install 失败

**问题**: `npm install` 时出现错误

**解决方案**:

```batch
# 清除 npm 缓存
npm cache clean --force

# 删除 node_modules 和 package-lock.json
rmdir /s /q node_modules
del package-lock.json

# 重新安装
npm install
```

### 2. TypeScript 编译错误

**问题**: `npm run build` 时出现类型错误

**解决方案**:

```batch
# 检查 TypeScript 版本
npm list typescript

# 重新安装 TypeScript
npm install typescript@latest --save-dev

# 清理构建缓存
rmdir /s /q dist
npm run build
```

### 3. 测试失败

**问题**: `npm test` 时某些测试失败

**解决方案**:

```batch
# 运行单个测试文件查看详细错误
npm test -- src/tests/e2e/full-pipeline.test.ts --reporter=verbose

# 检查是否是依赖问题
npm install --force

# 清理测试缓存
npm test -- --clearCache
```

### 4. 端口已被占用

**问题**: 启动服务器时提示端口 3000 已被占用

**解决方案**:

```batch
# 查找占用端口的进程
netstat -ano | findstr :3000

# 终止进程（将 <PID> 替换为实际进程 ID）
taskkill /PID <PID> /F

# 或修改服务器端口（在 server/index.ts 中）
```

### 5. Node.js 版本过旧

**问题**: Node.js 版本低于 18.0.0

**解决方案**:

1. 卸载旧版本 Node.js
2. 访问 https://nodejs.org/
3. 下载并安装 LTS 版本（20.x）
4. 重启命令提示符
5. 验证: `node --version`

### 6. Git 分支问题

**问题**: 不在 edz-man-phase1 分支上

**解决方案**:

```batch
# 检查当前分支
git branch

# 切换到 edz-man-phase1 分支
git checkout edz-man-phase1

# 拉取最新代码
git pull origin edz-man-phase1
```

### 7. 权限问题（Windows）

**问题**: 执行脚本时提示权限不足

**解决方案**:

1. 右键点击 **命令提示符**
2. 选择 **以管理员身份运行**
3. 重新运行命令

或者：

1. 右键点击 `install-deps.bat` 或 `start-dev.bat`
2. 选择 **以管理员身份运行**

### 8. Vitest 找不到

**问题**: 运行 `npm test` 时提示 "vitest: not found"

**解决方案**:

```batch
# 确保依赖已安装
npm install

# 直接运行 vitest
npx vitest

# 或重新安装 vitest
npm install vitest @vitest/coverage-v8 --save-dev
```

### 9. 路径过长（Windows）

**问题**: 文件路径超过 Windows 260 字符限制

**解决方案**:

1. 启用长路径支持（需要管理员权限）：

```batch
# 在管理员权限的 PowerShell 中运行
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
```

2. 或者将项目移动到更短的路径：

```batch
# 例如：
D:\opc\edz-man\cursor-ws
```

### 10. Web 服务器未创建

**问题**: `start-dev.bat` 提示找不到服务器文件

**解决方案**:

目前项目处于 Phase 1，Web 服务器尚未完全实现。可以：

1. **使用示例代码** 进行编程式转换:

```typescript
// src/examples/stage3-usage.ts
import { createStage3AdvancedConverter } from '../converters/stage3-advanced-converter.js';

const converter = createStage3AdvancedConverter();
const result = await converter.convert(intermediatePackage);
```

2. **等待 Phase 2** Web UI 开发完成

3. **创建简单的 CLI 工具** 进行测试:

```batch
node dist/examples/stage3-usage.js
```

---

## 下一步

### 完成安装后:

1. 📖 阅读 [QUICKSTART.md](./QUICKSTART.md) - 5 分钟快速教程
2. 📘 阅读 [docs/USAGE.md](./docs/USAGE.md) - 详细使用手册
3. 🏗️ 阅读 [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) - 系统架构
4. 🧪 阅读 [docs/TESTING.md](./docs/TESTING.md) - 测试指南
5. 👨‍💻 阅读 [docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md) - 开发指南

### 开始开发:

1. 创建新分支: `git checkout -b feature/my-feature`
2. 进行修改
3. 运行测试: `npm test`
4. 提交代码: `git commit -m "feat: add my feature"`
5. 推送分支: `git push origin feature/my-feature`

### 获取帮助:

- 📧 联系技术支持
- 🐛 提交 Issue
- 💬 查看项目文档

---

## 附录

### A. 推荐的 VS Code 扩展

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",           // ESLint 语法检查
    "esbenp.prettier-vscode",           // Prettier 代码格式化
    "ms-vscode.vscode-typescript-next", // TypeScript 增强
    "vitest.explorer",                   // Vitest 测试运行器
    "eamodio.gitlens",                  // Git 增强
    "christian-kohler.path-intellisense", // 路径自动补全
    "aaron-bond.better-comments"         // 更好的注释高亮
  ]
}
```

### B. 环境变量配置

在项目根目录创建 `.env` 文件（开发环境）:

```env
# 服务器配置
PORT=3000
HOST=localhost

# 转换配置
MAX_UPLOAD_SIZE=500MB
MAX_PARTS=1000
BATCH_SIZE=50
CONCURRENCY=4

# 临时文件路径
TEMP_DIR=./temp

# 日志级别
LOG_LEVEL=debug
```

### C. 性能调优建议

1. **内存限制**:

```batch
# 增加 Node.js 内存限制
set NODE_OPTIONS=--max-old-space-size=4096
npm run dev
```

2. **并发处理**:

在代码中调整并发数：

```typescript
const processor = createBatchProcessor({
  concurrency: 8  // 默认 4，可根据 CPU 核数调整
});
```

3. **缓存构建**:

```batch
# 使用 TypeScript 增量构建
npm run build -- --incremental
```

### D. 故障排除日志

如遇到问题，收集以下信息以便诊断:

```batch
# 系统信息
systeminfo > system-info.txt

# Node.js 和 npm 版本
node --version > versions.txt
npm --version >> versions.txt

# 安装的包版本
npm list --depth=0 > installed-packages.txt

# 最近的错误日志
type %APPDATA%\npm-cache\_logs\*-debug.log > npm-errors.txt
```

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07  
**维护者**: EDZ Converter Team
