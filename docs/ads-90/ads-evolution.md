# ADS evolution for manufacturer parts libraries

[Phase 16 evidence](phase16.md) · [Phase 15 evidence](phase15.md) · [Phase 14 evidence](phase14.md) · [Phase 13 evidence](phase13.md) · [Phase 12 evidence](phase12.md) · [Phase 11 evidence](phase11.md) · [Phase 10 evidence](phase10.md) · [Phase 9 evidence](phase9.md) · [Phase 8 evidence](phase8.md) · [Phase 7 evidence](phase7.md) · [Phase 6 evidence](phase6.md) · [Phase 5 evidence](phase5.md) · [Conversion roadmap](roadmap.md) · [Current ADS 1.0 schema](../spec/ea-part-structure.types.ts)

**Recommendation for the next ADS revision**

Let a material reference a window macro while keeping its supplied function rows authoritative. Give each drawing an explicit purpose. This would allow one part to offer a usable electrical view, an overview drawing and multiple panel options without letting an illustration change its terminals.

This is a proposal for the ADS and importer maintainers. The shipped converter still emits ADS 1.0. The only new drawing metadata shipped in Phase 5 is the optional `content.extra.edzGraphic` described below. No live Eleace import or re-export was tested for this report.

## Findings from the 23-file review

The [saved ADS tests](reference-views/README.md) separate three outstanding design questions from the EDZ parser.

| Current behavior | ADS change to consider | Import and re-export test |
|---|---|---|
| 77 reference drawings share a layout resource with 461 mounting panels. Their purpose is in the description. | Add a native purpose field and direct material reference for illustrations. Give PLC outlines a contactless form. Exclude illustration dimensions from panel sizing. | Keep A as the mounting default. Place both HIR.943733102 references and preserve the original insertion point with zero terminals. |
| The M4-Power chassis uses the broad enclosure systems category. | Add a distinct powered chassis definition with an electrical frame and owned groups. | Reopen HIR.943874001 and retain the three four-contact groups, 36 internal transfer targets and source role. |
| Six dual-rated pairs require an explicit installation choice. Fourteen earth contacts have conflicting source fields. | Store allowed operating modes separately from the selected one. Keep the declared earth role, signal label and review state separately queryable. | Round-trip a mixed X1 AC and X2 DC selection while preserving both allowed ratings. Preserve PE and FE independently and never clear the warning on import. |


## Findings from the 28-file review

The [saved ADS results](pinless-review/README.md) isolate three importer and catalog changes worth testing. The converter continues to emit ADS 1.0.

| Evidence | Proposed change | Acceptance test |
|---|---|---|
| 22 files miss the strict view threshold. Both copies now share a reference point, but 63 of their views have no contacts. | Let a material reference a non-electrical drawing with a native selection area and insertion point. Preserve its group role without deriving feature rows. | Place both HIR.943733102 copies on one point. All 11 children must align. No terminal or feature row may appear. |
| The 13 variable contacts use concrete pin transfers. Eight voltage sources use the unique category. The 801 housing still depends on a note. | Give variable roles stable catalog keys, including a separate housing key. Preserve ordered slot membership across the material and symbol. Accept a source role independent of the drawing master. | Save and reopen HIR.943874001. All three four-pin groups and their 36 directed targets must survive. Searching for voltage sources must exclude the housing. |
| 26 library pins now show the source signal. The declared protection and dual supply alternatives still require review. | Retain a read-only declared role, a literal signal and a review state. Let two pins share mutually exclusive operating modes. | Reopen F10 with FE still visible alongside the PE warning. A GRS1042 import must leave AC and DC undecided on the same plug. |

## What the 34-file check still needs from ADS

The [local results](strict-gaps/README.md) separate the cases already representable in ADS 1.0 from the following proposed importer and catalog changes.

