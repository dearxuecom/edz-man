# EDZ → ADS conversion report

[Conversion roadmap](roadmap.md) · [Download the coverage worksheet](EDZ-ADS-90-scorecard.xlsx?raw=true) · [ADS 1.0 file structure](../spec/ea-part-structure.types.ts)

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

Aim for **at least 90% in each applicable group**, with every part and variant accounted for and a valid ADS file. Record zero source items as N/A only after checking the source. Leave an unknown count pending. A failed extraction cannot shrink the denominator. Report results per file so a large package cannot hide a weak one. A claim across a sample set requires evidence for all six groups somewhere in the set. This is a proposed conversion target. **Overall coverage remains unverified.**

## What we verified

A fresh local conversion of the supplied ABB ACS510 EDZ using the [CLI](../../apps/cli/src/main.rs) produced a valid ADS 1.0 file with **21 materials**, 21 picture resources, 19 panel layouts and 19 window macros containing 57 views. The validator returned no errors or warnings.

| Observation | Result | Interpretation |
|---|---:|---|
| Source attributes retained in remarks | 1,674 / 1,674 | The original values are available for comparison. Native field coverage still needs checking. |
| Templates written as feature rows | 798 / 817 (97.7%) | The other 19 are box templates (`1303/1/1`) without terminal designations. Their original values remain in remarks. Check the box representation separately. |
| Schematic views written | 57 / 57 | This checks the count. Compare geometry and labels separately. |
| Drawn terminal occurrences with a unique feature link | 1,520 / 1,596 | Repeated PE labels account for 76 ambiguous occurrences. The same physical terminal can appear in several views. |

The [ACS510 source notes](../development.md) also identify ACS550 references in the 19 macros. Keep the source reference and flag the mismatch for review. A valid ADS can still contain inconsistent manufacturer data.

In the [earlier ten-file audit](../development.md), 1,145 of 1,202 templates produced rows. Removing 76 flagged approximations leaves 1,069/1,202 (88.9%). The mean of the ten individual file rates was 47.6%. Neither number proves that each resulting function was correct. See the worksheet's **Evidence** tab for the counts.

## What ADS could improve

Use the [existing ADS fields](../spec/ea-part-structure.types.ts) first. For each shortfall, inspect the source, the generated file and, where available, the imported material. Fix an extraction or mapping error in this repository. Request an ADS change only when the file format or importer prevents an accurate conversion.

| Priority | Problem to verify | Smallest useful change |
|---|---|---|
| 1 | Binding a macro can replace supplied function rows and lose descriptions, terminal levels or safety fields. | Preserve supplied fields during import. Link symbols and terminals to the original feature with a stable reference, including repeated labels. |
| 2 | A manufacturer field may survive only in `otherAttributes.edzImport`. | Map known ADS fields first. Support typed custom values with source identifier, language, unit and variant scope where a field is missing. |
| 3 | A component reference can lose its quantity. Extra images or macro variants can lose their material association. | Retain relationship type, quantity and target variant. Support multiple named resource references per material where necessary. |

The converter should carry PLC data already present in a part just like other catalog data. Generating wiring, assigning project addresses, building an editor, modelling 3D installations and reverse conversion are outside this plan.
