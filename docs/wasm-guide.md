# WebAssembly 架构指南

> 2026-12-09 起为 monorepo 布局：Rust 在 `crates/edz-worker/`，Web 在 `apps/web/`，扩展在 `apps/extension/`。
> 构建统一走根目录 `pnpm build:wasm` / `pnpm build:web` / `pnpm build:ext`（本文旧命令已同步更新）。
> WASM init **必须对象参数**：`init({ module_or_path: url })`，旧位置参数已弃用。

## 概述

本项目已从传统的"Rust HTTP 服务器 + Web UI"双服务架构重构为 **WebAssembly 单页应用**，实现完全在浏览器中运行的 EDZ 转换器。

## 架构对比

### 之前 (HTTP 服务器模式)

```
┌─────────────┐         HTTP         ┌─────────────┐
│   Web UI    │ ──────────────────▶  │  Rust HTTP  │
│  (port 5173)│        POST          │  Server     │
│             │   /convert + file    │  (port 3000)│
└─────────────┘ ◀──────────────────  └─────────────┘
                   JSON response
```

**问题:**
- 需要运行两个服务
- 文件上传到服务器
- 需要后端运维
- 无法离线使用

### 之后 (WebAssembly 模式)

```
┌────────────────────────────────────────┐
│          浏览器 (Browser)              │
│  ┌──────────────────────────────────┐  │
│  │   HTML + JavaScript UI           │  │
│  │   ├─ 文件拖拽上传                │  │
│  │   ├─ 调用 WASM 函数              │  │
│  │   └─ 显示结果和下载              │  │
│  └──────────┬───────────────────────┘  │
│             │                           │
│             ▼                           │
│  ┌──────────────────────────────────┐  │
│  │   Rust WASM 模块                 │  │
│  │   ├─ convert_edz()               │  │
│  │   ├─ validate_edz()              │  │
│  │   └─ get_version()               │  │
│  └──────────────────────────────────┘  │
└────────────────────────────────────────┘
```

**优势:**
- ✅ 单个 HTML 文件即可运行
- ✅ 数据完全在浏览器处理（隐私）
- ✅ 离线可用
- ✅ 跨平台（Windows/macOS/Linux）
- ✅ 无需服务器部署

## 技术栈

### Rust WASM 核心

- **wasm-bindgen** - Rust 与 JavaScript 互操作
- **wasm-pack** - WASM 构建工具
- **js-sys** - JavaScript 标准库绑定
- **web-sys** - Web API 绑定
- **console_error_panic_hook** - 友好的错误信息

### Web 前端

- **Vite** - 构建工具和开发服务器
- **vite-plugin-wasm** - WASM 加载支持
- **vite-plugin-top-level-await** - 顶级 await 支持
- **TypeScript** - 类型安全

## 文件结构

```
cursor-ws/
├── crates/edz-worker/           # Rust WASM 核心
│   ├── Cargo.toml              # cdylib + bin（native server 走 --features server）
│   ├── src/
│   │   ├── lib.rs              # WASM API 入口
│   │   ├── intermediate.rs     # 中间模型定义
│   │   └── main.rs             # native HTTP 服务（axum :3000，非废弃）
│   └── pkg/                    # wasm-pack 输出
│       ├── edz_worker.js       # JavaScript 绑定
│       ├── edz_worker_bg.wasm  # WASM 二进制
│       └── edz_worker.d.ts     # TypeScript 类型定义
│
├── apps/web/                    # 单页应用（@edz/web）
│   ├── index.html              # 主页面
│   ├── src/main.ts             # UI 逻辑（导入 WASM）
│   ├── vite.config.ts          # Vite 配置（WASM 插件）
│   └── dist/                   # 构建输出（可分发）
│
├── apps/extension/public/wasm/  # 扩展用 WASM（scripts/sync-wasm.mjs 同步）
└── scripts/                     # 构建/同步/打包脚本（根 pnpm scripts 调用）
```

## WASM API

### `convert_edz(edz_data: &[u8], filename: &str) -> Result<String, JsValue>`

转换 EDZ 文件为中间模型 JSON。

**参数:**
- `edz_data`: EDZ 文件的字节数组
- `filename`: 原始文件名

**返回:**
- 成功: JSON 字符串（中间模型）
- 失败: JsValue 错误

**JavaScript 调用:**

```typescript
import init, { convert_edz } from './pkg/edz_worker';

await init({ module_or_path: wasmUrl }); // 对象参数（旧位置参数已弃用）

const fileData = await file.arrayBuffer();
const uint8Array = new Uint8Array(fileData);

const jsonResult = convert_edz(uint8Array, file.name);
const intermediate = JSON.parse(jsonResult);
```

### `validate_edz(edz_data: &[u8]) -> Result<bool, JsValue>`

验证文件是否为有效的 EDZ 格式（ZIP 文件）。

**参数:**
- `edz_data`: 文件字节数组

**返回:**
- `true`: 有效的 ZIP/EDZ 文件
- `false`: 无效格式