| Current limit | Proposed change | Acceptance check |
|---|---|---|
| Project identifier binding is unavailable in macro text. | Allow a binding to the owning device's display identifier, with a separate literal default that may contain `?` or a leading zero. Preserve the owner per text object. | Rename one of the two owners in an F10 overview. Only its label should change. F18 should retain `?Q` until assigned. |
| A drawing-only frame has no base contact. | Support an explicit non-electrical view type with reference point and group membership. Publish units for `designPointPosition`. | Place the backplane in HIR.943733102 at its outside origin. Select an F09 rack drawing without adding terminals or feature rows. |
| A material's symbol can override a more specific definition. | Resolve role and slot count independently. Support variable-arity points with ordered slot IDs and distinguish an empty slot from an absent label. | Search F18 for SH and check both ends. Keep HIR.943874001's four PE labels together after editing and re-export. |
| The DC symbol alone cannot identify a voltage source or housing. | Provide catalog keys for the two box roles. Permit a role with unspecified terminal count. | Find eight voltage sources by role. Exclude the HIR.943874001 housing from that query. |
| One supply role cannot represent two valid operating modes or an unresolved earth discrepancy. | Define mutually exclusive AC and DC choices shared by both pins. Keep declared protection, signal text and review status separate. | Switching one GRS1042 supply must update its mate only. All 14 PE/FE disagreements must remain visible until independently resolved. |

## Strict native coverage follow-up

The [497-file repeat test](strict-native/README.md) demonstrated two ADS 1.0 paths. The converter stores the original product photo as A and secondary diagrams on subsequent picture variants. It also converts each pinless view to a group of native lines, polylines, polygons and text. The following importer requirements still need live verification.

| Issue | Recommendation | Acceptance test |
|---|---|---|
| Readers may display or re-export only picture A. The current diagram role is carried by the variant description. | Preserve all picture variants and support a typed role, source document number and a designated default. | Import and re-export all 36 associations. Compare the selected default, material variant, label and image bytes. |
| A group is a graphical object. An independent macro can require an optional material link. | Allow a material to reference illustration windows without generating function rows. Retain ordered group membership and original unit transforms. | Reopen 77 windows, edit a child and move the group. Check that all 5,137 children remain associated and the material rows do not change. |

## Native 2D follow-up

The [current converter](native-2d/README.md) emits ADS 1.0 system graphs and separate artwork resources. The following changes would improve editing across importers.

| Observed limitation | Proposed ADS change | Acceptance check |
|---|---|---|
| The previous 77 pinless drawings depended on the optional `edzGraphic.artwork` link. | Allow a window to reference an embedded symbol by package key, letter and insertion point. Declare illustration-only use. | Edit and reopen all 77 with no synthetic contacts and the same 5,137 shapes. |
| 410 frames remain polygons, including 16 reconstructed from selection extents. | Give a frame a geometric origin independent of a DCP or PCP. Record whether a border was drawn or inferred. | Resize an empty frame. Its scope, origin and source status survive without adding a material row. |
| Generic network and optical symbols retain port names but lose specialized glyphs. Six sockets have one measured point and multiple logical terminals. | Support distinct port glyphs and an ordered list of logical slots per physical anchor. | Retain the literal range `1-8` and each F09 terminal list without creating extra pin positions. |
| 53 dynamic fields require project data. | Persist a typed placeholder with its position, orientation and value source. | Reopening the library preserves an empty placeholder. A supplied project value renders at the same position. |

## 497-file audit · Keep drawings, property types and attachments usable

The [measured results](coverage.md) separate saved content from editable structure. The following proposals require importer support. Existing ADS 1.0 files remain readable without these changes.

| Evidence | Proposed ADS behavior | Acceptance check |
|---|---|---|
| The baseline had 535 graphics-only schematics. 53 tag positions lack resolved text. | Link a material to a drawing by representation, variant and purpose. Keep electrical rows independent. Support a symbol instance, its ordered logical slots, measured pins, a coordinate frame and deferred tag bindings. | Opening a different view preserves all row IDs, label order and terminal counts. An ambiguous pin or a missing project value remains explicitly unresolved. |
| 37 roles need descriptions, 12 pins allow AC or DC, 14 records have conflicting PE/FE evidence. | Support typed roles, alternative ratings on a single contact and provenance for each supplied signal. | Both ratings survive without splitting one pin. A conflict retains both sources until resolved. |
| Only 7,211 of 19,941 checked property values use named fields. | Keep an independent source part number and scoped typed properties with original units, language and explicit presence for zero and false. | Sorting by a rating uses its numeric value. Changing the display language leaves the order number and variant identity intact. |
| 1,602 document references and 36 secondary picture associations | Allow ordered document and picture links with role, locator, language and optional local resource. Distinguish embedded content from external references. | A material retains its primary photo, each contact diagram and each numbered locator. Opening a package requires no external downloads. |

