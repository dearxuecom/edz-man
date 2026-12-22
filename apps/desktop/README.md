# EDZ Studio 0.3 · 本地部件浏览与导出

Windows x64 和 macOS 共用 Rust 原生界面。egui 负责表格、搜索和预览，OpenECraft 负责解析部件、图纸与网格。生成 ADS 复用 CLI 内嵌的映射器。无需安装浏览器组件、EPLAN、Node.js、外部 7-Zip 或 .NET。浏览与导出可离线完成。直接导入需要浏览器扩展和已登录的 Eleace 设计页。

## 查看和核对

- 窗口使用自绘标题栏，四周保留 1 个物理像素的边线。拖动空白处移动窗口，双击切换最大化，拖动边缘调整大小。
- 点击部件号列或部件信息中的双页图标即可复制完整部件号，包括厂商前缀。即使文字显示为省略号，复制的内容也完整。复制其他行不会切换当前预览或更改勾选。也可右击行、点击表格底部的 **复制部件号** 或按 Ctrl + C（Mac 用 ⌘ + C）。
- 点击 **EMA 源码** 查看当前部件的原始 XML。可切换文件，用 Ctrl + F 或 ⌘ + F 查找，右击复制原始行，或点 **复制全部**。只读预览按部件限制为 32 MiB，超长行只显示命中附近的片段，复制原始行和全文保留完整内容。按 Esc 返回图纸。
- 导出 ADS 和直接发送默认勾选 **关联已核对的设备窗口宏**。Eleace 会依据关联宏重建功能行。取消后，设备窗口宏单独保留，物料按原功能行导入。无可靠对应关系的视图不强制关联。

## 直接导入 Eleace

