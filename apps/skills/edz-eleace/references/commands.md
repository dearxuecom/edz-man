# edz 命令面速查（protocol 1）

所有命令 stdout 一律 JSON：`{ok:true, data}` 或 `{ok:false, error:{code, message}, data?}`。
人读信息走 stderr。退出码：0 成功 / 1 业务失败 / 2 用法错 / 3 桥不可达 / 4 用户拒绝 / 5 先决条件不满足。

## 本地命令（只需 P1，不依赖桥）

| 命令 | 作用 | 关键输出 |
|---|---|---|
| `edz info` | 版本/能力/protocol/mapper sha256/限额 | `version, protocol, mapper.sha256, limits` |
| `edz probe <file.edz>` | 容器/部件数/预算判定（元数据档，不内联资产，秒级） | `parts, expandedBytes, wasmProfileOk, nativeProfileOk` |
| `edz extract <file.edz> [-o out.json]` | 完整提取中间模型（native 档 2GB） | `parts, assets, expandedBytes` |
| `edz convert <file.edz> [-o out.ads] [--macros] [--name-wins] [--no-remark]` | 完整转换（内嵌 QuickJS mapper，与扩展同源 dist） | `output, adsBytes, materials, validation, diagnostics, report` |
| `edz validate <file.ads>` | ADS 结构校验（内嵌同源 zod schema） | `validation:{valid, errors, warnings}` |

- convert 校验不过：产物仍落盘供诊断，但 exit 1 `validation.failed`（与 mapper 语义一致，交调用方裁决）。
- probe 预判超 native 2GB → 不硬转，报 `input.tooLarge`。

## 桥命令（M2）

| 命令 | 作用 |
|---|---|
| `edz bridge serve [--daemon] [--port 47632]` | 起桥接服务。`--daemon` 后台守护（无窗口、detached、幂等，日志 `%LOCALAPPDATA%\edz\serve.log`）；缺省前台。占用自动顺延 47632-47641，实际端口写 `%LOCALAPPDATA%\edz\bridge.json` |
| `edz bridge status` | P2-P6 快照：`{bridge:{ok,port}, ext:{ok,hello,lastSeenSecs}}` |
| `edz bridge send <cmd> [--args JSON] [--wait]` | 向扩展发命令。白名单：`getStatus / importAds / readContext` |
| `edz import <file.edz\|.ads> [--wait]` | 编排：convert（若 edz）→ 临时 http 端点 → importAds 开弹窗 |
| `edz doctor [--json] [--fix]` | D1-D10 全链体检。`--fix` 只修 serve/临时文件 |
| `edz mcp` | stdio MCP server（tools 见 SKILL.md §6） |

### getStatus 返回
```json
{ "ext": {"version":"0.1.0"},
  "designTab": {"id":123,"url":"https://www.eleace.cn/design/...","visible":true},
  "capabilities": {"aicmd":true,"commands":[...],"globals":[...],"bundle":"index.<hash>.js","partial":false},
  "login": {"ok":true,"hasToken":true,"organizationId":1299,"userName":"..."} }
```

### readContext 白名单 key
`loginInfo / organizations / folderTree / recentProjects / symbolLibraries / pageTypes / materials`
materials 分页：`--args '{"key":"materials","body":{"pageIndex":1,"pageSize":50}}'`

### import 返回
```json
{ "import": {"materialCount":276,"sourceFormat":"ea-part-ads","modalFound":true,"href":"..."},
  "reminder": "弹窗已开：请去浏览器勾选并人工点确定（入库永远人工）" }
```

## 事件（扩展 → CLI → agent）

| 事件 | 含义 |
|---|---|
| `import.result` | 弹窗开成功/失败 + materialCount（M2） |
| `import.confirmed` | 用户点确定后服务端入库结果（M4，被动观察，不代点） |
| `login.changed` / `tab.visible` | 登录态/可见页变化（预留） |

## 错误码全表

| code | 层 | 补救 |
|---|---|---|
| `cli.missing` | P1 | 下载/解压 exe，加 PATH |
| `bridge.down` | P2 | 拉起 `edz bridge serve --daemon` |
| `bridge.portExhausted` | P2 | 47632-47641 全占，doctor 报占用 PID |
| `ext.offline` | P3 | 开浏览器/启用扩展；alarms 自愈 ≤30s |
| `eleace.loggedOut` | P4 | 提醒用户登录，绝不代登录 |
| `eleace.probeFailed` | P4 | 探针异常，报告用户稍后重试 |
| `design.notOpen` / `design.notReady` | P5 | 打开/等待 design 页 |
| `cap.missing` | P6 | 报告缺失能力 + bundle 版本，降级 |
| `cmd.notWhitelisted` | 白名单 | 不绕过，报告用户 |
| `validation.failed` | 产物 | 展示诊断让用户裁决 |
| `input.tooLarge` | ①跳 | 报实际大小与 2GB 上限 |
| `payload.badB64` / `bridge.payloadFailed` | ②跳 | 重试一次；仍失败报告 |
| `auth.failed` | 握手 | Origin/角色校验失败：重载扩展；确认 serve 是 edz 而非他进程占端口 |
| `protocol.mismatch` | 握手 | CLI 与扩展协议版本不一致：更新旧的一侧 |