## Phase 16 · Preserve complete terminal groups and alternative ratings

The [48 reviewed rows](phase16-rows.csv) include a four-slot group on HIR.943874001 with `3`, `3.1`, `3.2` and `3.3`. All four signals read `PE`. The current converter stores one general device point, its complete ordered labels and its count. A general definition cannot express variable arity by itself. Give a device point an ordered list of designation and signal pairs, an explicit slot count and a stable type identifier. Keep the list when importing a part with a drawing. Test that the four-slot group stays together and the two-slot `+1` and `+2` on HIR.943662003 stay distinct.

The catalog repeats the antenna name `天线` at three levels. ADS already supports the unique `IEC_SYS_Symbol/ANT` pair. A stable identifier for a leaf would let importers keep the manufacturer’s function identity independently of a drawing symbol. Verify that HIR.BAT867 keeps `1` and `2` even when its multiline drawing uses `1a` and `1b`.

Both sides of the six dual AC/DC pairs now have a review note. The [row audit](completion-rows.csv) records six `L/+` and six `N/-` signals on four parts. Support the alternatives on both ends and retain the relationship between the two pins on a plug. A user should be able to see both ratings before selecting any operating mode.

For product photos, distinguish byte preservation from an equivalent display rendition. The BAT867 file named `.jpg` contains a TIFF. Its ADS PNG preserves the RGB samples and ICC profile. Recording the source format and digest alongside a rendition would let a consumer verify provenance and avoid promising recovery of the TIFF container.

## Phase 15 · Dual AC/DC ratings and unspecified contacts

[Six Hirschmann pins](phase15-rows.csv) carry `N/-` opposite `L/+` on the same connector. The [ADS catalog](../../packages/ads-mapper/src/system-catalog.json) offers neutral, negative and unspecified card power separately. Selecting just neutral or just negative loses one supported use. ADS 1.0 currently gets the unspecified definition, `N/-` in `linkPointDesc` and a review note in `featureDesc`. The optional extension flags the approximation.

Add a structured way to preserve a pair of alternative ratings on a connection, linked to its companion by plug and pin. Keep the manufacturer's signal text independent of the power family and allow an unknown role. The 66 unspecified card points include 22 labeled `n.c.` and 44 labeled `R1_in`, `R1_out`, `R2_in` or `R2_out`. For the latter, the source `idx1` also reads `n.c.`. A label alone cannot establish a contact type.

For acceptance, import and re-export HIR.GRS1030-16T9SM9Z9HHSE2SXX.X with both ratings intact and no forced polarity. Check HIR.MS20-0800SAAEHHXX.X. for distinct relay signals after attaching its drawing. These are proposed importer tests. Phase 15 changes the EDZ converter only.

## Phase 14 · Preserve cable columns when a macro is present

[The cable audit](phase14.md) confirms that ADS 1.0 already has fields for color or number (`cableColor`), cross-section or diameter (`cabDiameter`) and unit (`cabUnit`). The [current import paths](../development.md) differ. When the importer rebuilds function rows from a macro, those columns can disappear. Phase 14 avoids a synthetic macro binding on these parts.

A future importer should retain supplied material rows and attach drawing references without replacing the core list. Preserve the difference between cross-section in mm², diameter in mm and an unspecified measurement. Use HIR.934889083 to check that green-yellow remains first and each core retains `0,75 mm²` after a macro is attached. With HIR.942067101 the three sizes and units must remain absent. A color alone cannot determine a potential or terminal assignment.

## Phase 13 · Bus codes and ports without pin numbers

[The switch port checks](phase13.md) show that ADS 1.0 can carry the switch definition, plug, literal designation and description. The EDZ `plcbussystem` codes `0`, `4`, `9`, `24` and `26` only survive in the optional source templates. A future ADS revision could add a namespaced bus system field with a separate source value, including an explicit zero. Keep the protocol independent of the port role and of human-readable labels such as `USB`. No undocumented schema fields are emitted today.

An importer should retain `plugLocationAuto` on all 101 rows whose `linkPointIndex` is null. Test an export and reimport of HIR.942014002 with the part values kept authoritative. X101 and X102 should remain distinct unnumbered optical sockets, and X5 should retain the literal `1-8`. In HIR.942141020, a drawing shows USB pin 1 while the part supplies only X4. Preserve both representations and flag the discrepancy for review.

