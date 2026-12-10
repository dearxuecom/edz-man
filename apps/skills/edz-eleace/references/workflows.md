# 端到端工作流示例

人话意图 → 命令序列 → 汇报要点。所有示例遵守 SKILL.md §0 硬规矩（入库人工、凭据零经手、写链前查先决、失败如实报）。

## 1. 小文件转换（ABB 级，秒级）

用户：「把 ABB.2CSA255908R9135.edz 转成 ads」

```
edz probe ABB.2CSA255908R9135.edz
edz convert ABB.2CSA255908R9135.edz -o ABB.ads
```

汇报：`materials:1, validation.valid:true, errors:0`，产物路径。诊断里若有 FEATURE_APPROX/NAME_OVERRIDE 如实列出。

## 2. 大文件转换（西门子 276 部件，1GB 解包）

用户：「这个西门子断路器库转一下，文件很大」

```
edz probe 西门子5SY小型断路器_3D大学.edz     # 报 parts/assets/预算判定
edz convert 西门子5SY小型断路器_3D大学.edz -o sie.ads
```

- 大文件照转（native 2GB，无 WASM 顶）——不要劝用户换小文件。
- 转换可能数分钟（debug 档更慢）；MCP 调用设长超时。
- 汇报材料数（276）、校验结果、ads 字节数。超 2GB 解包 → `input.tooLarge`，报实际大小，不硬转。

## 3. 转换并导入（全链，入库人工）

用户：「转换并导入我的 eleace 私库」

```
edz bridge status                          # 一次拿 P2-P6 快照
# bridge.down → 起 serve（后台）：
edz bridge serve --daemon                  # 后台守护无窗口；或双击 scripts\bridge.bat
# ext.offline → 指引开浏览器/启用扩展，等 ≤30s alarms 自愈再查
# 未登录 → 提醒用户登录，停，绝不代登录
# 无 design 页 → 指引打开 https://www.eleace.cn/design 进项目编辑器
edz import file.edz --wait                 # 或已转好的 file.ads
```

返回 `modalFound:true, materialCount:N` → **必须说**：「弹窗已开，N 个材料待确认，请去浏览器勾选并人工点确定」。
之后若收到 `import.confirmed` 事件 → 汇报「已入库 N 个」（serverData 为准）。
**绝不**替用户点确定、绝不绕过弹窗调写接口。

## 4. 只读查询（L1 免确认）

用户：「我私库有哪些符号库？」

```
edz bridge send readContext --args '{"key":"symbolLibraries"}' --wait
```

key 白名单：loginInfo / organizations / folderTree / recentProjects / symbolLibraries / pageTypes / materials。
materials 翻页：`{"key":"materials","body":{"pageIndex":2,"pageSize":50}}`。
未登录 → `eleace.loggedOut`，提醒登录。无 design 页 → `design.notOpen`，指引开页。

## 5. 断连自愈

现象：`bridge status` 报 ext.offline，但浏览器开着。

```
edz doctor --json
```

按 checks 汇报：D4 扩展 ws（MV3 休眠？alarms 每 24s 自愈）、D5 Origin 校验、D8 能力。
`--fix` 只拉起 serve/清临时文件；开浏览器/登录/重载扩展永远指引用户自己做。
扩展侧零配对：serve 重启换端口后，扩展最迟一轮重连周期自动跟上，无需任何操作。

## 6. 校验产物

用户：「这个 ads 能不能导？」

```
edz validate file.ads
```

`valid:true` → 可导。`valid:false` → 展示 errors/warnings 让用户裁决，不擅自导入。

## 7. MCP 宿主（WorkBuddy 等）

配 `edz mcp`（stdio）后，上述命令对应 tools（11 个）：
edz_info / **edz_skills** / edz_probe / edz_convert / edz_validate / edz_doctor / edz_bridge_status / edz_bridge_serve / edz_import / **edz_audit** / edz_read_context。
tool 返回即 CLI JSON；`isError:true` 读 error.code 走 core §3 处置表。
`edz_bridge_serve` 是 detached 拉起，返回 pid 即成功，不阻塞。
`edz_audit {tail:N}` 查本地留痕对账（含用户取消/入库确认的 import.confirmed 事件）；汇报须引用真实结果。

## 8. 第一次接触本技能 / 拿不准命令面

用户：「帮我把这个部件库导进 eleace」（agent 首次执行，或不确定当前命令面）

```
edz skills get core            # 先取与本机 exe 同版本的规矩与工作流，别凭记忆猜
edz info                       # 记 version/protocol/skills.bundle
edz doctor --json              # 环境体检，按 checks 汇报
```

- MCP 宿主等价：`edz_skills {name:"core"}`。
- `info.skills.bundle` 与上次不同 → 指令更新过，**重读 core** 再动手。
- 要把技能装进宿主：`edz skills install`（缺省 `%USERPROFILE%\.workbuddy\skills\`）。
  已存在且用户改过 → 报 `skills.installFailed`，**征得用户同意**再加 `--force`，绝不静默覆盖。