### `get_version() -> String`

获取 WASM 模块版本号。

## 构建流程

### 1. 构建 WASM 模块

```bash
pnpm build:wasm
# 等价: cd crates/edz-worker && wasm-pack build --target web --out-dir pkg --release -- --no-default-features
# --no-default-features 关掉 native server 依赖树（tokio/axum）
```

**输出:**
- `pkg/edz_worker.js` - JavaScript 绑定
- `pkg/edz_worker_bg.wasm` - WASM 二进制
- `pkg/edz_worker.d.ts` - TypeScript 类型

**参数说明:**
- `--target web`: 生成 ES 模块（用于浏览器）
- `--out-dir pkg`: 输出到 pkg 目录
- `--release`: 优化版本（生产）
- `--dev`: 开发版本（包含调试信息）

### 2. 构建 Web 应用

```bash
pnpm install     # 根目录，一次装全 workspace
pnpm build:web
```

**Vite 配置:**

```typescript
// vite.config.ts
export default defineConfig({
  plugins: [
    wasm(),              // 加载 WASM 文件
    topLevelAwait()      // 支持顶级 await
  ],
  build: {
    target: 'esnext',
    assetsInlineLimit: 100000000,  // 内嵌大文件
    rollupOptions: {
      output: {
        inlineDynamicImports: true  // 单文件输出
      }
    }
  }
});
```

**输出:**
- `dist/index.html` - 包含所有资源的单个 HTML 文件

## 开发工作流

### 修改 Rust 代码

1. 编辑 `crates/edz-worker/src/*.rs`
2. 重新构建 WASM:
   ```bash
   pnpm build:wasm
   pnpm sync:wasm    # 扩展侧还需同步 public/wasm
   ```
3. Web UI 会自动重新加载新的 WASM

### 修改 Web UI

1. 编辑 `apps/web/src/main.ts` 或 `apps/web/index.html`
2. Vite 会自动热重载（HMR）
3. 无需重新构建 WASM

### 开发服务器

```bash
pnpm dev:web
# 访问 http://localhost:5173
```

## 部署

### 静态文件托管

构建后的 `apps/web/dist/` 目录可以直接部署到任何静态文件托管服务：

- **GitHub Pages**
- **Netlify**
- **Vercel**
- **CloudFlare Pages**
- **AWS S3 + CloudFront**

### 离线分发

直接分发 `apps/web/dist/index.html`：

1. 用户下载 HTML 文件
2. 双击打开（浏览器会警告本地文件，点击允许）
3. 拖拽 EDZ 文件即可转换

### CORS 注意事项

如果从文件系统打开（`file://`），某些浏览器可能限制 WASM 加载。解决方案：

**方式 1: 使用本地 HTTP 服务器（推荐）**

```bash
# Python
cd apps/web/dist
python3 -m http.server 8080

# Node.js
npx serve apps/web/dist

# 访问 http://localhost:8080
```

**方式 2: 修改浏览器设置**

Chrome:
```bash
chrome --allow-file-access-from-files
```

Firefox: 默认允许

## 性能优化

### WASM 大小优化

```toml
# Cargo.toml
[profile.release]
opt-level = "z"           # 优化文件大小
lto = true                # 链接时优化
codegen-units = 1         # 更好的优化
panic = "abort"           # 减小体积
strip = true              # 移除符号
```

### Web 优化

- **内嵌 WASM**: Vite 配置已启用（单文件分发）
- **代码分割**: 大型应用可禁用 `inlineDynamicImports`
- **压缩**: 启用 gzip/brotli 压缩

## 故障排除

### WASM 未加载

**错误:** `Failed to fetch wasm module`

**解决:**
1. 确保 `crates/edz-worker/pkg/` 目录存在（`pnpm build:wasm`）
2. 检查 `import` 路径正确
3. 使用 HTTP 服务器而非 `file://`

### TypeScript 类型错误

**错误:** `Cannot find module 'edz_worker'`

**解决:**
1. 确保 `pkg/edz_worker.d.ts` 存在
2. 重新构建 WASM
3. 重启 TypeScript 服务器

### 内存不足

**错误:** `RuntimeError: memory access out of bounds`

**解决:**
1. 检查文件大小限制
2. 增加 WASM 内存配置
3. 使用流式处理大文件

## 未来改进

- [ ] 支持流式处理（大文件）
- [ ] Web Worker 多线程处理
- [ ] Service Worker 离线缓存
- [ ] 进度回调（WASM → JS）
- [ ] SIMD 优化（性能）

## 参考资源

- [wasm-bindgen 文档](https://rustwasm.github.io/wasm-bindgen/)
- [wasm-pack 指南](https://rustwasm.github.io/wasm-pack/)
- [Rust and WebAssembly 书籍](https://rustwasm.github.io/docs/book/)
- [Vite WASM 插件](https://github.com/Menci/vite-plugin-wasm)

---

**文档版本**: 1.1（monorepo 路径更新）  
**最后更新**: 2026-12-09