## Phase 12 · Connector contact identity

[The 135-part conversion](phase12.md) uses six unique definition names and three IEC system symbols. The existing ADS format can represent these cases. Three ordinary contact names each occur twice in the catalog. Name-only lookup is ambiguous, so the converter uses the library and symbol pair for 724 rows.

A future ADS reader could accept a stable, library-independent function key for contacts. Test the proposal by reopening HIR.14640 and HIR.931434001 after a symbol-library change. The reader should retain combined, male, female and PE roles, the supplied labels and the empty NFD variant. A missing symbol should identify the affected material and row explicitly. The current file checks do not establish how a live reader behaves.

## Phase 11 · Stable variant identity and empty templates

The [Hirschmann run](phase11.md) provides 135 manufacturer examples for the variant proposal. A consumer that uses the order number as its only key could merge all three variants. The ADS 1.0 files use separate package keys and preserve the original variant ID in optional source data. Live importer behavior remains untested.

| Proposed behavior | Acceptance check |
|---|---|
| Give a material a persistent source part and variant ID, independent of its displayed order number. Let component rows reference that pair with an explicit quantity. | Import and re-export HIR.14640 with three separate identities under order number 14640. Confirm that a missing quantity stays unspecified and that a sales pack never populates an assembly. |
| Preserve an explicit empty function list separately from an unavailable list. | Keep NFD empty while variants 1 and CS each retain five different source templates. |
| Keep connector mapping work in the converter until a catalog limitation is demonstrated. | Test the existing plug and contact definitions with the 988 terminal labels first. No ADS schema change is justified by the missing rows alone. |

## Phase 10 · Four missing definitions in ADS 1.0

The checked system catalog has no unique leaf for these combinations. The converter writes `edzImport.functionDetails` as optional evidence and keeps the existing library symbol and description usable by current readers. Adding new names to `resources.features` cannot create a system definition.

| Proposed definition | EDZ source | Required behavior | Acceptance case |
|---|---|---|---|
| Two-ended PE device connection | `1302/2/2` | Two physical slots, ordered supplied designations | Ten rows. Round-trip F04's explicit blank, F15's omitted second designation and F01's repeated label distinctly. |
| Two-ended N device connection | `1302/2/3` | Keep the neutral role independently of the label | Three rows, including the literal `N/-`. |
| Two-ended SH device connection | `1302/2/4` | Keep the shield role on both slots | Two rows in F18. Retain both occurrences of SH1 and SH2. |
| Variable voltage source | `700/99/1` | Allow a main function with no supplied pin or fixed pole count | Four searchable main rows in F69–F72. Retain the part identity without a drawing. |

For a future reader, resolve the definition by a published stable key and confirm that the installed catalog supports the role and slot count. Keep the original symbol and description when there is no match. Require a separate field for unresolved signal conflicts. A PLC declaration of PE with a signal of FE must survive a round trip even when the reviewer can confirm the FE label. Do not infer a safety classification from GND. The [evidence matrix](phase10-earth.csv) sets the acceptance cases.

Acceptance requires an importer round trip with extensions disabled for the native definitions and enabled for source provenance. The current file tests verify preservation only. No private system IDs or unofficial feature names are exported.

## Phase 9 proposals for function roles

[The row review](phase9-rows.csv) found 33 cases where a consumer needs more than a single system definition. The following proposals require reader and writer support. The current converter keeps the ADS 1.0 schema.

| Priority | Current behavior | Proposed ADS change and acceptance test |
|---|---|---|
| 1. Distinguish declared function from signal | The code identifies PE in 14 rows while the source explicitly says FE. A consumer using only the function name misses the conflict. | Store the declared function code, signal text and a review status independently. Re-export F06, F10, F11 and F15 with the exact PE subtype, FE signal and all 14 unresolved warnings. Require an explicit decision to change either field. |
| 2. Separate role from slot count | DCP2 models two slots. The PE, N or SH role lives in `featureDesc` for 15 rows. The catalog lacks an unambiguous definition for each combination. | Add a typed role and ordered slots with nullable designations. Round-trip ten PE, three N and two SH roles. Keep `PE;` distinct from `PE;PE`. A single supplied label must remain single. |
| 3. Identify the function inside a box | Four pinless voltage sources use a DC box symbol with `电压源,可变` in the description. A generic box cannot answer a voltage-source query. | Add a stable voltage-source definition with variable connections, independent of the box placement. Require four searchable main rows after removing the drawing or reordering rows. Preserve null designations and the original part identity. |

