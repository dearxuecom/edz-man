# 安装指南

本文档介绍如何安装和配置 EDZ to ADS Converter。

## 系统要求

### 必需

- **Node.js**: >= 18.0.0
- **npm**: >= 9.0.0 或 **pnpm**: >= 8.0.0
- **Git**: 用于版本控制

### 可选（Stage 1 Rust 解析器）

- **Rust**: >= 1.70.0（如果需要编译 Rust 解析器）
- **Cargo**: Rust 包管理器

## 快速安装

### 1. 克隆仓库

```bash
git clone https://github.com/xiezan-team/genesis.git
cd genesis
```

### 2. 切换到 Phase 1 分支

```bash
git checkout edz-man-phase1
```

### 3. 安装依赖

使用 npm：
```bash
npm install
```

或使用 pnpm（推荐）：
```bash
pnpm install
```

### 4. 构建项目

```bash
npm run build
```

## 详细安装步骤

### Node.js 安装

#### macOS

使用 Homebrew：
```bash
brew install node
```

或使用 nvm：
```bash
# 安装 nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# 安装 Node.js
nvm install 18
nvm use 18
```

#### Linux

使用包管理器：
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# CentOS/RHEL
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
```

#### Windows

下载安装器：
1. 访问 https://nodejs.org/
2. 下载 LTS 版本
3. 运行安装器

### Rust 安装（可选）

如果需要编译 Rust 解析器：

#### macOS / Linux

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
```

#### Windows

下载并运行：
https://rustup.rs/

## 验证安装

### 检查版本

```bash
node --version    # 应该 >= 18.0.0
npm --version     # 应该 >= 9.0.0
```

如果安装了 Rust：
```bash
rustc --version   # 应该 >= 1.70.0
cargo --version
```

### 运行测试

```bash
npm test
```

应该看到所有测试通过。

### 构建验证

```bash
npm run build
```

应该在 `dist/` 目录看到编译后的文件。

## 开发环境设置

### VS Code（推荐）

1. 安装推荐的扩展：
   - ESLint
   - Prettier
   - TypeScript and JavaScript Language Features

2. 打开项目：
   ```bash
   code .
   ```

3. VS Code 会自动识别项目配置

### 其他编辑器

确保编辑器支持：
- TypeScript
- ESLint
- Prettier

## 常见问题

### Q: npm install 失败

**A**: 尝试以下步骤：

1. 清理缓存：
   ```bash
   npm cache clean --force
   ```

2. 删除 node_modules 和 lock 文件：
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

3. 使用 pnpm 替代：
   ```bash
   npm install -g pnpm
   pnpm install
   ```

### Q: TypeScript 编译错误

**A**: 确保使用正确的 TypeScript 版本：

```bash
npm install -D typescript@latest
npx tsc --version
```

### Q: 测试超时

**A**: 调整测试超时设置：

在 `vitest.config.ts` 中增加 `testTimeout`：
```typescript
export default defineConfig({
  test: {
    testTimeout: 120000  // 2 分钟
  }
});
```

### Q: 权限错误（Linux/macOS）

**A**: 不要使用 sudo。如果遇到权限问题，修复 npm 权限：

```bash
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.profile
source ~/.profile
```

## 下一步

安装完成后，请阅读：
- [使用指南](./USAGE.md) - 了解如何使用转换器
- [开发指南](./DEVELOPMENT.md) - 了解如何参与开发
- [架构文档](./ARCHITECTURE.md) - 了解系统架构

## 更新

### 更新到最新版本

```bash
git pull origin edz-man-phase1
npm install
npm run build
```

### 更新依赖

```bash
npm update
```

## 卸载

```bash
# 删除项目目录
cd ..
rm -rf genesis

# 如果全局安装了工具，卸载它们
npm uninstall -g pnpm
```

---

**文档版本**: 1.0  
**最后更新**: 2026-12-07
