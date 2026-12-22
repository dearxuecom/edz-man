# EDZ → ADS conversion report

**[Current strict results](reference-views/README.md)** · [23 files](reference-views/coverage-threshold.csv) · [77 diagrams](reference-views/coverage-drawings.csv) · [27 templates](reference-views/coverage-functions.csv) · [AC and DC tests](reference-views/coverage-modes.csv) · [Excel review](reference-views/EDZ-ADS-23-review.xlsx?raw=true). **475/497 (95.57%)** pass. The remaining 22 files have contactless drawings. Two also have dual-rated inputs.

**[Previous 28-file review](pinless-review/README.md)** · [28-file comparison](pinless-review/coverage-threshold.csv) · [77 drawings](pinless-review/coverage-drawings.csv) · [48 templates](pinless-review/coverage-functions.csv) · [497 files](pinless-review/coverage-files.csv) · [Excel review](pinless-review/EDZ-ADS-28-review.xlsx?raw=true). Five more files passed, bringing the strict result to **474/497 (95.37%)**. Twenty-three files and 27 function templates remain under review.

**[Previous 34-file review](strict-gaps/README.md)** · [53 device labels](strict-gaps/coverage-tags.csv) · [63 templates](strict-gaps/coverage-functions.csv). Six additional exports passed at that stage. The saved source labels are editable and do not automatically renumber.

[Conversion roadmap](roadmap.md) · [Download the coverage worksheet](EDZ-ADS-90-scorecard.xlsx?raw=true) · [ADS 1.0 file structure](../spec/ea-part-structure.types.ts)

**[Strict native coverage](strict-native/README.md)** · [497 files](strict-native/coverage-files.csv) · [77 pinless groups](strict-native/coverage-pinless.csv) · [36 picture associations](strict-native/coverage-pictures.csv). Strict coverage reached 463 of 497 files (93.16%). All 36 supplemental images have native links. The 77 grouped illustrations remain outside the electrical-symbol count.

**[Native editable 2D conversion](native-2d/README.md)** · [535 views](native-2d/coverage-views.csv) · [122 recovered references](native-2d/coverage-references.csv) · [497 file results](native-2d/coverage-files.csv). Of 855 schematics, 778 now contain placed symbols. Another 77 have pinless artwork. Across files, 480 pass all applicable groups and 445 pass with the stricter symbol and picture requirements.

**[Previous 497-file coverage audit](coverage.md)** · [Per-file scores](coverage-files.csv) · [Field inventory](coverage-fields.csv) · [Exceptions](coverage-review.csv). All six pooled rates exceed 90%. Across individual files, 466 passed every applicable group and 31 need review. Only 320 of 855 schematics contain ADS symbols. When schematic symbols and native picture links are required, 282 files pass.

**[Phase 16 and remaining catalog checks](phase16.md)** · [48 requested templates](phase16-rows.csv) · [314 other rows](completion-rows.csv) · [497 file results](completion-files.csv). All 4,518 Hirschmann templates and 3,989 slots have a saved representation. The 4,488 unflagged candidates exclude 18 rows with a descriptive fallback and 12 dual-rated supply pins. See the [ADS proposals](ads-evolution.md) for the remaining type limitations.

**[Phase 15 · Hirschmann power connections](phase15.md)** · [133 parts](phase15-files.csv) · [297 rows](phase15-rows.csv). All 297 have saved power rows and matching multiline objects. Six `N/-` rows retain an explicit review note and count as approximate. Across all 474 files, 4,156 of 4,518 templates (92.0%) have unflagged native candidates.

**[Phase 14 · Cable definitions and conductor fields](phase14.md)** · [98 parts](phase14-files.csv) · [392 rows](phase14-rows.csv). The converter now writes 98 cable definitions and 294 cores, including 291 with verified cross-sections. The other three retain their colors without a size. Across 474 files, 3,865 of 4,518 templates have native candidates, 293 remain approximate and 360 remain unmatched.

**[Phase 13 · Native Hirschmann switch ports](phase13.md)** · [174 affected files](phase13-files.csv) · [19 drawing exceptions](phase13-review.csv). All 1,712 `300/4/5` ports now have native rows. The 101 plug-only rows keep a null pin. Across 474 files, 3,473 of 4,518 templates have native candidates, 293 remain approximate and 752 remain unmatched.

**[Phase 12 · Native Hirschmann connector rows](phase12.md)** · [405 variants](phase12-variants.csv). All 1,258 affected templates now map to native ADS rows, including 264 PE contacts. All 988 labels survive with remarks disabled. At this baseline, 2,464 templates remained unmatched across the split catalog.

**[Phase 11 · Hirschmann variants and Siemens earth pins](phase11.md)** · [474 files](phase11-files.csv) · [13 terminal checks](phase11-earth.csv). All 405 sibling records kept their identities. At this baseline, 1,258 connector templates remained in source metadata only. No manufacturer assembly quantities were found. All 13 conflicting signals were located at X80.2 and still require classification.

