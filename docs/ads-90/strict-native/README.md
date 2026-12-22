# Strict native ADS coverage across 497 EDZ files

> This is the baseline for the [34-file follow-up](../strict-gaps/README.md). The newer check recovers source tag defaults and separates typed material roles from their drawing geometry.

[Per-file results](coverage-files.csv) · [36 picture links](coverage-pictures.csv) · [77 pinless groups](coverage-pinless.csv) · [Remaining functions and tags](../native-2d/coverage-review.csv) · [ADS proposals](../ads-evolution.md)

**463 of 497 files passed the strict checks (93.16%), up from 445 (89.54%).** Each file must reach at least 90% in every applicable group. Eighteen Hirschmann files moved from review to pass through native picture variants. The 77 pinless groups earned zero electrical-symbol credit.

The same verifier reproduced the [previous result](../native-2d/README.md) on the previous ADS packages. All 497 per-file scores matched the recorded baseline. This is a local ADS file test. Eleace import, editing and re-export remain unverified.

| Measure | Before | Current |
|---|---:|---:|
| Strict file passes | 445 / 497 | 463 / 497 |
| Original exports | 14 / 23 | 14 / 23 |
| Hirschmann splits | 431 / 474 | 449 / 474 |
| Native image associations | 792 / 828 | 828 / 828 |
| Pinless views with native editable groups | 0 / 77 | 77 / 77 |
| Schematics with placed electrical symbols | 778 / 855 | 778 / 855 |
| Strict 2D checks including panels | 1,222 / 1,316 | 1,222 / 1,316 |
| Regular file passes | 480 / 497 | 480 / 497 |

These files include [474 splits of one catalog](../phase11.md#which-files-were-tested). The gain is concentrated in that catalog. This percentage applies to the tested files.

## Picture associations

The material's `pictureRefKey` selects a `resources.pictures` entry with representation 11. Its original variant A and key stay unchanged. The mapper adds verified image documents as B, C and subsequent variants, ordered by document number. Each carries the document number and source locator in its standard `description`. A missing or ambiguous image is skipped with a warning. A supplemental document alone never becomes the main photo.

In this set, 18 packages contain 36 material-to-document associations across sibling variants. All are document 4 and appear as variant B. They contain 14 distinct image byte streams. The verifier follows the material key, checks the letter and label, and compares the embedded bytes with the original archive by SHA-256. Standalone document resources and the older `edzImport.documentPictures` links remain available for compatibility. Each association counts once. A reader showing only A may still hide B.

## Pinless drawings

The 77 views span 26 packages, with 23 multi-line and 54 overview windows. Each now has one native `group` and an ordered `children` list in the window macro. The group owns the drawing through local graph IDs. An importer can read these shapes without following `edzGraphic.artwork` or loading the separate library symbol. The converter retains that symbol for compatibility. The independent windows stay separate from the material's feature-producing macro. Finding them from a material may still depend on the optional window reference.

The groups contain **5,137 editable primitives** comprising 3,662 polylines, 903 lines, 306 polygons and 266 text objects. Product geometry uses 5 px/mm and text uses 7.5 px/mm. The origin includes outlying labels. Dash lengths, text alignment and rotation pivots were checked against the previous vector windows. Every child retained its ID and original position within 0.001 mm. No pins, electrical boxes, function rows or wires were inferred from illustrations.

## Remaining gaps

- **34 files** remain below the strict threshold. Of those, 22 miss views alone, nine miss functions alone and three miss both. Filter `stricter_below_90` in the file table.
- The 94 strict view misses comprise 77 pinless schematics and 51 views with deferred tags, with 34 in both sets. All 53 dynamic tag positions still require project values. The 23 validation warnings concern pinless multi-line variants.
- The [six regular group totals](../native-2d/coverage-groups.csv) are unchanged. There are 63 flagged functions and no remaining unresolved drawing references. Native group membership does not establish electrical connectivity.

## Local verification

All 497 new files reopened with zero validation errors. Only the 44 targeted packages changed after ignoring export timestamps. All 842 material records, 778 previously placed schematic windows, 461 panel variants and primary photos were unchanged. Repeating conversion without optional material remarks produced the same resources and native material data on all 497 inputs.

All 394,501 SVG fragments parsed. The count fell as 5,137 SVG primitives moved into product geometry and 36 embedded picture variants were added. The two panel controls retained all 5,335 vertices and endpoints. Eleven CLI conversions matched the WASM material and picture records. In their 16 groups, all 1,725 children matched within 0.001 product units. Local tests passed for 439 mapper, 41 worker, 13 CLI and 24 Python checks.

### Reproduce locally

Follow [the baseline setup and commands](../coverage.md#reproduce-locally) from the repository root through conversion, source verification and the panel check. Use the same 23 original files and 474 catalog splits. Then run the following.

```bash
node scripts/e2e/edz-coverage.mjs --check-without-remarks .scratch/ads \
  .scratch/hir/*.edz .scratch/orig/*.edz > .scratch/plain.jsonl
python3 scripts/e2e/edz-score.py --strict-native .scratch/strict-report \
  .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl
```

The first command reconverts without remarks and compares the result with each saved file. It leaves the saved packages untouched. The second checks the original source inventories and [previous pinless view identities](../native-2d/coverage-views.csv). It writes eight CSVs, including the three linked above. The five unchanged CSVs remain under the previous report. `--strict-native` fails on missing evidence and returns status 2 if fewer than 90% of files meet the strict rule. `--require-90` additionally requires every file to pass the regular thresholds and still exits 2.

### Suggested inspection

| ADS | What to look for |
|---|---|
| HIR.731724221 | Check product photo A and the contact diagram on B. |
| HIR.931434001 | Check the separate A/B pairs for variants 1, CS and NFD. |
| HIR.943733102 | Inspect the eleven-member groups in multi-line A and overview A. |
| HIR.943878301 | Check the border and the label above it in multi-line C and overview C. |
| F09 | Inspect the 670 children in multi-line C of SIE.6ES7241-1EA50-0XB0, including the rotated label. Verify that the material terminal rows do not change. |
