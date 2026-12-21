# Archived Eleace PLC test downloads · v11

This earlier test kit is independent of the [EDZ → ADS conversion workflow](../../docs/ads-90/roadmap.md). Its sample filenames and test IDs match the published ZIPs.

Use desktop Chrome and an Eleace test library. The ZIPs are ready to use without EPLAN, Rust, Node.js or a local server. Start with the extension to test native addresses and wiring. Use the Siemens samples separately to check box and terminal coverage.

## Local folders

Extract the [Chrome extension ZIP](Eleace-PLC-check.zip?raw=true) into `extension/` and the [Siemens ZIP](PLC-v11-samples.zip?raw=true) into `samples/`. Create an empty `results/` folder for your own downloads.

```text
EDZ-ADS-PLC-v11/
  extension/     manifest.json, panel.html, panel.js, EDOX-PLC-QA.ema, README.txt
  samples/       3 ADS files, 2 address templates, PLC-v11-audit.xlsx
  results/       EDOX-QA-<id>.ads, EDOX-QA-<id>.json, screenshots
```

**Optional command-line setup** · If you cloned `main`, both ZIPs are already in `downloads/plc-v11/`. Open a terminal in that folder or in the folder containing both downloaded ZIPs. Use a fresh destination for the first run. Reuse the extracted folders for later tests.

Windows PowerShell

```powershell
$out = Join-Path $HOME 'EDZ-ADS-PLC-v11'
New-Item -ItemType Directory -Path $out -ErrorAction Stop
Expand-Archive -LiteralPath .\Eleace-PLC-check.zip -DestinationPath "$out\extension"
Expand-Archive -LiteralPath .\PLC-v11-samples.zip -DestinationPath "$out\samples"
New-Item -ItemType Directory -Path "$out\results"
Get-Item "$out\extension\manifest.json"
```

macOS or Linux

```sh
out="$HOME/EDZ-ADS-PLC-v11"
mkdir "$out" &&
  unzip -q Eleace-PLC-check.zip -d "$out/extension" &&
  unzip -q PLC-v11-samples.zip -d "$out/samples" &&
  mkdir "$out/results" &&
  ls "$out/extension/manifest.json"
```

## Test native addresses, boxes and wiring

1. In `chrome://extensions`, enable **Developer mode** and select **Load unpacked**. Choose `extension/` with `manifest.json` directly inside.
2. Sign in to [Eleace Design Center](https://www.eleace.cn/design/) and select a **test library**. Keep this tab open throughout the test.
3. Open the extension and click **读取并生成**. It reads the site's PLC property definition and pin models. Record the new `EDOX-QA-` ID and click **下载 ADS** before opening the import dialog. Keep the ADS in `results/`.
4. Click **打开弹窗**. Check the destination and test ID. Confirming manually saves a material and window macro in that library. Cancel any overwrite prompt.
5. Once Eleace has saved the import, reopen the extension on the **same tab** and click **回读测试宏**. Generating again creates a new ID. Click **下载核对结果** and place the JSON beside the ADS with the same ID. A successful server check requires both `"stage": "readback"` and `"readbackVerified": true`.
6. Open that window macro in the editor and check the following items. Use a copy for the movement test.

| Check | Expected result |
|---|---|
| Multi-line A | Two 24 × 16 mm PLC boxes |
| Native addresses | The **PLC 地址** property shows `%Q0.3` at X1.2 (DQ) and `%I4.0` at X2.1 (DI) |
| Wiring | One electrical connection from X1.2 to X2.1. Move a box, check that the wire stays attached, then undo |
| Single-line A | A third PLC box with the X3 network port |
| Both views combined | 3 boxes, 5 terminals, 2 native addresses and 1 wire |

If readback fails, save the JSON and check the test ID, library and permissions before retrying. A failed lookup alone does not establish whether Eleace saved the import. The test material and macro remain in the library until you remove them.

## ADS samples

Import one file at a time into a test library. Compare totals across all macro views and variants in each file. The separate baseline is available below as an individual download.

| ADS file | PLC boxes | Visible terminals |
|---|---:|---:|
| [S7-1200 CPU](S7-1200-PLC-v11.ads?raw=true) | 5 | 91 |
| [SINAMICS](SINAMICS-v11.ads?raw=true) | 4 | 72 |
| [S7-1200 G2](S7-1200-G2-v11.ads?raw=true) | 3 | 24 |
| [Separate EDOX baseline](EDOX-BASE-CC95F01E.ads?raw=true) | 3 | 5 |

The Siemens samples contain no project addresses or wires. The separate baseline stores addresses as function text and has no wire. Only the extension-generated test exercises native addresses and wiring. Counts come from local ADS checks. Live Eleace import remains unverified.

[SHA-256 checksums](SHA256SUMS) · [Extension source and test macro](../../scripts/eleace-plc-check/)
