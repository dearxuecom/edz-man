# Editable 2D symbols in EDZ → ADS

> This is the baseline for the [strict native coverage audit](../strict-native/README.md). The follow-up adds native picture variants and pinless vector groups.

[535 schematic views](coverage-views.csv) · [122 source references](coverage-references.csv) · [497 files](coverage-files.csv) · [Six groups](coverage-groups.csv) · [Remaining exceptions](coverage-review.csv) · [Field inventory](coverage-fields.csv)

**778 of 855 schematics now contain placed ADS symbols (90.99%).** The converter added 5,124 system symbol instances in 458 previously graphics-only views. The other 77 source views supply no terminals. They retain editable vectors and a separate pinless symbol resource. They still count as zero electrical placements.

The comparison uses the same 497 input hashes and 842 materials as the [previous audit](../coverage.md). It tests reopened files locally. Rendering, interactive editing, symbol availability and re-export in Eleace remain unverified.

| Measure | Previous | Current |
|---|---:|---:|
| Schematics with placed symbols | 320 / 855 | 778 / 855 |
| Macro views containing only vectors | 535 | 77 |
| Unresolved drawing references | 122 | 0 |
| 2D views with no recorded omissions, including panels | 1,229 / 1,316 | 1,265 / 1,316 |
| Same check requiring schematic symbols | 781 / 1,316 | 1,222 / 1,316 |
| Files reaching 90% in each applicable group | 466 / 497 | 480 / 497 |
| Files also requiring schematic symbols and native image links | 282 / 497 | 445 / 497 |

## What changed in the 535 views

| EPLAN source | Placed symbol views | Pinless views |
|---|---:|---:|
| 1 · Multi-line | 242 | 23 |
| 2 · Single-line | 6 | 0 |
| 4 · Overview | 210 | 54 |
| Total | 458 | 77 |

The source column in the CSVs is `MacroFuncType/VariantId`, with zero-based variant IDs. For example, `4/1` means overview B. ADS uses representation 2 for overview and 4 for single-line. Graph IDs are local to a variant. Use file, part, material variant, source and graph ID together.

The [worker](../../../crates/edz-worker/src/ema_topology.rs) reads direct placements relative to the source reference point. It rejects duplicate placements and unsupported parent transforms. The [mapper](../../../packages/ads-mapper/src/ema-editable.ts) matches source IDs, measured slots, direction and library variants. It writes 4,971 contacts, six grouped sockets, 26 structural symbols, 14 IEC components and 107 boxes (95 `PLCC` and 12 `DC`). The same physical terminal can appear in several views. Instance counts do not measure additional terminals.

The window stays independent of the material's function rows. `content.extra.edzGraphic.bindings` maps source objects to graphs. A matched box replaces a border only with a real base contact. The remaining 410 outlines stay as vectors, including frames around views with native contacts. A switch port can use the generic `NWB1CPPOJIC` symbol. A range such as `1-8` remains a literal label. Exact manufacturer glyphs and electrical equivalence need separate review.

Of the 77 pinless views, 59 have a frame and 18 contain illustration geometry alone. The converter reuses 23 existing symbol variants and adds 54 overview resources. `content.extra.edzGraphic.artwork` links each window to a symbol by package key and letter. An importer may ignore this optional link. The audit verified all 5,137 shapes, including text and rotation pivots, after allowing for different canvas origins. No dummy contact, terminal row or wire was added.

## How the 122 references were handled

**106 references now point to system symbols and 16 to reconstructed vector outlines.** The original records remain in `edzImport.emaConnections[].resolvedReferences` when remarks are enabled. The 106 are included in the 5,124 placements.

| Source | Count | Saved result and limits |
|---|---:|---|
| IEC 1573 | 64 | One `ANT` per measured contact. The trailing empty logical field stays empty. |
| SPECIAL 23 | 6 | One `PLCCP` for the labeled optical range. The other logical field was blank. |
| SPECIAL 236 and 13 | 6 | One generic socket at the measured anchor. Preserve ordered terminal names from the matching multiline group. No per-terminal positions inferred. |
| SPECIAL 66, 308, 75 and 78 | 26 | 11 `TOUR`, three `CDP`, two `COST` and ten `TST` symbols at their original placements. |
| SPECIAL 0 | 4 | Supply frames with matching borders and real base contacts become `DC` boxes. |
| SPECIAL 14 | 16 | The source lacks a drawn border. Extents `A190/A191` within the selection area define a dashed editable polygon. These are approximate outlines. |

## What remains

- 53 dynamic tag positions in 51 views lack project values. The coordinates remain in `tagFields`. The converter leaves the text blank. This puts F09, F10, F12, F13, F18 and F19 below 90% for 2D.
- Twelve files miss the function threshold. F18 also misses 2D, for 17 files in total. The 63 flagged functions and 36 supplemental picture links are unchanged. [ADS proposals](../ads-evolution.md) are tracked separately.
- The 23 original exports contribute 40 newly placed views and 39 pinless views. Fourteen files pass all applicable groups. The 474 Hirschmann catalog splits contribute 418 and 38 respectively. Of those files, 466 pass. This sample mix heavily favors one catalog.

## Local verification

Follow the [baseline build and conversion commands](../coverage.md#reproduce-locally) from the repository root through the SVG and panel checks. Score the current output in a fresh directory.

```bash
python3 scripts/e2e/edz-score.py --native-2d .scratch/native-report \
  .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl
```

The [source verifier](../../../scripts/e2e/edz_native.py) reads the original EMA inside each EDZ and checks the saved ADS graph against the source object, library, variant, location, slot, plug, label, description and frame geometry as applicable. The scorer checks each input hash and each former drawing and unresolved count against the prior per-file inventory. It writes six CSVs. Adding `--require-90` writes the same evidence and exits with code 2 while any file misses an applicable group.

All 497 ADS packages validated with zero errors. The 23 warnings concern pinless multi-line windows. All 399,602 SVG fragments parsed. F17 and F18 retained all 5,335 panel vertices and endpoints. Local suites passed 437 mapper, 41 worker, 13 CLI and 21 audit tests.

A second conversion with extension remarks disabled preserved the resources and native material data for all files. Comparison with the previous exports found unchanged material rows, layouts, pictures and all 320 prior symbol windows. On 15 files the CLI matched the WASM material records and 2,695 symbol placements within 0.001 mm. Ten files differed numerically in drawing data. The largest schematic coordinate difference was 0.000015 mm.

## Examples to inspect

Open the independent window macro for each part. Check the indicated objects and then compare the material's original terminal list. A position or appearance change should leave the row count unchanged.

| ADS file | Check |
|---|---|
| F09 | On 6ES7241-1EA50-0XB0 inspect X30 and X31 in overview A. Each has one socket and its own ordered terminal list. |
| F11 | On 6ES7212-1AF50-0XB0 inspect multi-line I for the dashed alternate PLC frame. Overview E is pinless. |
| F18 | Multi-line A contains a junction and three definition points. |
| HIR.942003001 | Compare A and B in multi-line and overview. Together they have 58 new placements. |
| HIR.943662003 | Check the supply box and its member contacts. |
| HIR.MIPP_AD_1L9N | Two views contain 18 recovered references. |
| HIR.BAT867… | Both views retain the antenna labels and avoid a second empty contact. |
