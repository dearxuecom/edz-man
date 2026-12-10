---
name: edz-eleace
description: EDZ/EPLAN 部件库 → ADS 转换与 eleace 私库导入。用户提到 EDZ、EPLAN 部件库、转 ADS、导入 eleace、私库导入、部件库迁移时触发。全链本地 exe 转换（大文件照转）+ 本地桥 + Chrome 扩展开导入弹窗；入库永远人工点确定。
---

# edz-eleace：EDZ → ADS → eleace 私库

本文件是**发现用薄壳（discovery stub）**，不是使用手册。正文由 `edz` CLI 现吐，
永远与你装的 exe 同版本 —— 薄壳不随版本变，所以它只负责把你引到正确的入口。

## 先做这一步

```bash
edz skills get core          # 工作流 / 错误处置表 / 先决条件链 / 安全模型（从这里开始）
edz skills list              # 本机 exe 内嵌的全部指令文档
edz skills get commands      # 命令面速查 + 退出码 + JSON 契约 + 错误码全表
edz skills get workflows     # 端到端场景示例
edz skills get core --raw    # 直出 markdown（给人看 / 存文件；缺省是 JSON 契约）
```

- `edz` 不在 PATH：用 exe 绝对路径（Windows 例 `D:\tools\edz\edz.exe skills get core`）。
  exe 来自分发包 `edz-<version>-windows-x64.zip`，解压即用，无需安装器/Node。
- 完全找不到 exe：先按 core 文档 §1 指引用户获取，**不要凭记忆猜命令面**。
- **MCP 宿主**：配 `{ "mcpServers": { "edz": { "command": "<edz.exe 绝对路径>", "args": ["mcp"] } } }`
  即得全部 tools（含 `edz_skills`，等价于上面的 skills get）。不支持 MCP 的宿主走本薄壳 + shell。

## 0. 硬规矩（不可妥协）

1. **入库确认永远人工**：`edz import` 只开弹窗（L2）。弹窗里的「确定」必须用户自己点，agent 绝不代点、绝不模拟点击、绝不绕过弹窗直接调写接口。
2. **凭据零经手**：不接触 eleace cookie/密码/JWT 明文。登录态只在用户浏览器；未登录只提醒用户去登录，**绝不代登录**。
3. **写链前先查先决条件**：任何导入前必调 `edz bridge status`（或 MCP `edz_bridge_status`），不满足先补救再发令，不盲发。
4. **失败如实报错**：不静默重试写操作；校验不过展示诊断让用户裁决。
5. **排障走 doctor**：用户说「不工作/连不上/导入没反应」→ 第一步 `edz doctor --json`，按 checks 逐项汇报 ✅/❌ 与 remedy。不自己发明检查步骤、不用 CDP 探查用户浏览器。

> 以上底线在薄壳里内联，是因为宿主可能先动手再读文档。其余细节（人话→命令映射、
> exit code 处置、P1-P6 先决条件、MCP 工具面）一律以 `edz skills get core` 为准。

## 自检与排障

```bash
edz info                     # 版本 / protocol / 内嵌 mapper sha / skill bundle 指纹
edz doctor --json            # 全链体检 D1-D10：「连不上 / 没反应」第一步
```

## 安装本薄壳

```bash
edz skills install                              # 装到 ~/.workbuddy/skills/edz-eleace/
edz skills install --dir <skills 目录> [--force]  # 自定义宿主目录；已存在需 --force
```
