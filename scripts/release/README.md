# edz — EDZ 部件库 → ADS → eleace 私库

把 EPLAN Data Portal 的 `.edz` 部件库转换成 eleace.cn 可导入的 `.ads` 包。
**转换全链在本机完成**：零上传、零 LLM、零遥测。

## 包里有什么

| 文件 | 说明 |
|---|---|
| `edz` / `edz.exe` | 单文件命令行工具，无需安装器、无需 Node |
| `edz-ads-extension-v*-chrome.zip` | Chrome 扩展（**离线兜底**；首选走 Chrome 应用商店） |
| `install.sh` / `install.cmd` | 安装脚本 |
| `README.md` | 本文件 |

## 零接触安装（可选）

不想手动下载解压的话，一行命令：

**Windows（PowerShell）**

```powershell
irm https://raw.githubusercontent.com/dearxuecom/edz-man/main/scripts/release/bootstrap.ps1 -OutFile bootstrap.ps1
.\bootstrap.ps1
```

**macOS**

```sh
curl -fsSL https://raw.githubusercontent.com/dearxuecom/edz-man/main/scripts/release/bootstrap.sh | sh
```

两个脚本都做同一件事：解析版本 → 下载 → **校验 sha256** → 展开 → 调用包里的
`install.cmd` / `install.sh` → 清理临时文件。校验不过**直接拒绝安装**，不会装
来路不明的二进制。

装指定版本：`.\bootstrap.ps1 v0.1.0` 或 `EDZ_TARGET=v0.1.0 curl … | sh`。

> 前提：仓库须为**公开**，且 Release 须已**正式发布**（草稿不计）。
> `/releases/latest` 会跳过 draft 与 prerelease —— 草稿状态下这两个脚本会报 404，
> 这是预期行为，不是 bug。

## 三步装完

### 1. 装命令行

**macOS / Linux**

```sh
sh install.sh
```

脚本会清掉 macOS 的下载隔离标记（否则系统会拦未签名程序）、把 `edz` 复制到
`/usr/local/bin` 或 `~/.local/bin`、并装好 agent 技能薄壳。

**Windows**

双击 `install.cmd`。它把 `edz.exe` 复制到 `%LOCALAPPDATA%\edz\bin`、加进用户 PATH、
并装好 agent 技能薄壳。**装完要开一个新终端**才能直接敲 `edz`。

### 2. 装 Chrome 扩展

**首选：Chrome 应用商店**

在 Chrome 应用商店搜索 “EDZ”，或打开 eleace 提供的链接。商店版**自动更新**、
**不需要开发者模式**，装完即用。

桥与扩展之间**只按 Origin 校验身份**（`chrome-extension://`），不绑定扩展 ID，
所以商店装的扩展和这个命令行**直接就能配对**，两边版本各自独立发布也不会断。

**兜底：离线加载未打包扩展**（无商店访问时）

1. 解压 `edz-ads-extension-v*-chrome.zip`
2. 打开 `chrome://extensions`，右上角打开**开发者模式**
3. 点**加载已解压的扩展程序**，选刚解压出来的文件夹

> Chrome **不会热重载**未打包扩展。改过代码要回 `chrome://extensions` 点**重新加载**。

### 3. 拉起本地桥

```sh
edz bridge serve --daemon
```

桥在后台跑（无窗口，关掉终端不受影响），扩展会**自动扫端口连上，不用贴任何配对码**。

确认连上：

```sh
edz bridge status     # ext.ok 为 true 即正常
edz doctor --json     # 全链体检 D1-D13，有问题会给出 remedy
```

## 常见问题

**扩展一直连不上 / 显示「候选端口未发现 edz 桥」**

- 桥没起：`edz bridge status` 看 `bridge.ok`。不是的话先 `edz bridge serve --daemon`。
- 扩展是旧构建：Chrome **不会热重载**未打包扩展，改过代码要回 `chrome://extensions` 点**重新加载**。
- 版本对不上：桥会拒 `protocol.mismatch`。exe 和扩展要**用同一个包里的一对**，别混版本。

**macOS 提示「无法验证开发者」**

```sh
xattr -dr com.apple.quarantine ./edz
```

**升级 exe 时报端口被占**

先停桥再覆盖：`edz bridge stop`。

## 卸载

- 命令行：删掉安装目录（macOS/Linux `/usr/local/bin/edz` 或 `~/.local/bin/edz`；Windows `%LOCALAPPDATA%\edz\bin`）
- 技能薄壳：删 `~/.workbuddy/skills/edz-eleace/`（Windows `%USERPROFILE%\.workbuddy\skills\edz-eleace\`）
- 扩展：`chrome://extensions` 里移除
- 本地数据（审计日志、桥发现文件）：删 `~/Library/Application Support/edz`（macOS）或 `%LOCALAPPDATA%\edz`（Windows）

## 硬规矩

1. **入库确认永远人工**：导入只开弹窗，弹窗里的「确定」必须你自己点。
2. **凭据零经手**：登录态只在你的浏览器里，工具不碰 cookie / 密码 / JWT。
3. 排障先跑 `edz doctor --json`，按它给的 remedy 走。
