# EDZ → ADS review of the 28 files below 90%

[Download the Excel review](EDZ-ADS-28-review.xlsx?raw=true) · [28 files before and after](coverage-threshold.csv) · [48 templates](coverage-functions.csv) · [77 pinless views](coverage-drawings.csv) · [497 files](coverage-files.csv) · [Regular totals](coverage-groups.csv) · [ADS design proposals](../ads-evolution.md)

**Five files crossed the strict threshold.** The converter now passes 474 of 497 files (95.37%). Each applicable group must still reach 90% in each file. The same source hashes and [previous outputs](../strict-gaps/README.md) reproduced the earlier 6,524 function candidates. The input set includes 23 original exports and 474 files split from [one Hirschmann catalog](../phase11.md#which-files-were-tested).

| Local ADS check | Previous | Current |
|---|---:|---:|
| Strict passes on original exports | 20 / 23 | 20 / 23 |
| Strict passes on catalog files | 449 / 474 | 454 / 474 |
| Strict passes overall | 469 / 497 | 474 / 497 |
| Regular passes including complete illustrations | 489 / 497 | 494 / 497 |
| Native function candidates including boxes | 6,524 / 6,572 | 6,545 / 6,572 |
| Templates requiring review | 48 | 27 |
| Electrical views and panel layouts | 1,239 / 1,316 | 1,239 / 1,316 |

The five new passes are HIR.943662003, HIR.943662015, HIR.943662080, HIR.943662121 and HIR.943875001. All their source templates have native candidates. The counts describe saved ADS 1.0 data. Eleace import, search, placement and re-export have yet to be verified.

## Why 23 files still fall short

| Group below 90% | Files | Remaining evidence |
|---|---:|---|
| Views only | 20 | F09, F12, F13 and 17 catalog files contain illustrations without contacts. |
| Functions only | 1 | HIR.943874001 improved from 0/4 to 3/4. Its M4-Power housing has no verified ADS definition for `801/99/1`. |
| Both | 2 | Both GRS1042 AT2 models have 5/7 electrical views or panels and 20/24 native function candidates. Four dual-rated pins in each remain flagged. |

The 22 files below the view threshold contain 63 pinless drawings. Four other files have 14 more and still meet the view threshold. The source inventory for these 77 views contains 59 PLC outlines and 18 graphics without a function. None supplies a contact. A PLCC placement in an ADS window needs a DCP or PCP base. Creating a base would add a terminal absent from the EDZ.

## Pinless drawings

The library symbol and editable window now share the EMA reference point. The [mapper](../../../packages/ads-mapper/src/content.ts) includes outlying text when calculating bounds. Every point in the symbol uses the 224 × 160 mm canvas center as the source origin. The window uses 5 px/mm. This gives the following check for each coordinate.

```text
symbol offset in mm = −window design point in px / 5
```

The verifier compares all 5,171 children between the two copies to within 0.001 mm, including text rotation centers. It also checks the original reference and selection rectangle against the XML. HIR.943733102 has an external insertion point. HIR.943878301 has a label 1.7 mm above its frame. Both positions are retained. A PLC group carries the native category, definition and available unambiguous mark. Pure graphics stay unclassified. Source coordinates remain in `extra.edzGraphic` with material remarks disabled. Neither native grouping nor a classification field earns electrical placement credit.

## What changed in the 48 templates

| Templates | Source | Saved data and decision |
|---:|---|---|
| 13 | `1302/99/1` | The material uses the general device point definition. One group contains the ordered measured contacts. Each symbol pin explicitly lists its internal transfer targets. The 13 instantiated functions count as candidates. |
| 8 | `700/99/1` | The material resolves by the unique voltage source name `电压源`. The window keeps the G-marked DC frame with its actual member contacts. These count as category-level candidates. |
| 1 | `801/99/1` | The main row keeps the source code and DC symbol. The reference to its A-marked frame is verified. The housing role still needs review. |
| 12 | `300/2/5` and `300/2/7` | Six pairs keep `L/+` and `N/-` in both the material and the library. A single installed operating mode cannot be inferred. |
| 14 | `300/2/4` and `300/3/4` | Each material retains PE as declared. The symbol repeats the source FE signal at the measured pin. The [grounding discrepancy](../phase10-earth.csv) remains flagged. |

**How to inspect the library pins.** Filter the template worksheet to a nonempty `library_pin`. For example, `I/5` means variant I, pin ID 5 in the ADS symbol. The exporter checks the source plug, designation, signal, definition and measured position. The verifier reopens the pin summary, its editable shape and the description text. The review notes remain in the material.

**How to inspect variable contacts.** Open HIR.943874001. Its three four-slot groups must remain separate. Each pin references only the other three IDs in its own group. In HIR.943875001 the same three two-slot functions occur in three variants. Across the set, 19 groups contain 68 directed targets. The [pin mapper](../../../packages/ads-mapper/src/ema-pin-data.ts) checks the original A161/A163 lists against [OpenECraft's object-local records](../../../crates/vendor/openecraft/crates/openecraft-core/src/symlib/ema/transfer.rs), then translates slot numbers to exported pin IDs. Incomplete, repeated or cross-object references receive no inferred transfer. These records describe internal potential transfer. They generate no wires and do not establish physical continuity.

**Limits of the 21 candidates.** ADS 1.0 can encode these particular slot counts and transfer lists. It has no verified dedicated variable device-point leaf. The voltage source is a unique non-leaf category in the local catalog. Its specific shape is in the independent window because a material symbol takes precedence over the name on import. The converter requires evidence in native resources before promoting a row. A missing group, missing symbol pins or absent frame keeps the relevant fallback under review. Importer support for editing these definitions remains an open test.

## Reproduce locally

Follow the [pinned corpus procedure](../coverage.md#reproduce-locally) through conversion and both XML verification runs. Use a fresh directory. Then run

```bash
node scripts/e2e/edz-coverage.mjs --check-without-remarks .scratch/ads \
  .scratch/hir/*.edz .scratch/orig/*.edz > .scratch/plain.jsonl
python3 scripts/e2e/edz-score.py --pinless-review .scratch/pinless-report \
  .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl
python3 scripts/e2e/test_edz_coverage.py
node scripts/e2e/acs510-verify.mjs .scratch/orig/F00.edz
```

All 497 packages reopened with zero validation errors and 23 pinless symbol warnings. Disabling material remarks left native material data and resources unchanged. Across the previous and current builds, 37 packages changed after ignoring export times. All 842 material identities, primary pictures, panel layouts and window connections remained intact. All 394,554 SVG fragments parsed. Both panel controls retained 5,335 vertices and endpoints. The original ACS510 output stayed unchanged. Its dedicated test now checks 95 ratings, 82 additional catalog values and 21 variant labels separately.

Local tests passed for 446 mapper, 42 worker unit and XML, 13 CLI and 30 Python checks. Six additional legacy integration cases skipped because their separate ABB and Siemens 5SY fixtures were unavailable. In 16 native CLI comparisons, all material records matched the browser build. Seven packages matched in full after excluding export time. Nine had numeric geometry differences below 0.001 in the stored units, with a maximum absolute difference of 0.000281.