**[Phase 10 · Function roles and manufacturer evidence](phase10.md)** · [19 function details](phase10-functions.csv) · [14 earth checks](phase10-earth.csv) · [Per-file results](phase10-files.csv). The optional extension now carries structured roles and connection counts. One Siemens table confirms the FE label. Ten diagrams show GND and three cases lack a pin table. The 23 original exports still lack sibling variants and assembly quantities.

**[Phase 9 · Function template review](phase9.md)** · [70 rows](phase9-rows.csv) · [Per-file results](phase9-files.csv). All 2,054 original templates have a corresponding row or box. Of the 70 reviewed, 37 use matching definitions, 19 use a native symbol and a description, and 14 retain a conflict between the PE definition and FE signal. The [ADS proposals](ads-evolution.md) address these distinctions.

**[Phase 8 · Part variants, quantities and multilingual text](phase8.md)** · [Per-file results](phase8-files.csv) · [OpenECraft model](openecraft.md). The 23 original exports contain 98 matched materials, 24 nested properties and 803 language entries. The assembly and sibling variant results come from separate controls. Independent manufacturer validation remains open.

**[Phase 7 · Variant properties, photos and accessories](phase7.md)** · [Per-file results](phase7-files.csv). The saved ADS files contain 299/299 nonzero variant values in labeled text, 94/94 original product photos and 6/6 external accessory targets. The optional metadata preserves each position and required flag. See the [ADS proposals](ads-evolution.md) for the remaining format limitations.

**[Phase 6 · Functions and terminals](phase6.md)** · [Per-file results](phase6-files.csv). The 19 manufacturer exports have 1,939 unflagged candidates and 66 approximate mappings across 2,005 templates. All 2,034 supplied slots are accounted for in ADS, including 53 with a plug and no terminal number. Six files still fall below 90% on function candidates. See [ADS evolution](ads-evolution.md) for the import risk with plug-only rows.

**[Phase 5 · 2D macro results](phase5.md)** · [Per-file data](phase5-files.csv) · [ADS design proposals](ads-evolution.md). Across 19 manufacturer exports, 395/395 schematic variants and 86/86 panel variants have matching content. Of the schematics, 320 include symbols and 75 preserve graphics alone. The [Phase 4 baseline](phase4.md) and [source hashes](phase4-files.csv) keep 50 generated or demo controls separate.

**One job.** Convert an EPLAN Data Portal `.edz` parts library into a valid, importable `.ads` file locally, without an EPLAN installation. Preserve the supplied part data, images and supported 2D macros. Tell the user exactly what changed or could not be converted.

```text
EDZ archive → extract parts and resources → map to ADS 1.0 → validate ADS and report losses
```

The Rust reader uses OpenECraft. The TypeScript mapper produces `ea-part-ads` 1.0 as gzip-compressed JSON. The converter can run offline. An Eleace import is a separate compatibility check.

## What counts toward 90%

Use the original EDZ as the reference. Match every part and variant to the intended ADS material first. Then compare six groups of source data.

| Group | What to compare | One source item |
|---|---|---|
| Properties | Manufacturer, order number, model, descriptions, variant-specific values, technical values and units | One property in its original part or variant scope |
| Functions | Original function definition and its matching ADS feature, including functions without terminal numbers | One effective function template |
| Terminals | Number, signal description, direction, physical slot and owning function where present | One source terminal slot, counted once across drawings |
| 2D views | Schematic variants, symbols and panel layouts from the supplied macros, including orientation, scale and labels | One referenced representation and variant per part |
| Images | The correct product picture or additional image linked to its part | One source image association |
| Part relationships | Components, quantities, accessories, compatible parts and replacements | One source relationship including its type and quantity where supplied |

**Proposed measure.** For each file and group, divide the number of source items correctly represented in usable ADS fields or resources by the source count. Count each item once. Keep approximations, values found only in remarks and missing items separate. A picture of a terminal cannot count as terminal data.

Aim for **at least 90% in each applicable group**, with every part and variant accounted for and a valid ADS file. Record zero source items as N/A only after checking the source. Leave an unknown count pending. A failed extraction cannot shrink the denominator. Report results per file so a large package cannot hide a weak one. A claim across a sample set requires evidence for all six groups somewhere in the set. The [local audit](strict-native/README.md) measures these groups with the limitations listed there. **17 files need review under the regular rule and 34 under the strict rule.**

## What we verified

A fresh local conversion of the supplied ABB ACS510 EDZ using the [CLI](../../apps/cli/src/main.rs) produced a valid ADS 1.0 file with **21 materials**, 21 picture resources, 19 panel layouts and 19 window macros containing 57 views. The validator returned no errors or warnings.

