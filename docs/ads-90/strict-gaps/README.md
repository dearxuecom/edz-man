# EDZ to ADS verification of the 34 files below 90%

[Download the filterable Excel workbook](EDZ-ADS-34-review.xlsx?raw=true)

[34 files before and after](coverage-threshold.csv) · [53 labels](coverage-tags.csv) · [63 templates](coverage-functions.csv) · [77 drawings](coverage-drawings.csv) · [All 497 files](coverage-files.csv) · [Group totals](coverage-groups.csv) · [ADS proposals](../ads-evolution.md)

**Six files crossed the threshold.** The strict pass count rose from [463](../strict-native/README.md) to **469 of 497 (94.37%)**. Twenty-eight files still need review. The same 90% minimum applies separately to each applicable group. Pinless illustrations receive zero electrical-symbol credit, even when every drawing element is editable.

| Local file check | Before | After |
|---|---:|---:|
| Strict passes on original exports | 14 / 23 | 20 / 23 |
| Strict passes on the Hirschmann catalog splits | 449 / 474 | 449 / 474 |
| Regular passes including complete illustrations | 480 / 497 | 489 / 497 |
| Native function candidates | 6,509 / 6,572 | 6,524 / 6,572 |
| 2D views with resolved references and visible fields | 1,265 / 1,316 | 1,316 / 1,316 |
| Strict views with electrical symbols or panel layouts | 1,222 / 1,316 | 1,239 / 1,316 |

F01 and F17 gained typed connections. F15 gained four typed connections and kept its FE warning. F10 and F19 gained the missing labels. F18 gained both. The [catalog splits](../phase11.md#which-files-were-tested) come from one source, so the aggregate pass rate describes this sample set. The test reopens ADS 1.0 files locally. Live Eleace import, editing, automatic numbering and re-export remain unverified.

## What still fails

| Strict failure | Files | Evidence |
|---|---:|---|
| Views alone | 20 | F09, F12, F13 and 17 catalog splits contain drawings with no measured electrical contacts. |
| Functions alone | 6 | Four HIR.943662 supplies and HIR.943874001 / HIR.943875001 use variable definitions that lack a unique ADS leaf. |
| Both | 2 | Two HIR.GRS1042 AT2 models each have two pinless views and four dual-rated supply rows. |

The 22 files missing the view threshold account for 63 of the 77 pinless drawings. Across the full set, 59 have a PLC outline and 18 contain only graphics. The EPLAN O37 macro box defines a drawing group. It supplies no electrical contacts. An ADS PLCC requires a connection base. Adding one would change the device.

Each drawing now carries its available source description and a standard `content.extra.designPointPosition`. OpenECraft subtracts the EMA reference point. The mapper moves that origin with the drawing into product coordinates at 5 px/mm. The point can lie outside the artwork, as it does on HIR.943733102. The 77 native groups have 5,171 children. A verified PLC outline carries the category on its separate library symbol. A graphic without a function loses the default identifier letter.

## Identifiers

The [worker](../../../crates/edz-worker/src/ema_topology.rs) recovers the local default for a positioned P20010 field only when the owner, template and P144/P150 records agree. It retains the counter as text. The [mapper](../../../packages/ads-mapper/src/ema-graphics.ts) matches fields to owners at the measured location in both directions. Unsupported formats, duplicate matches and conflicting values remain deferred.

The 51 affected views now contain **45 K1, three K, three ?Q and two ?K** labels. Two overviews contain two owners each. All 53 are editable text. The question marks are literal source placeholders. The original fields and owner IDs remain available in `edzGraphic.tagFields` and `tagLabels`. The macro text whitelist only accepts product fields, so these labels cannot follow a project rename. Seventeen views already contained electrical symbols and gained strict credit. The other 34 remain pinless.

## Function templates

| Count | Source | Saved representation and scoring |
|---:|---|---|
| 15 | `1302/2/2–4` | The material resolves by its unique PE, N or SH definition. The independent window keeps the geometry. Twelve use DCP2. Three have an intentional break marker, a visible DCP and two distinct pins in the library symbol. All 15 count as native candidates. |
| 13 | `1302/99/1` | Each source object owns one ordered group of two or four measured DCPs. Repeated views give 19 groups. The variable role still relies on a description. |
| 9 | `700/99/1` and `801/99/1` | Eight voltage sources and one housing keep the source mark on the DC frame. Their specific definitions still depend on the material description. |
| 12 | `300/2/5` and `300/2/7` | Six pairs preserve both AC and DC meanings in both rows, verified against one plug and one multiline view. No operating mode was selected. |
| 14 | `300/2/4` and `300/3/4` | PE remains the declared role and FE the literal signal. The native warning names the qualified contact and definition. [Earth evidence](../phase10-earth.csv) is insufficient to change the safety classification. |

The last 48 remain flagged. A material symbol takes precedence over a definition on import. The converter removes the generic DCP2 from a material row only after confirming the geometry in the exported resources. If those resources are unavailable, the previous symbol and description remain. No feature rows, contacts, addresses or wires were added by these changes.

## Reproduce

Follow [the baseline commands](../coverage.md#reproduce-locally) through source verification, using a fresh output directory. The local runs use the same 497 SHA-256 identities. Then run

```bash
node scripts/e2e/edz-coverage.mjs --check-without-remarks .scratch/ads \
  .scratch/hir/*.edz .scratch/orig/*.edz > .scratch/plain.jsonl
python3 scripts/e2e/edz-score.py --strict-gaps .scratch/gaps-report \
  .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl
```

`--strict-gaps` adds per-view tag counts and per-row evidence to `--strict-native`. It checks the earlier exception list by file, part, variant, template position and row. The verifier reads the original XML and checks the actual saved text and coordinates within 0.001 mm. It rejects missing or repeated labels, reordered point groups and incomplete role evidence. The pass calculation is unchanged.

All 497 packages reopened with zero validation errors and 23 warnings. With optional remarks disabled, all resources and native material fields matched. Relative to the previous release, 44 packages changed after ignoring export timestamps. Pictures, layouts, terminal identities and existing window bindings stayed intact. All 394,554 SVG fragments parsed and both test panels retained 5,335 vertices and endpoints.

Local checks passed for 442 mapper tests, 42 worker unit and XML tests, 13 CLI tests and 27 Python tests. Thirteen native CLI conversions matched the WASM material records. A separate check compared 2,496 placed symbols and group elements and 32 tag locations in those files, allowing 0.001 for rounding. This comparison does not require byte-identical SVG formatting.
