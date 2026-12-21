# Phase 8 · Part variants, assembly quantities and catalog text

[Per-file data and sources](phase8-files.csv) · [OpenECraft model](openecraft.md) · [ADS evolution](ads-evolution.md) · [Phase 7](phase7.md)

**23 original EDZ exports produced 98 matched materials.** Each source part had one variant. All 24 nested property records and all 803 language entries survived the comparison with the saved ADS. The public search did not locate an original manufacturer EDZ with sibling variants or assembly quantities. Those two cases remain open for manufacturer validation.

## Evidence by source

| Input group | Files | Materials | Use in this report |
|---|---:|---:|---|
| ABB, Pilz and Siemens, F00–F01 and F03–F19 | 19 | 94 | Same original exports as Phase 7, including the supplied ACS510 |
| Phoenix Contact, F69–F72 | 4 | 4 | Original public EDZs from [these examples](https://github.com/ynuwenhof/TINF22F_Team4_EDZ_Viewer_and_Converter/tree/80c29dd3db1eda7636fa19d2cb88c03a6f5f4d30/examples) |
| Murrelektronik, F73 | 1 | 1 | Repacked the 10 files under the published MURR directory, preserving paths and contents. Counted separately. |
| Public demo XML, D01 | 1 | 6 | Wrapped the [unchanged demo XML](https://github.com/Canary-ECAD/bochica/blob/ee3420d11b2fc46420025043d59d9aa6fc4feeff/packages/eplan/src/fixtures/parts-sample.xml) as an EDZ. DEMO.TB-10 contains variants 0 and 1. |
| Derived assembly, D02 | 1 | 4 | Generated from F69 and F70 using the [fixture script](../../scripts/e2e/edz-phase8-fixture.py). Two synthetic part identities, two variants each. |
| Earlier controls, F02 and F20–F68 | 50 | 52 | One demo and 49 simulator files. Excluded from manufacturer totals. |

The CSV includes source links and SHA-256 values of the exact inputs. For repacked and generated files the hash identifies the test container. All runs use the local OpenECraft reader, WASM and the ADS 1.0 mapper with macros, name precedence and extension remarks enabled.

## Results for the 23 original exports

| Independent check | Matched / supplied | Where to look |
|---|---:|---|
| Part and variant pairing | 98 / 98 | Material and scoped source identity |
| Ordered nested records | 24 / 24 | 16 Siemens `userproperty` and 8 Phoenix Contact `freeproperty` records |
| Readable property values | 24 / 24 | Material `specification` |
| Referenced property definitions | 16 / 16 | Exact attributes, translated display names and descriptions attached to the corresponding property |
| Description and note fields | 246 / 246 | Structured text by XML scope and field |
| Language entries | 803 / 803 | 675 entries tagged with 19 locales, plus 128 neutral entries |
| Secondary material names | 71 / 71 | Preferred DESCR2 → `name2`. The original exports supplied no DESCR3. D02 tests `name3`. |
| Nonzero technical variant values | 303 / 303 | Labeled specification text |
| Original product photos | 98 / 98 | SHA-256 match against the selected image resource |
| Qualified accessory links | 6 / 6 | Six external F03 rows with their original positions |
| Terminal slots | 2,079 / 2,079 | 2,026 numbered or labeled and 53 plug-only slots |
| Schematic and panel views with content | 399 / 399 and 90 / 90 | Includes 79 schematic views with graphics alone |

Before Phase 8 the same 23 inputs had no structured property rows or language entries and no secondary names. Raw part and variant strings were already retained. Phase 8 changed specification text on 18 materials. All 1,950 prior function rows and resources for the original 19 files were unchanged.

### Which text is usable in ADS

OpenECraft selects US English, British English, German, neutral text, then the first nonempty alternative. The converter keeps each original description or note field alongside the ordered translations in `otherAttributes.edzImport.eplanSource.{part,variant}.localized`. Repeated codes and the neutral code `??_??` remain distinct. Of the 246 fields, 125 carry more than one named language. Entry counts exclude translations on property definitions.

`properties` retains kind, position and ordered attributes, including vendor data. An identifier links only to a unique definition. F69 shows `eCl@@ss (9.0): 27210901` and `Free property 95: 300`. The version string stays exactly as supplied. F73 separately verified eight nested properties, four definitions, the original TRUE/FALSE tokens, four language entries and one secondary name.

### Additional terminal findings

[OpenECraft's parts reader](openecraft.md) applies a plug to each designation. The adapter uses the source XML boundaries when a plug contains spaces or the two designations differ by a trailing dot. On the four Phoenix Contact inputs the matched count rose from 37 to 45 of 45 slots. On F73 ten dual-ended rows now preserve 20 of 20 slots, up from zero. F73 remains outside the 23-file total.

Of 2,054 function templates in the original exports, 1,984 matched without an approximation flag, 66 remain approximate and four are unmatched. Each Phoenix Contact part has one pinless `700/99/1` template with no confirmed ADS equivalent. The source record is retained. No terminal was fabricated. The 20 earlier source-number differences in the identity check also remain. The [90% goal](README.md#what-counts-toward-90) requires per-file evidence across all applicable groups.

## Component and variant tests

D01 has five source parts and six materials. The two DEMO.TB-10 records have independent package keys. Its original demo references missing macros and images, so it is suitable for identity checks only.

D02 uses the public electrical data and function templates of F69 and F70. The fixture assigns synthetic identifiers, places catalog fields and free properties on their matching variants and creates assembly positions. This tests the converter's interpretation of `assemblyposition`, `componentposition`, `quantity` and `count`. The exact conventions used by other EPLAN exports need confirmation.

| TEST.KIT variant | Inherited positions | Own positions | Quantities in saved order | Local targets |
|---|---:|---:|---|---:|
| 1 | 3 | 1 | `2`, `1,50`, `0`, `1` | 3 |
| 2 | 3 | 2 | `2`, `1,50`, `0`, `2`, absent | 3 |

All nine effective occurrences produced separate standard `componentGroupItems` rows on materials with `componentGroup=true`. All eight explicit quantities matched in readable text and metadata. Both external occurrences and the ambiguous reference without a variant kept their source numbers. Six unambiguous targets received exact package keys. The converter never expands a quantity into duplicate rows.

The default `edzImport.componentRows` joins a row by `clientId` to its scope and zero-based index in `component_positions`. A missing quantity stays absent. If both nonempty quantity attributes disagree, the converter reports a conflict and retains both raw attributes. A missing part number is reported and the source row remains in metadata. Disabling remarks keeps standard child rows, name fields and specification text. The full translations, raw qualifiers and precise variant links depend on remarks. [Proposed ADS changes](ads-evolution.md#phase-8-proposals-for-components-properties-and-languages) cover the remaining limits.

## Reproduce locally

Use the [Phase 4 prerequisites](phase4.md#reproduce-locally). Name local copies of the public Phoenix Contact 2320034 and 2320102 files F69.edz and F70.edz. Use fresh output paths. The script does not download data.

```sh
mkdir -p .scratch/phase8-test
python3 scripts/e2e/edz-phase8-fixture.py F69.edz F70.edz .scratch/phase8-test/D02.edz
node scripts/e2e/edz-coverage.mjs .scratch/phase8-test/out F69.edz F70.edz .scratch/phase8-test/D02.edz
python3 scripts/e2e/edz-coverage.py --check-catalog .scratch/phase8-test/out F69.edz F70.edz .scratch/phase8-test/D02.edz
```

For F73, place the published manifest at the ZIP root beside `items/`. For D01, use `manifest.xml` containing `<manifest/>` and the unchanged demo as `items/partxml/test.part.xml`. The XML SHA-256 is `952026ecb263120ab3d59ddd32c0c335d543ddd040bcbc673942deccc2a746ae`. Packaging timestamps or compression can change the container hash.

The verifier checks ordered source fields, complete labels, qualifiers, target keys and quantities in the reopened ADS. It rejected eight modified copies covering an incorrect quantity, wrong sibling, invented default, wrong secondary name, altered decimal spelling, lost translation, reordered properties and a removed definition. It checks recognized source elements. An unknown XML structure still requires manual inspection.

All 76 ADS files reopened with zero validation errors. The 30 warnings identify drawings without symbol primitives. All 181,480 SVG fragments parsed. Native CLI and WASM material data agreed on F03, F15, F69, F73, D01 and D02. F73 had one layout coordinate rounding difference of 0.000004 mm in SVG. These are offline file checks. No Eleace import or re-export was performed.
