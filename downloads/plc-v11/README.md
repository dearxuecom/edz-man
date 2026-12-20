# Eleace PLC test downloads · v11

Download the [Chrome test extension](Eleace-PLC-check.zip?raw=true) and extract it. In `chrome://extensions`, enable Developer mode and select **Load unpacked**. Choose the folder containing `manifest.json`.

1. Sign in to [Eleace Design Center](https://www.eleace.cn/design/) and select a test library.
2. Open the extension and click **读取并生成**. It uses the site's PLC property definition and pin models to build a test ADS with a unique ID. Download it before closing the popup if you want a copy.
3. Click **打开弹窗**. Confirm the destination and test ID before you approve the import. Cancel any overwrite prompt.
4. After saving, reopen the extension on the same tab and click **回读测试宏**. Check for three boxes, two native PLC addresses and one wire between X1.2 (`%Q0.3`) and X2.1 (`%I4.0`). Verify editing and wire movement separately in the editor.

## ADS samples

[Download the Siemens sample ZIP](PLC-v11-samples.zip?raw=true) for the three Siemens ADS files, two blank address templates and the audit workbook. To test a single file, download it below.

| ADS file | PLC boxes | Visible terminals |
|---|---:|---:|
| [S7-1200 CPU](S7-1200-PLC-v11.ads?raw=true) | 5 | 91 |
| [SINAMICS](SINAMICS-v11.ads?raw=true) | 4 | 72 |
| [S7-1200 G2](S7-1200-G2-v11.ads?raw=true) | 3 | 24 |
| [Separate EDOX baseline](EDOX-BASE-CC95F01E.ads?raw=true) | 3 | 5 |

The Siemens samples contain no project addresses or wires. The separate baseline stores addresses as function text and has no wire. Only the extension-generated test exercises native addresses and wiring. Counts come from local ADS checks. Live Eleace import remains unverified.

[SHA-256 checksums](SHA256SUMS) · [Extension source and test macro](../../scripts/eleace-plc-check/)
