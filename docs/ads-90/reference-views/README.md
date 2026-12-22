# EDZ → ADS review of the 23 files below 90%

[Excel workbook](EDZ-ADS-23-review.xlsx?raw=true) · [23 files before and after](coverage-threshold.csv) · [77 drawings](coverage-drawings.csv) · [27 templates](coverage-functions.csv) · [AC and DC tests](coverage-modes.csv) · [497 files](coverage-files.csv) · [Group totals](coverage-groups.csv) · [ADS proposals](../ads-evolution.md)

**475 of 497 files pass the strict check (95.57%).** HIR.943874001 moved from three to four native function candidates. Of the 22 files still below 90%, 20 fall short on views alone. Two GRS1042 AT2 models also have four dual-rated contacts each. These results apply to local ADS 1.0 output. Eleace import and re-export remain unverified.

| Check | [Previous](../pinless-review/README.md) | Current |
|---|---:|---:|
| Original EDZ exports passing strict checks | 20 / 23 | 20 / 23 |
| Hirschmann files passing strict checks | 454 / 474 | 455 / 474 |
| Strict passes across both sets | 474 / 497 | 475 / 497 |
| Passes including complete illustrations | 494 / 497 | 495 / 497 |
| Native function candidates including boxes | 6,545 / 6,572 | 6,546 / 6,572 |
| Function templates requiring a decision | 27 | 26 |
| Schematic views with symbols plus original panel layouts | 1,239 / 1,316 | 1,239 / 1,316 |
| Pinless drawings also available through the material layout | 0 / 77 | 77 / 77 |

Every applicable group still needs at least 90% in each file. The 474 Hirschmann files come from [one manufacturer catalog](../phase11.md#which-files-were-tested). The overall fraction measures this sample mix. The two supply scenarios are outside the score.

## How to find a reference drawing

1. Find the EDZ file, part and source view in [the drawing table](coverage-drawings.csv). The source column gives the EPLAN function type and zero-based variant. For instance, `4/2` means Overview C.
2. Follow `material.layoutRefKey` to `resources.layouts`. The first entry A remains the mounting default. Use the letter in the table's `layout` column to locate a variant labeled `EDZ reference`. Treat its dimensions as diagram dimensions only. Use the original panels for cabinet mounting.
3. For the original insertion point and selection area use the independent window macro. HIR.943733102 keeps panels A and B, with Multi-line A and Overview A diagrams in C and D. HIR.943915301 has an Overview C whose description lists only A and B. The converter uses the verified PLC outline label and leaves the full source description on the window.

The [mapper](../../../packages/ads-mapper/src/ema-graphics.ts) recognizes rack layouts, backplanes and module sockets from the same EMA as the panel. It reserves every source panel letter, including empty variants. References require a complete group, a measured insertion point and a real default panel. The [verifier](../../../scripts/e2e/edz_native.py) checks all 5,171 vector children across the three copies, including text, orientation, styling and coordinates to 0.001 mm. It excludes these references when looking for original panels.

The 22 files contain 63 of the 77 drawings. The other 14 occur in four passing files. Across all 77, the source supplies 59 PLC outlines and 18 pure graphics with **zero electrical contacts**. A placed PLC box would require a base contact absent from the EDZ. These drawings receive no electrical credit. Resolving this limit requires a manufacturer view with actual contacts or explicit ADS support for a contactless view.

## What changed in the 27 templates

| Count | Evidence | Saved result |
|---:|---|---|
| 1 | M4-Power, `801/99/1` | The main row uses the unique catalog path `机械 → 箱柜系统`. The independent A-marked DC frame keeps all 12 member contacts and their three transfer groups. |
| 12 | Six `L/+` and `N/-` pairs on four GRS products | Each placed PLCCP now carries the material role and function text in attribute 3007. The default definition stays unspecified. An explicit mode can select L and N or + and − together. |
| 14 | Declared PE with an FE signal | The native definition preserves the PE declaration, 3004 retains FE and 3007 carries the warning on the exact multi-line contact. Verify grounding against the manufacturer's terminal diagram before use. |

The housing mapping is a **product-specific candidate**. The [resolver](../../../packages/ads-mapper/src/device-points.ts) requires matching German and English housing names, the same type in the chassis note, two owned panel views, the main frame, and separately verified L, N and PE groups with four contacts each. The [catalog](../../../packages/ads-mapper/src/system-catalog.json) has one enclosure systems leaf with ID 3621. The ADS row resolves by name. This is a broad mechanical category. A generic `801/99/1` without that evidence keeps the DC fallback.

## Supply selection for a known installation

Omit the option to preserve the manufacturer's dual rating. The following **test example** selects AC on X1 and DC on X2 for one material. It makes no recommendation for an actual installation. Save the array as `modes.json`.

```json
[
  {"materialNo":"GRS1042-AT2ZSHH00Z9HHSE3AMRXX.X","plug":"X1","mode":"AC"},
  {"materialNo":"GRS1042-AT2ZSHH00Z9HHSE3AMRXX.X","plug":"X2","mode":"DC"}
]
```

```bash
cargo build -p edz-cli
target/debug/edz convert .scratch/hir/HIR.GRS1042-AT2ZSHH00Z9HHSE3AMRXX.X.edz \
  --supply-modes modes.json -o .scratch/mixed.ads
```

The option enables macros. The TypeScript equivalent is `dualSupplyModes` in `MapOptions`. The converter requires a unique material and plug, a complete source pair on one view and agreement with any exported window contacts. Duplicate or unverified choices fail conversion. Untouched plugs keep both ratings. The original signal descriptions survive both modes. No option changes PE or FE. The offline web build keeps the default behavior.

## Reproduce the review

Run the [pinned corpus procedure](../coverage.md#reproduce-locally) through both XML checks. From the repository root, use fresh output directories.

```bash
node scripts/e2e/edz-coverage.mjs --check-without-remarks .scratch/ads \
  .scratch/hir/*.edz .scratch/orig/*.edz > .scratch/plain.jsonl
python3 scripts/e2e/edz-score.py --reference-views .scratch/reference-report \
  .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl
node scripts/e2e/edz-supply-verify.mjs .scratch/modes \
  .scratch/hir/HIR.GRS1030-16T9SM9Z9HHSE2SXX.X.edz \
  .scratch/hir/HIR.GRS1042-6T6ZSHH00Z9HHSE2A99XX.X.edz \
  .scratch/hir/HIR.GRS1042-AT2ZSHH{00,10}Z9HHSE3AMRXX.X.edz
python3 scripts/e2e/test_edz_coverage.py
node scripts/e2e/acs510-verify.mjs .scratch/orig/F00.edz
node scripts/e2e/plc-verify.mjs .scratch/ads/F{09,10,11,12,13}.ads
```

All 497 default outputs reopened with zero validation errors and 23 drawing warnings. Removing material remarks left the native data unchanged. Against the previous run, all 461 mounting variants, pictures and standalone symbols stayed identical. Of 842 material records, only the housing changed. All 394,631 SVG fragments parsed. The eight additional test packages verified 24 contact choices. The CLI also passed the mixed-mode test with remarks disabled and rejected duplicate choices without creating an output.

The local suites passed 450 mapper, 42 worker unit and XML, 14 CLI and 31 Python tests. Six CLI comparisons against WASM matched all materials. The geometry values differed by at most 0.000916 in stored units after excluding export times.
