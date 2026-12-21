# Phase 7 · Variant data, product photos and accessories

[Per-file results](phase7-files.csv) · [Sources and hashes](phase4-files.csv) · [Previous results](phase6.md) · [ADS evolution proposals](ads-evolution.md)

The reopened ADS packages contain **299 labeled variant values, 94 original product photos and six external accessory references**. These results cover 94 materials from the same 19 ABB, Pilz and Siemens exports as Phase 6. The comparison excludes 49 simulator packages and one demo.

| Independent EDZ to ADS check | Phase 6 | Phase 7 | Stored in ADS 1.0 |
|---|---:|---:|---|
| Nonzero variant values in labeled specification text | 0 / 299 | 299 / 299 | Material `specification` |
| Original product images, matching SHA-256 | 89 / 94 | 94 / 94 | Referenced picture resource |
| External accessory target numbers | 0 / 6 | 6 / 6 | `otherAttributes.accessoryItems` |
| Accessory source attributes linked to the correct row | 0 / 6 | 6 / 6 | Optional `edzImport` metadata |

## Variant properties

Specification text changed on 53 materials in 16 files. The mapper reads only the current XML variant, labels each supported value and keeps the source spelling, including decimal commas, units and multiline text. The variant number identifies the group. For example, F15 contains `Variant: 1 · Connection cross-section: 1,5 mm²`. The 95 existing ACS510 note values and 19 series associations remain intact.

| Source property, omitting P_ARTICLE_ | Values | Source property, omitting P_ARTICLE_ | Values |
|---|---:|---|---:|
| PLCTYPE | 48 | PLCOBJECT_DESCRIPTION | 42 |
| VOLTAGETYPE | 40 | CONNECTIONCROSSSECTION | 38 |
| PLCSTATIONTYPE | 37 | POWERDISSIPATION | 35 |
| VOLTAGE | 32 | PLCISCPU | 15 |
| CHARACTERISTICS | 5 | SYMBOLFILE | 3 |
| SYMBOLNUMBER | 2 | ELECTRICALCURRENT | 1 |
| PLCISBUSCOUPLER | 1 | **Total** | **299** |

The denominator follows the [Phase 4 inventory](phase4.md). It excludes the variant ID, blanks, literal zero, and identity and measurement fields checked separately. The new check requires a full label and value plus the matching variant ID. A voltage or the number 1 occurring elsewhere cannot satisfy it. Specification text is readable and searchable. ADS 1.0 does not give these values individually typed fields. The original XML scopes retain blanks, zeros and unrecognized keys when extension remarks are enabled.

The manufacturer files each have one variant per part. A separate synthetic EDZ with two parts and two variants each produced four materials. All six nonzero properties and five effective accessory occurrences matched. Siblings sharing a source identity with distinct explicit variant IDs receive separate package keys and resource names. Order and material numbers stay unchanged. A regression test checks that repeated PE links reference the correct sibling.

## Original product photos

| File | Material | Reason for earlier substitution | Original SHA-256 prefix |
|---|---|---|---|
| F10 | 6ES7212-1BG50-0XB0 | PNG above 2 MiB | `ea00adbe8a4265` |
| F10 | 6ES7214-1BH50-0XB0 | PNG above 2 MiB | `01e6cd93f6d2de` |
| F11 | 6ES7212-1HF50-0XB0 | PNG above 2 MiB | `1aac60d3cc624f` |
| F11 | 6ES7214-1AF50-0XB0 | PNG above 2 MiB | `4edf4bc8f74a59` |
| F15 | 6EP3333-4SC00-3AX0 | Same JPEG bytes as another PM1207 filename | `cdeacf7b7f4439` |

The browser profile now allows 3 MiB per product image when the attachment role, MIME type and PNG or JPEG signature agree. Other ordinary attachments retain the 2 MiB cap. The 48 MiB total inline budget, 3D limits and metadata-only profile are unchanged. Native product pictures retain their 8 MiB cap.

The reader records each part's own picture filename and effective asset ID after byte comparison. The mapper selects a unique resolved manifest picture, checks its owner binding and requires available image data. An unavailable or ambiguous original produces a diagnostic and uses the existing fallback path. The inventory decodes the embedded picture and compares its full SHA-256 with the source archive. The 94 matches count material associations, including identical files used by different parts.

## Six external accessories

F03 contains one relay, `SIE.3SK1211-1BW20`. Each source position names variant 1, part type 1 and `necessary="0"`. The converter preserved these six optional references without adding materials.

| Position | Source part number | ADS client ID |
|---:|---|---|
| 1 | SIE.3ZY1321-2AA00 | accessory1 |
| 2 | SIE.3ZY1212-2BA00 | accessory2 |
| 3 | SIE.3ZY1212-2DA00 | accessory3 |
| 4 | SIE.3ZY1311-0AA00 | accessory4 |
| 5 | SIE.3ZY1121-1BA00 | accessory5 |
| 6 | SIE.3ZY1121-2BA00 | accessory6 |

Each native row has a `materialNo` and a distinct `clientId`. For an unambiguous local target, the mapper uses the target material number. Missing and ambiguous targets keep the full source number. No private database ID is invented. By default, `edzImport.accessoryRows` connects the client ID to the scope and zero-based index of the original `accessory_positions` record. The record preserves all supplied attributes. A local target also has a package reference. Disabling remarks retains the native target rows, specification text and photos but loses these source qualifiers.

## Reproduction and limits

Use the [Phase 4 setup](phase4.md#reproduce-locally) on this revision, a fresh output directory, the same source hashes, macros, name precedence and extension remarks. Reopen the ADS with the [independent inventory](../../scripts/e2e/edz-coverage.py). Compare `variant_in_spec` to `variant_values`, `originals` to `images`, and both `target_match` and `accessory_qualified` to the corresponding source counts. Inspect `details[].variant_fields`, `picture` and `accessory_links` for individual evidence. Count inherited part accessories once per effective material variant, consuming a different row for each occurrence.

All 69 files reopened with zero validation errors. The 24 warnings concern multi-line drawings without symbols. All 180,929 SVG fragments parsed. Compared with Phase 6, the 1,950 function rows and resource payloads for 395 schematic views and 86 panels were unchanged. All 2,034 supplied terminal slots still matched. The 66 approximate functions, 75 drawing-only views and 20 source-number differences in the identity check remain open.

A second full conversion matched the first across all 69 unpacked ADS files after removing the export timestamp. The native CLI and browser converter agreed on variant, image and accessory evidence for F03 and F15. Four negative checks caught a missing accessory, a flipped required flag, a mislabeled CPU value and an incorrect picture reference.

The [overall 90% target](README.md#what-counts-toward-90) still needs broader evidence. No live Eleace import was performed. Real multi-variant libraries, localized fields, secondary photos and assembly quantities need more samples. The [separate ADS document](ads-evolution.md) specifies the importer checks for variant identity and accessory qualifiers.