The other 37 cases use existing definitions for variable PLC points and delayed-opening contacts. They require no schema change. Test that an importer retains both `X8.6` slots and the opening-delay direction on both contact types.

## Phase 8 proposals for components, properties and languages

The [Phase 8 checks](phase8.md) distinguish standard ADS fields from converter metadata. The following changes need an agreed ADS revision and importer support. Older readers can keep using the existing material number, labels and secondary names.

| Priority | Problem observed in ADS 1.0 | Proposed behavior and acceptance test |
|---|---|---|
| 1. Component quantity and identity | A standard component row carries a material number and client ID. Two sibling variants may share that number. A specification string cannot reliably drive a bill of materials. | Add optional package target key, source part number, source variant, position, original quantity text and optional decimal quantity with a separate unit. Keep one row per source occurrence. On D02 retain nine rows, six exact local targets and three unresolved targets, eight quantities including zero and `1,50`, and one absent quantity. After reordering and re-export, verify that each row still selects the same variant. Confirm the proposed semantics on an independent manufacturer assembly before release. |
| 2. Property definitions | A free property can carry a classification version in the unit field. A user property may refer to a separate definition with translated labels. A flat attribute dictionary loses repeated positions. | Add ordered part and variant properties with source position, identifier, raw value, optional definition reference, type code, translations and raw unit. Retain unknown attributes and conflicting definitions without guessing a type. Reopen F69 and F73. Verify `eCl@@ss`, version `9.0` or `12.0`, classification code and the original TRUE/FALSE tokens. |
| 3. Multilingual text | Three material names represent three description fields. A user cannot select a locale from those fields. | Allow ordered translations per field and scope, including notes and property labels. Preserve neutral, absent and repeated language tags. Changing the display language must leave values, order numbers and material keys unchanged. Re-export all 38 F69 entries across the two source fields and verify both independent names in D02. |

## Phase 7 proposals for catalog data

The [Phase 7 saved files](phase7.md) demonstrate what the current converter can preserve. These proposed changes address the remaining risks in ADS and importer behavior. The current writer emits ADS 1.0.

| Priority | Limitation | Proposed change and acceptance test |
|---|---|---|
| 1. Accessory targets | All six F03 references fit in `accessoryItems`. The standard row cannot carry target variant, position or required status. These qualifiers currently depend on the optional source metadata. | Add optional target variant, source position, required status and quantity. Permit an external part number with no local database ID. Reopen F03 and verify six optional positions in order. Test repeated targets, absent quantity, explicit zero and a missing variant. Never silently choose another variant. |
| 2. Typed properties | 299 values are now visible in labeled specification text. Consumers cannot reliably sort numeric values, compare units or distinguish a missing value from a zero using that string. | Add repeatable scoped properties with a source identifier, original text, optional parsed value, unit and language. Preserve `3,3 W` and `1,5 mm²` exactly. Verify round-trip for a multiline value, a translated value, a blank and an explicit zero. Continue emitting readable specification text for older readers. |
| 3. Variant identity | A synthetic package preserves sibling variants using distinct package keys. An importer that merges by material number alone can collapse them. | Support an explicit source part and variant identity on materials and references. Reorder two variants sharing an order number, then re-export. Expect distinct specifications and the same target variant and terminal associations. Confirm with an independent manufacturer export. |

All five picture substitutions were resolved in the converter. The existing ADS picture representation carries the exact original bytes. Keep the per-image and aggregate budget checks in the reader. A format change is unnecessary for these five cases.

## Phase 6 proposals for material functions

The [Phase 6 comparison](phase6.md) exposes three issues in the file and importer contract. They can be tested independently of the drawing proposals below. The current writer continues to use ADS 1.0.

