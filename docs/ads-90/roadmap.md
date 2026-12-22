# EDZ → ADS conversion roadmap

[Scope and coverage rules](README.md) · [Download a per-file worksheet](EDZ-ADS-90-scorecard.xlsx?raw=true)

**Deliverable.** One EDZ in, one validated ADS out, with a clear list of anything omitted, approximated or preserved only in remarks. Conversion stays local and independent of the EPLAN runtime.

## Work in order

| Step | Work | Done when |
|---|---|---|
| 1. Account for the source | Inventory part numbers, variants, properties, effective templates, terminal slots, 2D views, images and relationships before mapping. Flag unreadable files or entries. | Every part and variant has a source record. Missing source counts are visible. |
| 2. Improve the mapping | ACS510 now exports 19 series links, 95 ratings in specification text and 19 device boxes as native symbols. Retain source conflicts and distinguish descriptive roles from dedicated definitions. | Each source item has a matching ADS field or resource, or a specific reason for a fallback. No invented terminal numbers or merged duplicate labels. |
| 3. Preserve 2D resources and part associations | Match each referenced macro variant, picture, layout and component to the right material. Check scale, orientation, captions and quantities. | All emitted references resolve. Every skipped or substituted resource is reported. |
| 4. Validate and compare | Reopen the generated ADS, compare it with the source inventory and repeat on representative EDZ files from different manufacturers. Spot-check a material in Eleace when available. | Report the six group rates for each file, missing items and import findings separately. Claim 90% only for a tested set that meets the [coverage rules](README.md#what-counts-toward-90). |

## Strict native coverage

The [23-file comparison](reference-views/coverage-threshold.csv) brings the strict result to 475/497 (95.57%). The remaining 22 files contain 63 contactless drawings. Two also have unresolved installation choices.

1. In Eleace, verify that [the labeled layouts](reference-views/coverage-drawings.csv) remain selectable after import, A is still the mounting default and no placement adds a contact. Request explicit contactless drawing support as described in [ADS evolution](ads-evolution.md).
2. Reopen HIR.943874001 and check that the enclosure systems candidate coexists with three distinct four-contact transfer groups. Confirm the mechanical role with the catalog maintainers.
3. Compare [the AC and DC fixtures](reference-views/coverage-modes.csv) to the default dual-rated selection. Grounding decisions still need manufacturer evidence for the [14 PE/FE conflicts](reference-views/coverage-functions.csv).

## Native 2D baseline

The [earlier audit](native-2d/README.md) covers the same 497 inputs as the [baseline](coverage.md). The converter placed symbols in 458 more views and recovered 122 references. The 77 pinless drawings remain a separate category. There are 17 files below the 90% threshold, including six with unrendered project tags and 12 with function issues. F18 is in both sets.

1. Check [the recovered objects](native-2d/coverage-references.csv) after importer editing and re-export. Confirm generic network sockets, grouped terminals, boxes and rotated labels retain their positions. Preserve the material rows.
2. Test the [ADS proposals](ads-evolution.md) against the 77 pinless resources, 16 reconstructed outlines, 53 deferred tags and 36 secondary image links. Only fill tags from explicit project values.
3. Keep the 37 descriptive roles, 14 PE/FE conflicts and 12 dual-rated pins visible until dedicated definitions or manufacturer evidence support a unique mapping. Expand the original exports with assemblies that supply component quantities.

## Phase 16 and catalog completion

[Reopened ADS checks](phase16.md) cover the final 63 gaps and 299 previously approximate templates. The [file table](completion-files.csv) lists results for the 474-file Hirschmann split and 23 original exports. No template in either set lacks a representation. The converter still marks 12 Hirschmann pins for review and preserves 18 source meanings through descriptions. The separate [ADS proposals](ads-evolution.md) describe how a future importer can preserve the distinctions.

Keep the checked inputs as regression cases. A new manufacturer sample with actual component quantities, a new ADS catalog, or a re-export from Eleace would provide evidence beyond these file-level checks. The existing assembly control is synthetic. No additional conversion phase is required to run this version.

## Phase 15 findings

[Phase 15](phase15.md) recovered all [297 power rows](phase15-rows.csv) in [133 files](phase15-files.csv). Keep the six `N/-` ratings marked for review until ADS can express both possible roles. Unflagged function candidates reached 4,156 of 4,518 (92.0%) for this catalog.

Next, review the 35 `430/1/1` and 13 `1302/99/1` templates against their physical designations and original macros. Together they account for 48 of the 63 remaining gaps. Track the 299 approximate rows separately, starting with 216 `300/2/5` records. Recheck both ends of any dual AC/DC input before changing the positive side.

## Phase 14 findings

[Phase 14](phase14.md) recovered all 392 cable templates. Keep [the 98 cable parts](phase14-files.csv) as a regression set. Next, investigate the 215 unmatched `300/2/7` templates. Review their power designations and check the related `300/3/7` records separately before selecting native ADS entries. Of the other unmatched templates, 66 are `300/2/1` and 35 are `430/1/1`. The 293 approximate mappings remain a separate task.

## Phase 13 findings

[Phase 13](phase13.md) recovered 1,712 switch ports. Retain the [174-part regression set](phase13-files.csv) and the [19 cases without an exact drawing match](phase13-review.csv). The same 98 files each have three unmatched `4/1/4` templates and one unmatched `400/1/1`. Together they account for 392 of the 752 remaining gaps. Verify their definitions and label semantics before emitting any new rows. Check `300/2/7` separately (215 unmatched). Track the 293 approximate templates independently.

## Phase 12 findings

[Phase 12](phase12.md) verifies all 1,258 connector templates on the 135 affected parts. Keep the [405 variant records](phase12-variants.csv) as a regression set. At that point 1,712 of 2,464 unmatched templates had code `300/4/5`, addressed in Phase 13.

## Phase 11 findings

[Hirschmann results](phase11.md) establish sibling identity for 135 manufacturer parts in split EDZs. The next step at that point was to verify `103/1` plug definitions and `101/2` contact roles, then test the 1,258 templates and 988 supplied terminal labels across variants `1` and `CS`. Keep `NFD` empty. Check all 18 photo discrepancies. A manufacturer assembly with explicit per-component quantities and pin-specific PE/FE documentation remain outstanding.

## Phase 10 findings

[Phase 10](phase10.md) verifies all 33 qualified function records. Keep the 14 source discrepancies visible. The available manuals establish one exact FE label and ten ground pins. Obtain the later G2 CPU 1216 and 1217 and CSM 1277 pin tables before classifying the remaining three. Test the [four proposed ADS definitions](ads-evolution.md) with importer support. Qualify independent manufacturer packages with `--require-variants` and `--require-quantities` before counting either case as tested.

## Phase 9 findings

[Phase 9](phase9.md) accounts for the 66 approximate and four unmatched templates in Phase 8. Keep the [14 PE/FE conflicts](phase9-rows.csv) visible pending manufacturer confirmation. Test the 19 symbols with described roles on a future ADS round trip. Track [format changes](ads-evolution.md) separately. The remaining manufacturer evidence gaps are sibling variants and assembly quantities. Validate each against an independent source export.

## Phase 8 findings

[Phase 8](phase8.md) adds four original Phoenix Contact packages and a separately repacked Murrelektronik export. All 24 nested properties and 803 language entries matched across the 23 original EDZs. The assembly control retained nine occurrences and eight supplied quantities. The [OpenECraft comparison](openecraft.md) explains the source model and verified plug handling.

Next, validate sibling variants and assembly quantities on independent manufacturer EDZ files. Compare the exact XML tags and quantity semantics before extending the mapping. Phase 9 covers the four pinless `700/99/1` templates and the 66 approximate functions. Keep quantity, translation and property format proposals in [ADS evolution](ads-evolution.md).

## Phase 7 findings

[Phase 7](phase7.md) restores the five substituted images and all six external accessory references. All 299 nonzero variant values are readable in the specification. Use the [per-file results](phase7-files.csv) to check regressions. Keep typed properties, stable variant identity and accessory qualifiers in the [ADS evolution plan](ads-evolution.md).

## Phase 6 findings

[Phase 6](phase6.md) accounts for all 141 previously missing functions and 125 missing slots in the saved files. The [baseline](phase6-files.csv) records 66 approximate mappings including 27 in F19 and F05. See [Phase 9](phase9.md) for the review. An exact subtype requires a confirmed source definition and a corresponding ADS target. Check whether the importer preserves the 53 unnumbered plugs as proposed in [ADS evolution](ads-evolution.md).

## Phase 5 findings

The [Phase 5 comparison](phase5.md) accounts for all 217 schematic and two panel variants missing in [Phase 4](phase4.md). Review the 75 drawings without symbols, especially the 31 overviews with a measured frame and no decoded terminals. Test the [separate ADS proposals](ads-evolution.md) for view links and geometric anchors. Check scale, captions and orientation on import.

## Earlier source data requirements

Next, test real multi-variant exports and assemblies with quantities. Compare variant selection, shared order numbers and repeated relationships. Audit 16 nested user-property records, localized values and the 20 cases where the order number replaces the source part number. Repeat the six-group checks per file before claiming 90% coverage.

## Run a local conversion

For ACS510, the [source comparison](README.md#what-we-verified) now covers all 1,596 drawn terminal occurrences. The converter matches the 76 repeated PE occurrences by checking both the source template groups and their geometry across views.

With the [CLI installed](../rust-usage.md), replace `input.edz` with your file. The first command records the source for comparison. The second includes supported 2D macros and original values in remarks. The last checks the output.

```sh
edz extract input.edz -o source.json
edz convert input.edz --macros --remark -o output.ads
edz validate output.ads
```

1. Compare the source inventory against the original archive and check for skipped data. The extracted JSON can itself be incomplete.
2. Confirm all part numbers and variants correspond to the right materials. Inspect the ADS fields, feature rows and referenced resources. A successful validation only confirms the checks performed by the validator.
3. Fill one worksheet per EDZ. Enter each source item in exactly one outcome. Count a correct native mapping first, then an approximation, then a value kept only in remarks. The worksheet calculates the remaining gap.
4. For a failed item, record the part number, source field or object, expected value and actual ADS result. If the file is correct but the imported value differs, record an importer issue separately.

Keep the source and generated files local. The remarks can contain manufacturer-specific data. The [developer guide](../development.md) describes the current reader and mapper limits.
