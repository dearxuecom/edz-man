# Phase 6 · EDZ function templates and terminal slots

[Per-file results](phase6-files.csv) · [Source files and hashes](phase4-files.csv) · [Phase 5 baseline](phase5.md) · [ADS design proposals](ads-evolution.md)

**All 141 previously missing templates have an ADS target, and all 125 missing terminal slots are accounted for in the saved files.** Of the 132 original approximate mappings, 88 now have unflagged candidates. The remaining 44 and 22 newly recovered functions still need review.

This comparison uses the same 19 ABB, Pilz and Siemens exports and 94 materials as Phase 5. It excludes 49 simulator controls and one demo from the coverage totals. No EPLAN runtime or Eleace session was used.

## Function results

| Classification | Phase 5 | Phase 6 |
|---|---:|---:|
| Material rows with an unflagged target | 1,677 | 1,884 |
| Main boxes represented in drawings | 55 | 55 |
| Material rows marked approximate | 132 | 66 |
| Unmatched templates | 141 | 0 |
| **Effective templates** | **2,005** | **2,005** |

Unflagged candidates increased from **1,732/2,005 (86.4%) to 1,939/2,005 (96.7%)**. This counts each box once, independent of the number of drawings. The converter reports 1,950 mapped material rows, including the 66 flagged rows. The separate inventory also checks the 55 main boxes. All 1,732 earlier candidates kept their status.

Twelve of the 18 files containing templates reached 90% on this measure. The six below it are F01 (5/7), F05 (27/39), F15 (27/32), F17 (7/9), F18 (40/47) and F19 (29/44). F14 contains no templates. An unflagged candidate still requires a check of electrical meaning. The [six-group conversion target](README.md#what-counts-toward-90) remains open.

### Changes to the original 273 exceptions

| Starting group | Evidence and ADS representation | Unflagged | Approximate |
|---|---|---:|---:|
| 132 approximate | Generic two-ended device points matched by XML index, position, tuple and label to `SPECIAL/DCP2` | 62 | 0 |
| | Numbered network terminals with a matching plug and physical pin | 24 | 0 |
| | Card power with corroborating L1 description | 2 | 0 |
| | Previously flagged roles and subtypes with insufficient evidence | 0 | 44 |
| 141 unmatched | 43 network and 10 device plugs with no supplied terminal number | 53 | 0 |
| | Pinless box rows using `SPECIAL/DC` or `SPECIAL/PLCC` when no corresponding native main box was drawn | 30 | 0 |
| | Generic two-ended device points, including one with neither a plug nor a number | 12 | 0 |
| | Card or supply power with an L or N description | 24 | 0 |
| | FE power points, typed two-ended device points and repeated PLC common terminals | 0 | 22 |
| **Total** | | **207** | **66** |

The new box rows preserve 25 device and five PLC functions. They add no graphical placements. The 55 main boxes in existing drawings comprise 20 device and 35 PLC boxes. The converter adds unnumbered rows after the electrical view match so that these rows cannot be mistaken for pins.

### What remains approximate

| Count | Source tuple | Evidence retained and unresolved question |
|---:|---|---|
| 29 | `300/99/0` | A generic PLC leaf retains the labels and signals, including two repeated DI_COM pairs. The source does not specify a more precise subtype. |
| 15 | `1302/2/2`, `1302/2/3`, `1302/2/4` | Ten PE, three N and two SH points retain the named role. The typed single-ended leaf cannot express the full two-ended function. |
| 14 | `300/2/4`, `300/3/4` | Card and supply power retain FE in the description. The subtype stays unspecified. Functional earth cannot be assumed to be protective earth. |
| 8 | `201/1/6`, `202/1/6` | Seven normally open and one normally closed contacts retain their contact sense. The delay behavior is unconfirmed. |

## Terminal results

| Source evidence | Phase 5 matched | Phase 6 matched | Added |
|---|---:|---:|---:|
| Numbered slots and any supplied description | 1,909 | 1,981 | 72 |
| Plug only, designation absent or blank | 0 | 40 | 40 |
| Plug only, dot placeholder | 0 | 13 | 13 |
| **Total** | **1,909** | **2,034** | **125** |

The 125 recovered slots belong to 110 templates. The earlier numbered check alone now finds 1,981. For example, the two slots on X6 with designation STO+ appear as `X6.STO+ X6.STO+`. A missing second designation remains missing. A space within a label is preserved.

The other 53 have a source plug without a usable number. The checker requires the actual plug in `plugLocationAuto`, a null terminal index, the expected ADS function or symbol and any supplied description. It rejects a fabricated terminal number. These are **53 unnumbered plugs**, including 13 literal dots in the source. A macro-derived import can ignore the material plug field. Verify preservation on import before relying on those rows downstream.

Of the 2,034 matched slots, 85 belong to approximate functions. This check measures identifier and description retention. It cannot certify direction, physical placement or electrical equivalence.

## Verification and reproduction

1. Use the [Phase 4 setup and commands](phase4.md#reproduce-locally) on this revision. Name the EDZ inputs by the CSV IDs. Use a fresh output directory. The conversion uses WASM, macros, extension remarks and name precedence. Match SHA-256 values before comparing files.
2. The [independent inventory](../../scripts/e2e/edz-coverage.py) reads the original EDZ XML and reopens the ADS gzip. A nonempty variant template list replaces the parent list. Each entry in `details[].function_matches` contains a zero-based XML index, position, definition, status, target row, kind and slot counts.
3. The optional `edzImport.templateRows` pairs a source index with a material-local row ID. The checker rejects reused or missing row references and compares the native fields. Older files without the table use the original ordered label lookup. The same checker reproduced the Phase 5 baseline from the saved Phase 5 files.
4. Check that `candidate + approx + box + unmatched` equals `templates` per file. `slots_desc + slots_plug` equals `slots_native`. The `slots_dot` value is included in `slots_plug`. Missing counters mean zero. Compare each material and template before aggregating. Use the [Phase 5 checks](phase5.md#verification) with the new output directory for the resource regressions.

All 69 files reopened with zero validation errors. The 24 warnings concern multi-line drawings without a symbol. All 180,929 SVG fragments parsed. The 395 schematic and 86 panel variants retained their geometry. In 18 schematic views, 34 missing function definitions were filled and four unspecified card power fields became L. No other variant payload fields changed. Resource sequence numbers can differ between exports.

The ACS510 check retained all 798 material rows and 1,596 unique drawn occurrence links, including 76 repeated PE cases. The nine files with PLC symbols retained 240 electrical views and 1,070 visible points. Native CLI conversions of F01, F04, F09, F15 and F18 matched the WASM template and slot results. These tests cover the saved ADS only. No live import or re-export was performed.
