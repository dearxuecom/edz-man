# Phase 10 · Function roles, earth signals and assembly evidence

[19 function rows](phase10-functions.csv) · [14 earth checks](phase10-earth.csv) · [76 input files](phase10-files.csv) · [ADS evolution](ads-evolution.md) · [Phase 9](phase9.md)

The reopened ADS files contain **33 of 33 expected structured records**. Nineteen describe functions with no matching dedicated leaf in the checked ADS catalog. Fourteen record conflicts between the source PE definition and FE signal. A Siemens pin table confirms one FE label. Ten pin tables identify ground only. Three models still need a pin table.

The 23 original EDZ exports have 98 materials, 2,054 effective templates and 2,079 supplied slots. **None of the 23 contains sibling part variants or assembly quantities.** The variant and quantity results below come from controls. The manufacturer test for those two cases remains open.

## What changed in the converter

The [OpenECraft integration](openecraft.md) resolves the part and its drawings. The [mapper](../../packages/ads-mapper/src/device-points.ts) checks the effective template and requires a unique matching O17 object. The default ADS file adds `otherAttributes.edzImport.functionDetails`. Each entry carries the EDZ definition code, zero-based template index, material-local ADS row ID, multiline variant ID and object reference. The [exported types](../../packages/ads-mapper/src/report.ts) let a consumer read the fields without parsing a translated label.

| EDZ code | Count | Standard ADS 1.0 representation | Added structured meaning |
|---|---:|---|---|
| `1302/2/2` | 10 | SPECIAL/DCP2 and PE description | `devicePoint`, role PE, two slots |
| `1302/2/3` | 3 | SPECIAL/DCP2 and N description | `devicePoint`, role N, two slots |
| `1302/2/4` | 2 | SPECIAL/DCP2 and SH description | `devicePoint`, role SH, two slots |
| `700/99/1` | 4 | SPECIAL/DC main row with a voltage-source description, null pin | `voltageSource`, variable connection count, no designations |
| `300/2/4` or `300/3/4` | 14 | PLC power PE definition, FE signal and a visible review warning | `plcPower`, `declaredRole: PE`, `signal: FE`, `reviewRequired: true` |

For example, F04 supplies an explicit empty end. Its ADS extension contains the following entry.

```json
{
  "templateIndex": 1,
  "rowId": 1,
  "code": "1302/2/2",
  "multiline": { "variantId": 0, "object": "17/98192" },
  "kind": "devicePoint",
  "role": "PE",
  "connectionCount": 2,
  "designations": ["PE", null]
}
```

F15 supplies a single `["PE"]` for two slots. F01 supplies `["PE", "PE"]`. The converter preserves each distinction. A missing terminal number never becomes a fabricated pin. Disabling remarks omits the structured data. The symbol and native function description remain, including the new PE/FE warning.

The local [catalog](../../packages/ads-mapper/src/system-catalog.json) has individual PE, N and SH definitions, a generic two-ended symbol and a voltage-source category. It lacks unique leaves for the four combinations above. `resources.features` lists names and paths. It cannot install new definitions in Eleace. All 76 files retain the same feature resources as Phase 9. The conservative count stays at **2,021/2,054 (98.4%)** unflagged function candidates. Overall six-group coverage and live Eleace behavior remain unverified.

## Siemens evidence

The [per-device CSV](phase10-earth.csv) lists every part, plug, pin, source position, ADS row, O17 and manual page. The EDZ XML and the corresponding multiline macro agree on both PE and FE in all 14 cases. They belong to the same package and count as one source. The manual check was performed separately.

| Devices | What the publication says | Decision |
|---|---|---|
| F06, CPU 1217C `6ES7217-1AG40-0XB0` | Table A-105, page 1430, explicitly lists Functional Earth at X10 pin 3. | FE label confirmed. Keep the PE code discrepancy visible. |
| F10 and F11, ten 1212C/1212FC/1214C/1214FC variants | The article and terminal tables pair each CPU with X80 pin 2 marked GND. Section 3.7 discusses Functional Earth on pages 43–44. | Ground is confirmed. GND alone does not resolve PE versus FE. |
| F10, CPU 1216 and CPU 1217, plus F15, CSM 1277 | The supplied G2 selection catalog identifies the exact order numbers on pages 16, 17 and 39. These models are absent from the reviewed G2 pin tables. | Product identity only. Keep all three open. |

