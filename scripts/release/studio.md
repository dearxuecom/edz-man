## EDZ Studio

0.3.4 修复 ABB 等部件包中空制造商引用引起的 `items/partxml/` 报错，兼容更多 EDZ 目录写法。点击部件号旁的双页图标即可复制完整编号。窗口四周新增 1 像素边线。

下载 **edz-studio-windows-x64** 或 **edz-studio-macos-universal** 开头的 ZIP，完整解压后运行 `edz-desktop.exe` 或 `EDZ Studio.app`。桌面包已包含 Chrome 扩展。无需另装 CLI、EPLAN 或 WebView2。

1. 打开 EDZ，搜索并勾选部件，查看产品图、EMA 和可用的 3D 预览。
2. 点击 **导出勾选** 保存 ADS。也可拆分或合并 EDZ。
3. 直接导入时，在 `chrome://extensions` 开启开发者模式，加载随包的 `extension` 文件夹。登录 Eleace 并打开设计页，点击 **导入 Eleace** → **发送到 Eleace**。请在浏览器中检查并确认入库。

## 宏和接点

桌面可复制部件号、查看 EMA 原始 XML，预览内嵌图片和设备接点。导出及发送 ADS 时默认关联已核对的设备窗口宏。Eleace 会根据关联宏重建功能行。若需保留直接导入功能行的方式，请取消 **关联已核对的设备窗口宏**。CLI 默认导出宏，`--unlinked-device-macros` 可将设备窗口宏单独保留。

## Downloads

Choose the **edz-studio** ZIP for your platform. Extract it and open the EXE or Mac app. The Chrome extension is included. For manual ADS export you only need the app. The other ZIPs are standalone CLI and extension downloads. Use `checksums.txt` to verify SHA-256 hashes.

[Desktop guide](https://github.com/dearxuecom/edz-man/tree/main/apps/desktop)