| Observation | Result | Interpretation |
|---|---:|---|
| Physical files accounted for | 49 / 49 | 23 XML files, 19 EMA files and 7 JPEGs. The former count of 40 measured repeated photo and macro references. All 101 manifest entries resolved. |
| Part and variant attributes retained in remarks | 1,674 / 1,674 | All pairs matched the XML. Of 80 fields, 57 contained only zeros or blanks for this sample. A zero can be meaningful. |
| Positive dimensions, mounting areas and weights | 82 / 82 | Matched the product attributes in the ADS. This checks width, height, depth, area and weight wherever the source value was positive. |
| Templates parsed | 817 / 817 | 798 numbered or named connections with XML slot positions and 19 device boxes without a terminal designation. Previously only the 798 connections were classified. |
| Designated connections written as material features | 798 / 798 | Every connection has its own row. The 19 remaining templates describe boxes without a terminal number. |
| Device boxes written as native symbols | 19 / 19 | With 2D macros enabled, the primary view of each drive has a `SPECIAL/DC` symbol. The 57 views together contain 57 placements of those 19 boxes. |
| Material photos matching the source file byte for byte | 21 / 21 | Previously 0 / 21. The seven original JPEGs are shared across 21 materials. |
| Product series links | 19 / 19 | Each drive uses `seriesName` and `seriesRefKey`. One ACS510 series is shared under ABB. The two control panels have no series in the EDZ. |
| Rating values in material specification text | 95 / 95 | Input voltage, rated power, output current, phase count and protection rating share one `specification` string per drive. The original labels and units survive. ADS 1.0 has no separate typed fields for these five values in the documented material schema. |
| Schematic views written | 57 / 57 | This checks the count. Compare geometry and labels separately. |
| Panel placement objects retained | 19 / 19 | The layout graphics already existed. Each layout now retains its source placement record in `edzImport.sourceViews`. |
| Drawn terminal occurrences with a unique feature link | 1,596 / 1,596 | The original 1,520 links are unchanged. Matching the phase groups resolved 76 occurrences of 38 protective earth terminals in views A and B. |

For `ACS510-01-012A-4`, the series is `ACS510` and the material specification reads `输入电压: 380...480 volts · 额定容量: 5.5 kW, 7.5 hp · 输出电流: 11.9 amps · 相位: 3 · 防护等级: IP21`. These fields and the native boxes survive with extension remarks disabled.

The boxes are part of independent window macros. Each connection point uses `boxGraph` to reference its box within the same view. Directly attaching a macro via `material.macroRefKey` would let the importer overwrite the material feature rows. The optional `edzImport.windowMacroRefKey` records the association. The 19 source macros still refer to ACS550 internally. The converter preserves these references and the ACS510 material numbers separately.

The two terminals retain the label `PE`. For this sample the XML sequence `U1 V1 W1 PE` ends at position 5, which corresponds to material row 4. The sequence `U2 V2 W2 PE` ends at position 9, corresponding to row 8. The device box occupies XML position 1 and has no terminal row. These row numbers come from the converted material. The converter verifies the phase labels and positions in each drawing, independent of the order of objects in the EMA file. Incomplete or inconsistent groups remain unresolved.

The mapping is inferred from source evidence. The EDZ contains no explicit cross-reference from a PE drawing object to a material row. Each affected ADS variant carries the converter's references in `content.extra.peRowLinks`, even when source remarks are disabled. The default remarks also include `windowPins[].featureRowId` and `peGroup` with the source position and phase labels. These are file-level associations. Eleace handling of this extension has not been verified.

The supplier role (19 drives) and package quantity (21 materials) remain in source metadata. The separate ABB address record's class and modification stamp are outside the part and variant attribute count.

To repeat the [ACS510 check](../../scripts/e2e/acs510-verify.mjs), build the WASM reader and mapper, then run `node scripts/e2e/acs510-verify.mjs /path/to/ACS510.edz`. The check runs locally and does not import into Eleace.

In the [earlier ten-file audit](../development.md), 1,145 of 1,202 templates produced rows. Removing 76 flagged approximations leaves 1,069/1,202 (88.9%). The mean of the ten individual file rates was 47.6%. Neither number proves that each resulting function was correct. See the worksheet's **Evidence** tab for the counts.

## What ADS could improve

The [ADS evolution document](ads-evolution.md) tracks schema and importer proposals, compatibility with ADS 1.0 and acceptance tests separately from converter changes.

Use the [existing ADS fields](../spec/ea-part-structure.types.ts) first. For each shortfall, inspect the source, the generated file and, where available, the imported material. Fix an extraction or mapping error in this repository. Request an ADS change only when the file format or importer prevents an accurate conversion.

| Priority | Problem to verify | Smallest useful change |
|---|---|---|
| 1 | Binding a macro can replace supplied function rows and lose descriptions, terminal levels or safety fields. | Preserve supplied fields during import. Link symbols and terminals to the original feature with a stable reference, including repeated labels. |
| 2 | A manufacturer field may survive only in `otherAttributes.edzImport`. | Map known ADS fields first. Support typed custom values with source identifier, language, unit and variant scope where a field is missing. |
| 3 | A component reference can lose its quantity. Extra images or macro variants can lose their material association. | Retain relationship type, quantity and target variant. Support multiple named resource references per material where necessary. |

The converter should carry PLC data already present in a part just like other catalog data. Generating wiring, assigning project addresses, building an editor, modelling 3D installations and reverse conversion are outside this plan.