1. 从 [GitHub Releases](https://github.com/dearxuecom/edz-man/releases) 下载平台对应的 `edz-studio-*.zip` 并完整解压。Windows 双击 `edz-desktop.exe`，Mac 打开 `EDZ Studio.app`。无需启动 CLI。
2. 在 Chrome 打开 `chrome://extensions`，开启开发者模式，点 **加载已解压的扩展程序**，选择随包的 `extension` 目录。保留此目录。升级时请停用旧副本，避免不同扩展争用连接。
3. 登录 [Eleace 设计页](https://eleace.cn/design/)，在目标浏览器窗口中保持该页可见。桌面右上角会显示 **浏览器扩展已连接**。未连接时，在扩展侧栏点刷新。
4. 打开 EDZ，勾选部件，点 **导入 Eleace**。检查部件号列表和隐藏勾选数，再点 **发送到 Eleace**。应用把勾选项的全部变体合成一份 ADS，在内存中校验并发送。源 EDZ 和未选部件不会发给浏览器。
5. 在 Eleace 核对物料、图形和目标库。**只有你在浏览器弹窗中确认才会入库。** 超时或连接中断时，先检查浏览器中是否已有弹窗。也可点 **改为导出 ADS**，手动上传。

桌面启动时在 `127.0.0.1` 的 47632 至 47641 范围启动本机服务，退出时释放。已有 CLI 服务时会共用，退出桌面后原服务继续运行。浏览器连接校验扩展来源类型和协议版本，不校验具体扩展发布者。只启用可信扩展，可将鼠标停在导入窗口的连接状态上核对扩展来源。传输地址只能读取一次，有效期 90 秒。桌面显示弹窗结果，不会自动确认或重试。

## 离线浏览和手动导出

1. Windows 10 / 11 x64 解压后运行 `edz-desktop.exe`，可单独复制这个文件。macOS 11 及以上打开 `EDZ Studio.app`。界面需要兼容 OpenGL 的显卡驱动，三维模型需要 OpenGL 3.2 或相应的 OpenGL ES 3 支持。
2. 点 **打开 EDZ**，或将单个 EDZ 拖入窗口。也可运行 `edz-desktop.exe "D:\parts\ABB.edz"`。快捷键在 Windows 用 Ctrl，在 macOS 用 ⌘，按住该键和 O 打开文件。
3. 按 Ctrl + K 或 ⌘ + K 搜索部件号、型号、订货号、制造商、描述或包内文件路径。以空格分隔多个关键词。单击行或用上下键切换预览，用复选框或空格键勾选。表头全选和反选只改变筛选结果。勾选会跨筛选保留，请用 **仅看勾选** 核对。
4. 点缩略图切换产品图、EMA 变体、布局图、三维模型或内嵌图。双击预览放大，左右键换页，滚轮缩放，拖动平移图纸或旋转模型，按 Esc 关闭。**3D 模型** 用 OpenGL 绘制源网格。**3D 预览** 是 EMA 附带的静态图片。网格缺失或模型着色器不可用时，可查看已有位图。
5. 点 **导出勾选**，选择格式、合并或逐个导出、目标目录。默认生成一个 ADS 文件并校验。逐个导出按部件号命名，ADS 最多两个并行任务，EDZ 最多八个。同名文件自动编号。暂停和停止在读取、转换及保存的检查点生效，已保存的结果保留。
6. 在完成窗口核对文件、提示和错误。用 **打开输出目录** 查看结果。导入生产库前，先在测试库核对图形和接点。

| 结果 | 范围 | 默认校验 |
|---|---|---|
| ADS | 所选部件的全部变体，默认导出二维宏和扩展备注。三维预览仅供查看。 | 运行现有 ADS 校验器，回读压缩包，比较写入字节和物料号列表（含重复次数）。 |
| EDZ | 在当前源包内拆分或合并。重建清单，复制部件 XML 和引用文件，共享文件只写一次。 | 重新打开并核对部件、清单引用、额外条目、大小及每个条目的 CRC32。 |

## 试用建议

- 打开 ABB ACS510（21 个部件），搜索 `012A`。第一个变频器有产品图片、三张多线图和一张布局图。勾选后清空搜索，再勾选 `ACS-CP-D`。先合并成 ADS，再逐个导出 EDZ。重新打开两个新 EDZ，每个应只有一个部件。
- 打开 Siemens S7-1200 G2 通信模块包（仓库样本 F09），选 `6ES7241-1CA50-0XB0`，对比可旋转的 7,002 三角面模型和静态预览。导出两个部件时会看到多线图 B 和 C 的两条提示。对应变体缺少可供 ADS 生成功能行的符号图元。
- 从源码仓库的 `docs/ads-90/phase8-files.csv` 可查公开样本 F01、F09、F10、F13、F15 和 F17 的来源及 SHA-256。

核对 ACS510 时，选择 `ABB.ACS510-01-012A-4`。原包引用 `ACS550-01-012A-4.ema`，请先确认该系列共用图纸是否适用。A、B、C 多线图分别有 42、10、32 个接点。B 上方为 U1、V1、W1、PE，下方为 U2、V2、W2、PE、BRK+、BRK-。圆环在框内，线端在框边。在测试库检查物料 `ACS510-01-012A-4` 关联的 `ACS510-01-012A-4_窗口宏` 和 42 条功能行，核对两个 PE 的位置后再用于生产。

ADS 的 `materialNo` 取订货号，缺失时回退到部件编号。例如原部件 `ABB.ACS-CP-D` 的品牌缩写为 `ABB`，物料号为 `ACS-CP-D`。

## 支持范围

- `items/partxml` 是 EDZ 里存放部件 XML 的目录。桌面版会跳过目录标记，并识别相对路径中的 `./` 和重复分隔符。ABB 等部件包有时在主 XML 中注明制造商，清单的 `partxml` 条目写成 `name="manufacturer" locator=""`。这是空占位，导出 EDZ 时保留原标记，不要求额外文件。
- 若清单给出了文件名但包里找不到文件，可在 **包内文件** 查看缺失项，取消勾选受影响的部件后导出其余完整部件。绝对路径、`..`、盘符和规范化后重名的文件仍会被拒绝。
- 读取未加密的 7z EDZ，要求 UTF-8 的 `manifest.xml` 及每个部件独立的主 XML。原包只读。索引读取清单和部件 XML，不把整包解压到磁盘。固实压缩块可能仍需顺序解码前面的数据。表格仅渲染可见行。
- 按清单中的归属和完整路径关联资源。缺少引用文件、主 XML 归属不明确、路径不安全时拒绝导出相关结果。保留嵌套属性引用的定义及关联的端子和结构数据。未识别的共享定义按包保留。引用的其他部件不会自动勾选。无法保证源包以外的配件、符号库和外部文档可用。
- 索引最多 20 万个条目、展开合计 64 GiB、单文件 2 GiB、清单 32 MiB、主 XML 16 MiB。预览和 ADS 在内存中构造选区，资源上限 500 MiB，还受引擎的条目和资源预算限制。大批量 ADS 建议逐个或分批导出。EDZ 直接写入目标目录中的临时文件，完成后才发布结果。
- 图纸根据源文件可读的几何、文字和连接点绘制。动态字段和外部专有符号可能显示不全。ADS 校验通过只说明包结构符合校验器要求。导入结果仍需在目标测试库验证。

## 构建和打包

在仓库根目录使用 Rust stable。Windows 原生构建用 MSVC x64、Visual Studio C++ Build Tools 和 Windows SDK。macOS 安装 Xcode Command Line Tools。仓库中已有 ADS 转换器，只有改动映射器才需要重建内嵌产物。

```sh
cargo build --locked --profile desktop -p edz-desktop
cargo run --locked --profile desktop -p edz-desktop -- /path/to/parts.edz
```

原生可执行文件位于 `target/desktop/`。发布使用独立的 `desktop` 配置，启用体积优化、thin LTO 和符号剥离。打包脚本需要 Node.js，在 `dist-release/` 输出带版本号的 ZIP，内含程序、使用说明和许可。

| 构建主机 | 命令 | 结果 |
|---|---|---|
| Windows x64 | `node apps/desktop/package.mjs` | 单 EXE，MSVC 静态运行库 |
| macOS | `node apps/desktop/package.mjs` | 当前 Node 架构的 .app |
| macOS | `rustup target add aarch64-apple-darwin x86_64-apple-darwin` 后运行 `node apps/desktop/package.mjs --universal` | Apple Silicon 和 Intel 通用 .app |
| Linux | 安装 MinGW-w64、bsdtar 和 `x86_64-pc-windows-gnu` Rust 目标后执行 `node apps/desktop/package.mjs --gnu` | Windows x64 单 EXE |

未配置 Developer ID 时，Mac 包使用 ad hoc 签名，未经公证。Windows 本地包未签名。中日韩部件数据优先使用系统字体。内嵌的 Studio SC 只覆盖界面所需字符，源自 Noto Sans CJK SC，许可见 `fonts/OFL.txt`。若新增界面汉字，可用 Python 和 fontTools 执行 `python3 apps/desktop/fonts/subset.py /path/to/NotoSansCJK-Regular.ttc` 更新子集。

## 本地回归

```sh
cargo test --locked -p edz-desktop -p edz-cli
cargo clippy --locked -p edz-desktop --tests --no-deps -- -D warnings
```

默认测试涵盖 5,000 部件合成包、原生界面键盘操作、无系统字体回退、资源与清单校验、取消、文件重名和 ADS 选区。真实样本额外测试要求目录内有 `ACS510.edz`、`F09.edz` 和 `F10.edz`。缺文件会报错。

```sh
export EDZ_STUDIO_SAMPLES=/path/to/samples
cargo test --locked -p edz-desktop -- --include-ignored --nocapture
```

PowerShell 下先执行 `$env:EDZ_STUDIO_SAMPLES = "D:\samples"`，再运行同一条测试命令。

| 样本 | 部件 | 首个部件预览页数 | 重点检查 |
|---|---:|---:|---|
| ABB ACS510 | 21 | 5 | 多线图 A 的 42 个接点，首尾部件合并为 ADS、合并与拆分 EDZ，回读校验 |
| Siemens F09 | 2 | 9 | 7,002 三角面和 EMA 静态预览 |
| Siemens F10 | 8 | 16 | 37,712 三角面和 EMA 静态预览 |

## 发布

`vX.Y.Z` 标签触发 [release 工作流](../../.github/workflows/release.yml)。手动运行只生成 Actions 附件。二进制产物只放在发行附件中。

1. `ext` 打包共用的 Chrome 扩展。`desktop` 和 `cli` 随后分开构建。桌面任务明确编译 Windows x64、Mac Apple Silicon 和 Mac Intel，Mac 两个目标合成通用应用。
2. `node apps/desktop/package.mjs --prebuilt --bundle-extension` 只打包本次构建的程序。Mac 另加 `--universal`。单独本地打包可省略 `--prebuilt` 让脚本自动构建。需先运行 `pnpm package:ext` 准备同版本扩展。
3. `node apps/desktop/smoke.mjs` 在目标系统解压桌面 ZIP，运行 `--smoke-test` 检查应用初始化和内嵌 ADS 校验器。Mac 另验签名和双架构。
4. `python3 scripts/verify-release.py artifacts vX.Y.Z` 核对五个 ZIP 的清单、CRC、架构、版本及扩展文件。全部通过后生成 `checksums.txt` 并发布 GitHub Release。

本地 UI 测试使用 Linux、软件 OpenGL 和 ACS510。桥接测试运行扩展构建出的后台脚本，模拟浏览器接口和 Eleace 导入弹窗。仍需在目标系统和真实测试库验证登录、图形及入库效果。
