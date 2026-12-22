# EDZ → ADS coverage across 497 packages

> This is the baseline before [native 2D symbol conversion](native-2d/README.md). Keep the input hashes and drawing counts for comparison.

[Group totals](coverage-groups.csv) · [Per-file scores](coverage-files.csv) · [Field inventory](coverage-fields.csv) · [Function and drawing exceptions](coverage-review.csv) · [ADS proposals](ads-evolution.md)

**466 of 497 files (93.76%) met the 90% threshold in every applicable group.** All six pooled rates exceed 90%. The stronger requirement that *every file* pass remains open. Of 31 files below threshold, seven missed functions alone, 19 missed views alone and five missed both.

| Input set | Files passing | Materials paired | Function checks | 2D checks |
|---|---:|---:|---:|---:|
| Hirschmann split | 458 / 474 | 744 / 744 | 4,488 / 4,518 | 808 / 827 |
| Original exports | 8 / 23 | 98 / 98 | 2,021 / 2,054 | 421 / 489 |
| Both | 466 / 497 | 842 / 842 | 6,509 / 6,572 | 1,229 / 1,316 |

The [Hirschmann archive](phase11.md#which-files-were-tested) is a third-party split of a single catalog. It dominates the pooled rates. The 23 original files include the supplied ABB ACS510 (F00), which passed all applicable checks with 21 materials, 372 properties, 817 functions, 798 slots, 76 views and 21 images. Its source contains no applicable relationships. The sample mix cannot predict results for an arbitrary manufacturer.

## What the six scores measure

A file must validate after decompression, have the expected input hash, and pair each source material and variant exactly once. Each applicable group must meet `10 × matched ≥ 9 × source` before rounding. A group with a verified zero denominator is N/A. Conversion errors, omitted files, duplicate inputs, stale outputs and changes to the recorded inventory fail the audit. The two hash columns in the local conversion and verification logs bind the tested EDZ and ADS together.

| Group | Checked / applicable | Pooled | Files below 90% | N/A files |
|---|---:|---:|---:|---:|
| Product properties in fields or labeled text | 19,941 / 19,941 | 100% | 0 | 0 |
| Functions with an unflagged candidate or native box | 6,509 / 6,572 | 99.04% | 12 | 61 |
| Terminal slot labels and supplied signals | 6,068 / 6,068 | 100% | 0 | 61 |
| Referenced 2D views with no recorded omissions | 1,229 / 1,316 | 93.39% | 24 | 291 |
| Product and contact image associations | 828 / 828 | 100% | 0 | 50 |
| Accessory targets with supplied qualifiers | 3,734 / 3,734 | 100% | 0 | 345 |

These are file-level tests. They do not certify live Eleace rendering, electrical connectivity, re-export, visual equivalence, or fully editable symbols. No overall percentage for all EDZ data follows from the six rates. In particular, a drawing can retain its graphics and still have no editable electrical symbols.

### If the importer requires symbols and native picture links

The [per-file scores](coverage-files.csv) also show a stricter test. Keep the same denominators, remove the 448 otherwise clean graphics-only schematics from the view numerator and remove 36 secondary images that depend on an extension link from the image numerator. The other 87 graphics-only schematics already failed the view check. The results are **781 / 1,316 views (59.35%)**, **792 / 828 images (95.65%)** and **282 / 497 files (56.74%)** meeting every threshold. That is 274 Hirschmann files and eight original exports. Filter `stricter_below_90` for the affected groups. This checks the presence of symbol objects and links. It cannot establish that every symbol is editable in Eleace.

### Properties and document references

The [field inventory](coverage-fields.csv) accounts for all 58,586 XML attributes once in their original part or variant scope. Counts for shared part fields use the first sibling and check inherited values on the others. The comparison checks a complete labeled field, including the unit spelling, or a named material field. A raw copy in `edzImport` earns no product-field credit.

| Destination | Source count | Examples |
|---|---:|---|
| Named ADS fields | 7,211 | Identity, preferred description, unit, category path, accessory flag and measurements |
| Labeled specification values | 8,499 | Ratings, source number, supplier, terminal pattern and product codes |
| Document locator lines in the material description | 1,602 | The original document number and logical path or URL |
| Separate image and view checks | 841 | Picture and macro locators |
| History and source identifiers retained in metadata | 2,113 | Audit fields, EDP checksum and internal ID |
| Literal zero or blank, excluded from product-value scoring | 38,317 + 3 | Includes disabled flags, unset dimensions and defaults |

The property denominator adds 2,629 distinct populated nested values to the first three rows. These include 944 previously overlooked `attributeposition` values. Repeated labels on sibling variants were checked separately, with 3,979 of 3,979 effective labels present. A literal zero in a nested value or a symbol index remains meaningful. The other zero attributes can carry negative assertions that ADS cannot distinguish from defaults without the optional source data. All 58,586 raw attributes survived with that option on.

All 4,247 nonzero variant values now appear under labels, up from 1,681. The reader keeps 11,086 language entries and uses the preferred text in product fields. All 80 explicit accessory flags now reach `material.accessory`. The adapter accepts both `ISACCESSORY` and `IS_ACCESSORY`. Source numbers differing from the order-based ADS number are labeled separately in 28 cases. The original material keys remain stable.

The 1,602 document references comprise 1,401 PDF paths, 183 web references and 18 contact image paths. The converter saves the references without fetching any URL. PDF bytes remain in the original archive. With all 1,602 document references treated as missing, property coverage would be 18,339 / 19,941 (91.97%) pooled and 174 files would fall below 90% for properties. The online importer may impose length limits on the longer descriptions or specifications. Only 7,211 of 19,941 values use named fields in this measurement. Searchable text and typed values serve different purposes.

### Functions, terminal slots and relationships

All templates have a representation in ADS. The function score credits 6,454 unflagged candidate rows and 55 boxes. It withholds 37 description-dependent roles, 14 source PE/FE conflicts and 12 dual AC/DC pins. The [review list](coverage-review.csv) includes every affected template, including exceptions in files that still pass. A generic row must not silently turn a dual-rated contact into a fixed polarity. Both PE and FE evidence remains available when it conflicts.

The terminal measure checks ordered designations, plug-only entries, repeated slots, conductor labels and supplied signal descriptions. A range such as `1-8` remains one designation. It does not assign addresses or create connections. All 1,610 nonzero bus codes and two bus interface labels are visible on their source rows. The additional physical data remains in the optional XML extension. There are 492 source terminal positions, 26 construction offsets and 18 drilling positions. Checking each referenced pattern on every effective material yielded 843, 26 and 52 matching records respectively. Exact name and uniqueness are required for binding.

Each linked accessory must have its own ordered native row, the correct target, a matching source link and a readable qualifier where required. A common variant is labeled once only if every row specifies it. All 3,734 targets are external to their individual packages. The test covers reference preservation. It cannot prove that the target is installed. The 36 blank positions create no invented targets. No untouched assembly with explicit component quantities occurs in these inputs.

### Drawings and images

All 855 schematic and 461 panel views had content under the expected representation and letter. Of the schematics, 320 contain ADS symbols and 535 contain only graphics. For the stricter check, any unresolved library reference, omitted dynamic tag or unclassified drawing costs the whole view. Graphics-only views can pass this representation test. Editable schematic symbol presence is just **320 / 855 (37.43%)**. This is the main gap if full symbol editing is required.

The new [measured layouts](../../crates/edz-worker/src/ema_anchors.rs) use the [same pinned libraries](../development.md) as earlier phases. In particular `SPECIAL/36/2` has one downward slot at (0, −4) mm in library coordinates. Replaying the original transforms resolved 3,392 such references. The verifier compared 3,755 saved drawing anchors with the per-object pin positions and measured offsets. Across 373 standalone symbol variants the pin count increased from 2,980 to 4,863. All existing pin records matched after ignoring row IDs. These extra view placements do not add source terminal slots.

Compared with the earlier packages, the number of affected drawings fell from 492 to 87. Of those 87, 36 have unresolved references only, 45 have omitted tags only and six have both. The source positions of all 53 tags are now in `content.extra.edzGraphic.tagFields`. The converter leaves the project-dependent text unrendered. Of 122 unresolved references, 64 are `IEC_symbol/1573/0` antennas. Their two logical entries and the single measured library slot disagree. Other cases include missing PLC frame geometry and multi-terminal groups represented by a single point. No extra pins were fabricated.

Checking the file signatures identified 127 PNG pictures labeled as JPEG across 51 Hirschmann files. The converter now uses the original filename to bind each picture and the byte signature for the emitted media type. The verifier rejects mislabeled JPEG and PNG resources even when their bytes match the source.

A fresh rebuild also exposed two transparent TIFFs named `.jpg` in HIR.942133272 and HIR.942133273. The previous byte comparison could accept TIFF bytes under a JPEG name. Both now use PNG with straight alpha. Of the 792 main pictures, 789 match the original bytes and three match the decoded pixels and ICC profile after PNG conversion. The 18 separate JPEG documents produce 36 verified associations across variants. Each has a distinct picture resource and a material reference under `edzImport.documentPictures`. The current importer may ignore this extra link.

The archive also contains 49 3D view references outside the 2D target. PDF attachments, dynamic project tags, every translated value as a separate editable field and physical pattern editing remain outside the ADS 1.0 checks. [Proposed changes for ADS](ads-evolution.md) are tracked separately.

## Reproduce locally

Use the [Phase 16 setup and input locations](phase16.md#reproduce). Install Pillow for the TIFF pixel comparison. Keep the original 23 under their recorded F identifiers. Run from the repository root with fresh output paths. The report uses WASM, macros, extension metadata and name precedence.

```bash
set -eo pipefail
pnpm build:wasm
pnpm sync:wasm
pnpm build:mapper
pnpm build:mapper-iife
pnpm check:embed
pnpm test:mapper
cargo test -p edz-worker --lib --test source_xml
cargo test -p edz-cli
python3 scripts/e2e/test_edz_coverage.py
node scripts/e2e/edz-coverage.mjs .scratch/ads .scratch/hir/*.edz .scratch/orig/*.edz > .scratch/converted.jsonl
python3 scripts/e2e/edz-coverage.py --check-hirschmann --check-pictures --require-variants \
  .scratch/ads .scratch/hir/*.edz > .scratch/hir.jsonl
python3 scripts/e2e/edz-coverage.py --check-catalog --check-functions --check-earth --check-pictures \
  .scratch/ads .scratch/orig/*.edz > .scratch/orig.jsonl
python3 scripts/e2e/ads-svg-verify.py .scratch/ads/*.ads > .scratch/svg.jsonl
node scripts/e2e/edz-panel-verify.mjs .scratch/ads .scratch/orig/F{17,18}.edz
python3 scripts/e2e/edz-score.py .scratch/report .scratch/converted.jsonl .scratch/hir.jsonl .scratch/orig.jsonl
```

Add `--require-90` to the [scorer](../../scripts/e2e/edz-score.py) to require universal success. It writes all four CSVs then exits with status 2 for this catalog. Invalid evidence fails separately. The ordinary mode reports exceptions and returns success after a complete audit.

Local checks passed for 432 mapper tests, 40 worker tests, 13 CLI tests and 17 verifier tests. The 497 outputs had zero validation errors and 265 drawing warnings. All 397,065 embedded SVG fragments parsed. F17 and F18 matched 5,335 panel vertices and endpoints. A second conversion without extension remarks retained the native material fields, rows and resources on all 497 inputs. Fourteen representative CLI conversions matched the WASM material and picture records. No live Eleace import was run.
