# Phase 9 · EDZ function templates in ADS

[70 reviewed rows](phase9-rows.csv) · [76 files and sources](phase9-files.csv) · [OpenECraft model](openecraft.md) · [ADS proposals](ads-evolution.md) · [Phase 8](phase8.md)

All **2,054 effective function templates** from 23 original exports now have a corresponding ADS row or main box. The evidence supports 37 direct definition matches, 19 symbol-based representations and 14 conflicting source signals among the 70 previously unresolved rows. **The 14 Siemens signals need engineering review.** A match in the file establishes what the converter wrote. It cannot establish the physical grounding of a device.

## What changed in the files

| Source code | Count | Saved ADS value | How the converter decides |
|---|---:|---|---|
| `300/99/0` | 29 | `PLC 连接点，常规，可变` | Match the primary multiline object, plug, designation and signal. F05 and F19 contribute 27 single points. F18 supplies two repeated pairs, including `X8.6 X8.6`. |
| `201/1/6` and `202/1/6` | 8 | `IEC_SYS_Symbol/SOV` for seven NO contacts and `OOV` for one NC contact | The Pilz XML codes indicate delayed opening. Require the verified template and the corresponding consecutive x7/x8 or x5/x6 pair. No duration is inferred. |
| `1302/2/2`, `1302/2/3` and `1302/2/4` | 15 | `SPECIAL/DCP2` plus `featureDesc` | Match SPECIAL master 22 and both slot positions. Retain PE (10), N (3) or SH (2) in the function description. Preserve repeated labels, keep an empty end empty and never duplicate a single XML designation. |
| `700/99/1` | 4 | `SPECIAL/DC` with `featureDesc` set to `电压源,可变` | F69–F72 each have one pinless first template allowed as main and a unique SPECIAL master 0 with the same part reference. Mark the material row as main with `linkPointIndex: null`. DC is the box symbol. The role is in the description. |
| `300/2/4` and `300/3/4` | 14 | PLC card PE (2) or supply PE (12) with `linkPointDesc` set to `FE` | Both XML and the matching SPECIAL master 13 carry the PE code and the FE signal. Check all multiline views for a unique match. Preserve both and warn. |

For example, F06, part `SIE.6ES7217-1AG40-0XB0`, has `X10.3` at XML position 6. Multiline view 12, object `17/22846`, corroborates the code and signal. ADS row 3 keeps both. The other conflicts are in F10 (8), F11 (4) and F15 (1). FE denotes functional earth and PE denotes protective earth. A signal string alone never selects a PE leaf.

[OpenECraft](openecraft.md) supplies the part and macro association and the normalized function list. The adapter also retains the effective template attributes, including pinless rows. The mapper checks the original index, unique position, code and designation on numbered rows. Missing or conflicting evidence keeps the existing fallback or leaves the template unmatched. The vendored readers are unchanged.

We cross-checked the nine codes against the third-party [EplanPartBuilder definition table](https://github.com/zetajing/EplanPartBuilder/blob/363deaf62d7295b5700fd68b9a7478bf518f1b28/Data/FunctionDefinitions.json) (SHA-256 `b29a874a580abebe7e6ff3669285c17b3cdf058e219d38c09cfe4554e5f1532c`). This is a public reference, with no runtime dependency. The [ADS catalog](../../packages/ads-mapper/src/system-catalog.json) and [symbol table](../../packages/ads-mapper/src/symbol-number-data.ts) supply the destination names. Numeric catalog IDs stay out of material rows.

## Reading the counts

| Exclusive outcome | Phase 8 | Phase 9 |
|---|---:|---:|
| Material row with an unflagged target | 1,929 | 1,966 |
| Main box represented in a drawing | 55 | 55 |
| Native symbol with role in the description | 0 | 19 |
| Definition and signal require review | 0 | 14 |
| Approximate fallback | 66 | 0 |
| Unmatched | 4 | 0 |
| Total | 2,054 | 2,054 |

The original set contains 98 materials. Of the 2,054 templates, 1,999 are material rows. The other 55 have a main box in a drawing and must be counted only once. The previous 1,984 unflagged mappings are unchanged. In the file CSV, `verified_leaf_subset` is part of `candidate`. Excluding both description-based roles and conflicting signals gives **2,021/2,054 (98.4%)** unflagged candidates. Four files fall below 90% on that conservative measure, F01 (5/7), F15 (27/32), F17 (7/9) and F18 (42/47). F14 supplies no templates.

The saved rows account for all 2,079 supplied slots, including 53 plugs without numbers. All 399 schematic views, 90 panel views, 98 original photos, 24 nested properties and 803 language entries still matched. The [six-group target](README.md#what-counts-toward-90) remains open. No live importer or electrical verification was performed.

The optional `edzImport.templateRows` maps zero-based effective template indices to material-local row IDs starting at 1. `describedRowIds` identifies roles carried by `featureDesc`. `signalConflictRowIds` and `FEATURE_SIGNAL_CONFLICT` identify PE/FE conflicts. `approximateRowIds` continues to identify fallback guesses. The [row CSV](phase9-rows.csv) uses ` | ` to separate nonblank lines for display. EMA fields show the original semicolon-delimited strings, including empty ends. The eight contacts use terminal pairs from XML.

## Controls and regression checks

- All 76 ADS files reopened and passed local validation. There were 30 existing warnings about views without symbol graphs, 28 in originals and two in F73. All 181,480 SVG fragments passed the syntax check.
- The 53 controls are separate. The repacked F73 has 11 matching templates. The 49 simulators have no templates. F02 retains three approximations. D01 has five unmatched demo templates. D02 retains two unmatched voltage sources because its synthetic identities lack matching macro ownership.
- Native CLI and WASM feature rows and template links agreed for F05, F08, F10, F18 and F69. With macros and remarks disabled, the affected F06, F18 and F69 rows still matched. F06 then carries an additional PLCC material row in place of its drawn main box.
- ACS510 retained 798 material rows, 19 main boxes, 57 schematic views and 1,596 unique occurrence links, including the 76 repeated PE cases.
- Eight altered copies failed the independent check. The changes were a wrong role, modified FE signal, wrong contact symbol, missing source row, wrong plug, duplicate row ID, missing quality flag and cleared main flag.

## Reproduce locally

Use the [coverage prerequisites](phase4.md#reproduce-locally). Save copies named by the CSV IDs in `.scratch/inputs`. Verify the input hashes and use a fresh output directory. These Bash commands run the strict comparison on the original exports.

```bash
pnpm build:mapper
pnpm test:mapper
originals=(.scratch/inputs/F{00,01,{03..19},{69..72}}.edz)
node scripts/e2e/edz-coverage.mjs .scratch/phase9-ads "${originals[@]}"
python3 scripts/e2e/edz-coverage.py --check-catalog --check-functions \
  .scratch/phase9-ads "${originals[@]}" > .scratch/phase9-results.jsonl
python3 scripts/e2e/ads-svg-verify.py .scratch/phase9-ads/*.ads
```

The independent reader reopens the EDZ, locates the referenced macros and reads O17, ESymLib and P11 directly. It uses template links to locate rows and checks actual ADS fields. `--check-functions` rejects missing or approximate functions, missing slots and mismatched quality flags. Use `--check-catalog` alone for controls with intentional gaps.
