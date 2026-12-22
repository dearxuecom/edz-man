# EDZ Studio · Windows 部件浏览与导出

适用于 Windows 10 / 11 x64。需要 Microsoft Edge WebView2 Runtime。程序在本机读取 EDZ，使用仓库中的 OpenECraft、edz-worker 和 CLI 的内嵌 ADS 转换器。运行时无需安装 EPLAN、Node.js、外部 7-Zip 或 .NET。

## 第一次使用

1. 解压整个 ZIP，双击 `edz-desktop.exe`。若 ZIP 内有 `WebView2Loader.dll`，请与程序放在同一目录。该 DLL 需要配合系统 WebView2 运行时使用。
2. 点 **打开 EDZ**（Ctrl + O），或拖入一个 EDZ 文件。也可以在命令行运行 `edz-desktop.exe "D:\parts\ABB.edz"`。
3. 按 Ctrl + K 搜索部件号、型号、订货号、制造商、描述或包内文件路径。以空格分隔多个关键词。单击行预览，复选框控制导出。表头全选和反选只改变筛选结果。勾选会跨筛选保留，请用 **仅看勾选** 核对。
4. 点缩略图切换产品图、EMA 变体、布局图、三维模型或内嵌图。双击预览放大，左右键换页，滚轮缩放，拖动平移图纸或旋转模型，按 Esc 关闭。**3D 模型** 使用源网格和 WebGL 2。**3D 预览** 是 EMA 附带的静态图片。网格缺失或 WebGL 2 不可用时，可查看已有位图。
5. 点 **导出勾选**，选择格式、合并或逐个导出、目标目录。默认生成一个 ADS 文件并校验。逐个导出按部件号命名，ADS 最多两个并行任务，EDZ 最多八个。同名文件自动编号。暂停和停止在读取、转换及保存的检查点生效，已保存的结果保留。
6. 在完成窗口核对文件、提示和错误。用 **打开输出目录** 查看结果。导入生产库前，先在测试库核对图形和接点。

| 结果 | 范围 | 默认校验 |
|---|---|---|
| ADS | 所选部件的全部变体，按 CLI 的 `--macros --remark` 设置映射。三维预览仅供查看。 | 运行现有 ADS 校验器，回读压缩包，比较写入字节和物料号列表（含重复次数）。 |
| EDZ | 在当前源包内拆分或合并。重建清单，复制部件 XML 和引用文件，共享文件只写一次。 | 重新打开并核对部件、清单引用、额外条目、大小及每个条目的 CRC32。 |

## 试用建议

- 打开 ABB ACS510（21 个部件），搜索 `012A`。第一个变频器有产品图片、三张多线图和一张布局图。勾选后清空搜索，再勾选 `ACS-CP-D`。先合并成 ADS，再逐个导出 EDZ。重新打开两个新 EDZ，每个应只有一个部件。
- 打开 Siemens S7-1200 G2 通信模块包（仓库样本 F09），选 `6ES7241-1CA50-0XB0`，对比可旋转的 7,002 三角面模型和静态预览。导出两个部件时会看到多线图 B 和 C 的两条提示。对应变体缺少可供 ADS 生成功能行的符号图元。
- 从源码仓库的 `docs/ads-90/phase8-files.csv` 可查公开样本 F01、F09、F10、F13、F15 和 F17 的来源及 SHA-256。

ADS 的 `materialNo` 取订货号，缺失时回退到部件编号。例如原部件 `ABB.ACS-CP-D` 的品牌缩写为 `ABB`，物料号为 `ACS-CP-D`。

## 支持范围

- 读取未加密的 7z EDZ，要求 UTF-8 的 `manifest.xml` 及每个部件独立的主 XML。原包只读。索引读取清单和部件 XML，不把整包解压到磁盘。固实压缩块可能仍需顺序解码前面的数据。表格仅渲染可见行。
- 按清单中的归属和完整路径关联资源。缺少引用文件、主 XML 归属不明确、路径不安全时拒绝导出相关结果。保留嵌套属性引用的定义及关联的端子和结构数据。未识别的共享定义按包保留。引用的其他部件不会自动勾选。无法保证源包以外的配件、符号库和外部文档可用。
- 索引最多 20 万个条目、展开合计 64 GiB、单文件 2 GiB、清单 32 MiB、主 XML 16 MiB。预览和 ADS 在内存中构造选区，资源上限 500 MiB，还受引擎的条目和资源预算限制。大批量 ADS 建议逐个或分批导出。EDZ 直接写入目标目录中的临时文件，完成后才发布结果。
- 图纸根据源文件可读的几何、文字和连接点绘制。动态字段和外部专有符号可能显示不全。ADS 校验通过只说明包结构符合校验器要求。尚需在 Windows 原生窗口及目标 EPLAN / Eleace 测试库验证。

## 开发与回归

从仓库根目录执行。Windows 原生构建使用 Rust stable MSVC x64、Visual Studio C++ Build Tools、Windows SDK 和可供 bindgen 使用的 LLVM/libclang。使用仓库已提交的内嵌转换器即可构建。修改转换器后先按根目录指南重建内嵌产物。

```powershell
cargo test --locked -p edz-desktop -p edz-cli
cargo build --locked --release -p edz-desktop
.\target\release\edz-desktop.exe
```

安装 Node.js 后，`node apps/desktop/package.mjs` 生成 `dist-release/EDZ-Studio-Windows-x64.zip`。配置好 x86_64-pc-windows-gnu、MinGW-w64 和 bsdtar 后可在 Linux 用 `node apps/desktop/package.mjs --gnu` 交叉构建并打包。

Linux 下 `--stdio` 是无窗口集成测试入口。安装 Python Playwright 和 Chromium，准备本地样本后执行下列命令。已有 Chromium 可设置 `CHROMIUM` 环境变量指向可执行文件。

```sh
cargo build --locked -p edz-desktop
python3 apps/desktop/tests/browser.py /path/to/ACS510.edz
python3 apps/desktop/tests/browser.py /path/to/F09.edz --model
```

浏览器测试只替换文件及目录对话框和消息传输，界面发送真实指令给 Rust 引擎。测试包括筛选、跨行勾选、图形切换、放大、三维旋转与内嵌图片、合并 ADS 和逐个 EDZ。原生拖放、WebView2 和 Windows 文件对话框需要在 Windows 上另行验证。