The manual comparisons are audit evidence. The runtime contains no manufacturer lookup table and makes no wiring decision. All 14 warnings remain because the declarations in the input conflict.

### Reproducible sources

- Siemens [S7-1200 Programmable controller, V4.3.0, 02/2019](https://github.com/alirezasoroushe/industrial-rag-assistant/blob/2d4128c7bde39594ac402fcff173ea1aa0eea05c/data/s71200_manual.pdf), A5E02486680-AM. SHA-256 `4c604ea82ceaa8cb41a51da5955e247d098aefa791972a641088e36f0e4b295b`.
- Siemens [S7-1200 G2 Programmable Logic Controller, V1.0.1, 04/2025](https://github.com/jefersonbraun-projects/automacao-mqtt-aviario-tagoio-siemens-s7-1200/blob/f323f22ddbac14bf37aa9b54dcf159dece052816/docs/manuais-e-datasheets/S71200_G2_system_manual_en-US_en-US.pdf), A5E52923928-AB. SHA-256 `2a591d13af40fc96becb4bcd9c09964d0a6c9dfd90160dcee6b2a1607bca39e9`.
- Both PDFs are Siemens publications hosted in third-party repositories. Direct Siemens downloads were unavailable. The selection catalog `S7-1200-G2中文选型样本.pdf` was extracted from F10, F11 and F15 with identical SHA-256 `0f9048419167badfb3039d182a4a2494bd41b541b3efad00069fb815700018f3`. It is part of the original EDZ evidence.

## Variants and quantities

The public search included GitHub repositories, EPLAN project archives, release listings and issue discussions. No accessible additional original EDZ with the required source records was found. A project archive, a database, multiple different part numbers or multiple drawing views cannot establish that one part has multiple variants.

| Set | Parts with distinct sibling IDs | Sibling records | Component rows | Explicit quantities verified |
|---|---:|---:|---:|---:|
| 23 original EDZ files | 0 | 0 | 0 | No examples |
| D01, public demo XML in an EDZ wrapper | 1 | 2 | 0 | No examples |
| D02, derived assembly fixture | 2 | 4 | 9 | 8/8 |

D02 preserves six local targets and three external or ambiguous targets. All eight quantity strings match the source and specification, including zero and `1,50`. The ninth position remains unspecified. The [Phase 8 report](phase8.md) documents the control provenance. A quantity is per component occurrence. A packaging quantity on the material has a different meaning.

## Verification and reproduction

All 76 files passed local validation. The previous 30 warnings about views without symbol graphs remain. The independent check matched 399 schematic views, 90 panel views, 98 photos and all 803 language entries in the original set. All 181,480 SVG fragments across the full run passed syntax checks. The CLI and WASM matched on F06, F15, F18, F69, D01 and D02. All 12 affected rows in that subset kept their standard fields with remarks and macros disabled.

Use the [prerequisites](phase4.md#reproduce-locally) and the [file inventory](phase10-files.csv). Give local copies their IDs and use new output directories. The first command set checks the original inputs only.

```bash
pnpm build:mapper
pnpm test:mapper
originals=(.scratch/inputs/F{00,01,{03..19},{69..72}}.edz)
node scripts/e2e/edz-coverage.mjs .scratch/phase10-ads "${originals[@]}"
python3 scripts/e2e/edz-coverage.py --check-functions --check-details --check-catalog \
  .scratch/phase10-ads "${originals[@]}" > .scratch/phase10-results.jsonl
```

Run the following separately on a directory of original manufacturer candidates. The flags require at least one verified case of each kind in the input set, and also check catalog fidelity. Keep D01 and D02 out of this directory. The same command can be run on a separate control directory. Provenance must be checked independently of the flags.

```bash
node scripts/e2e/edz-coverage.mjs .scratch/candidate-ads .scratch/candidates/*.edz
python3 scripts/e2e/edz-coverage.py --require-variants --require-quantities \
  .scratch/candidate-ads .scratch/candidates/*.edz > .scratch/candidate-results.jsonl
```

The verifier rejected eleven altered copies covering role, blank slot, variable count, FE signal, review flag, visible warning, wrong view, missing record, duplicate record, component quantity and target key. It also rejected F69 alone under each required-case flag.