| Priority | Evidence | Proposed change and acceptance check |
|---|---|---|
| 1. Preserve plugs on material rows | 53 slots have a plug without a terminal number. The existing [import notes](../development.md) describe an importer path that reads attribute 3316 from a graph and ignores the row’s `plugLocationAuto`. | Read the row value for a material-supplied feature even with a null `linkPointIndex`. Keep the graph value on the occurrence if it differs and report the conflict. Import and re-export all 53, including the 13 source dots, with extensions disabled. Expect the original plug, a null number and no invented pin. |
| 2. Preserve slot order and role independently | Flat strings can contain spaces, repeated names or an empty end. In Phase 6, fifteen two-ended PE, N or SH points used a single-ended leaf and fourteen FE points used an unspecified subtype. Phase 9 records the current representation above. | Allow an ordered slot list on a feature with an explicit ordinal, optional plug, nullable designation and description. Store the electrical role separately from the slot count. Validate the slot count against the symbol where available. Test two `X6.STO+` labels, one blank end, `0V (1)` and separate FE and PE values through re-export. Preserve an unknown role. |
| 3. Distinguish box definitions from placements | 30 templates map to material rows for boxes without a matching native main box. A further 55 map through a main box already in a drawing. | Use the proposed stable feature key for both the box and its drawing occurrences. Changing or removing a view must preserve a pinless box definition. After row reordering and re-export expect 85 distinct box definitions, including the 30 with no matching native main placement. |

The converter’s optional `edzImport.templateRows` holds source indices and package-local row IDs for comparison. These IDs only identify a row within one material and one export. The proposed key must survive a fresh import. Phase 9 used source codes and supporting evidence to resolve the other 37 approximations.

## What the evidence supports

| Observation | What to change | Owner |
|---|---|---|
| The documented import rule for a material with `macroRefKey` derives `features` from the imported macro. A supplied row can carry more information than the visible symbol. | Separate view association from selection of the authoritative feature list. | ADS and importer |
| One material may have two PE rows with the same label. `AdsMaterialFeatureItem.id` is a grid row number. A graph ID is local to its canvas. Neither alone identifies the same terminal after row reordering. | Give the material row a persistent key and the drawing a scoped occurrence reference. | ADS and importer |
| The schema has an open `AdsMacroContentExtra`. It lacks a documented distinction between an intentional drawing and an incomplete electrical view. | Standardize a typed indication of purpose and partial conversion. | ADS, importer and converter |
| A second layout fits in the existing `variants[]` array. Some large macros lost placement metadata at the attachment limit. | Keep the Phase 5 fixes in the reader and mapper. No ADS revision needed. | Converter |
| F03's six accessory targets never reach the mapper. `AdsComponentGroupItem` accepts an external material number with an optional system ID, but does not list a target variant, position or quantity. | Extract the references first. Test unresolved numbers on import before proposing additional fields. | Converter first, then ADS |
| F10 and F11 lost large original pictures. Several library symbol references are unresolved. | Address asset handling and library decoding. A schema change alone cannot recover missing source data. | Converter |

The import rule is documented in [AdsMaterialFeatureItem and AdsMaterial.otherAttributes](../spec/ea-part-structure.types.ts#L1097). The observed counts come from saved files. Any claim about what a particular installed Eleace version discards requires an import and re-export on that version.

## Current compatibility path

* With 2D macros enabled the converter writes independently referenced window resources. With source remarks enabled `otherAttributes.edzImport.windowMacroRefKey` records their association to the material. Removing remarks leaves these resources in the file and loses that optional association.
* A view with graphics alone has ordinary vector graphs and empty `wires` and `linkInfos`. Its `content.extra.edzGraphic` stores the source function type, zero-based variant ID, number of omitted dynamic fields, unresolved library reference count and origin translation in millimetres. A reader may ignore the extension and still draw the graphs. A zero unresolved count does not certify the electrical mapping.
* Native views can contain approximations. For example, a substituted common point and a unique terminal-to-row link are separate facts. Preserve the current diagnostics until each has a native equivalent.

## Priority 1A · Preserve rows when linking views

Add an optional list of resource links on the material. Each link resolves to a unique macro in the package. Keep the current `macroRefKey` behavior for existing files. For a new link, default to the explicit material feature list, including an explicitly empty list. An absent list must be reported if the link requests material authority. Reject conflicting old and new authorities. Deriving rows from a macro requires an explicit choice and a specified electrical view.

An illustrative payload for discussion follows. Names in this example are **proposed**. The current writer does not emit them.

```json
{
  "featureSource": "material",
  "viewLinks": [
    {
      "macroRefKey": "macro::Catalog::Drive::1",
      "representationType": "Multi-line",
      "variant": "A",
      "purpose": "electrical"
    },
    {
      "macroRefKey": "macro::Catalog::Drive::1",
      "representationType": "Overview",
      "variant": "A",
      "purpose": "drawing"
    }
  ]
}
```

Use the full resource, representation and variant key. Enforce uniqueness per material. Show drawings as selectable previews with a visible indication that electrical information is unavailable. A drawing cannot generate or replace features. Preserve it if a reader lacks electrical symbol support.

Add a stable `featureKey` per material feature and an optional occurrence list on each view. Each occurrence identifies a graph, its terminal slot and the material feature key. Include the source part variant and template position in provenance. Keep the key stable across row reordering and regenerated local database IDs. Several views can refer to one feature. Reject absent keys, cross-material links, duplicate slot ownership and links to drawing-only views. Preserve ambiguity as an unbound occurrence with a diagnostic.

**Acceptance**

Import, reopen and re-export ACS510. Compare 798 features by stable key and all 1,596 drawn occurrences, including the 76 repeated PE cases. Swap the row order before reimporting. The two PE positions must stay distinct and every original description must survive. With F19, select multi-line B and single-line B independently. Switching to the drawing must leave the material rows unchanged. Verify the two panel letters on F17 and F18 independently.

## Priority 1B · Let a drawing frame have zero terminals

Of 45 graphics-only overviews, **31** have exactly one decoded `SPECIAL/1` frame and zero decoded pins. The [current box mapping](../../packages/ads-mapper/src/ema-plc-frame.ts) expects a DCP base point for a native PLC box. Across all the tested native PLC views, 83 of 84 native box placements use an adapted base contact. A genuine contact changes symbol class in that workaround. Adding a fictional contact to an empty frame would also change the meaning of the part.

First test whether a standard drawing group plus the existing `content.extra.designPointPosition` can preserve selection, placement and resizing with no terminal. If the target still requires an electrical base, add an optional frame role with a geometric anchor, bounds in millimetres and a list of child graph IDs scoped to the view. The anchor must have no electrical identity. Allow a box to use that anchor while its real terminals keep their original symbol types. Require the importer to distinguish an empty drawing frame from an electrical box missing a required member.

**Acceptance**

Move, resize, save and reopen the 31 measured frames. Compare bounds, captions and scale. There must still be zero terminals in those views. For a second fixture with an existing common contact, preserve its original symbol and membership without converting it to DCP. On older targets keep the vector outline or the current reported adaptation according to the export option.

## Priority 2 · Represent partial drawings and catalog values

1. Add optional, per-view loss records for unresolved library objects and dynamic fields. Include a source object reference, original library name, insertion point and orientation when known. Keep the reference point and transform separate from visible geometry. Preserve recoverable text and strokes. Never create an electrical pin for an unknown reference. Test a missing master and a missing dynamic tag with F19.
2. Check the existing material attributes against each measurable field first. Where a field is missing, allow a typed property with source identifier, part or variant scope, original text, parsed value, unit and optional language. Distinguish absent, blank and zero. Phase 7 made all 299 nonzero values visible in specification text. Compare them against the proposed typed properties. Check a voltage with units, a zero, a translation and two variants of one part before expanding the schema.
3. Preserve external relationships by part number and target variant even if the target has no local ID. Support an optional source position, required flag and quantity when supplied. Import the six F03 references without creating six dummy parts. Test quantity on a real assembly before defining merge or default behavior.

## Release and verification

| Stage | Converter | ADS importer | Exit test |
|---|---|---|---|
| Current 1.0 | Use independent windows and the optional extension. Keep feature rows. | Existing behavior. | The Phase 5 view, Phase 6 function and Phase 7 catalog checks pass. |
| Reader trial | Supply paired fixtures in the existing and proposed representations. | Accept both, validate keys, preserve unknown optional metadata and expose unsupported values. | Reopen and export again. Compare types, feature values, identities, variant selection and visible placement. Record importer version and any losses. |
| Opt-in writer | Write new semantics only for a declared compatible target. Continue 1.0 export for older targets. | Reject unsupported required semantics before altering a material. | Old files still import identically. Downgrading produces the 1.0 safe path and lists lost capabilities. |

Do not promote a proposal into the [canonical type definitions](../spec/ea-part-structure.types.ts) until the ADS owner accepts the contract and the paired fixtures pass. Record each decision, supported version and test result here as both sides evolve.
