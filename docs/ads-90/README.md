# What ADS needs to carry 90% of EDZ engineering concepts

**Decision report for the ADS and Eleace teams** · Based on [edz-man at d917400](https://github.com/dearxuecom/edz-man/tree/d917400393930ccbe6425b560dbb1c0d6d43dd59) · Proposed scope for review

[Implementation roadmap and 36 acceptance checks](roadmap.md) · [Download the Excel scorecard](EDZ-ADS-90-scorecard.xlsx?raw=true) · [Run the PLC pilot](../../downloads/plc-v11/README.md)

**Recommendation.** Fund a first release that preserves function rows on import, gives each physical terminal a stable identity across views, and lets the editor return a record of what it saved. Those three changes let us prove whether a user can still edit a device, assign an address and wire the intended pin. They also make the remaining conversion losses measurable.

**Current status.** The 90% target is unverified. We can measure several steps up to the ADS file. We have no representative set of saved, reopened and re-exported Eleace results with independent checks. The proposed target covers **part libraries and their referenced macros**. It excludes complete EPLAN projects, logic programs, simulation and byte-identical reconstruction of edited files. Conversion and offline checks must continue to run without an EPLAN runtime.

**Proposed release test.** Pass at least 33 of 36 named operations (91.7%), including all 13 critical checks and at least two in each of 12 families. Require complete evidence and zero unresolved safety blockers. The [roadmap](roadmap.md) defines the test corpus and scoring rules. No offline percentage below is the release score.

> **建议优先级**　先让 Eleace 导入后保留功能行、跨视图端子身份和可核验的保存结果，再扩展原生 PLC、接线和三维能力。90% 是待验证的工程能力目标。原始字段留存、图形绘制和导入后可编辑性分别核算。

## 1. What the evidence changes

| Question | Evidence | Product decision |
|---|---|---|
| Can we store the original values? | The historical v8 audit retained 3,495 of 3,495 counted XML attribute pairs in remarks. The reader covers selected part and variant scopes, with size and order checks. | Keep provenance for repair. Expose translated, typed, searchable fields for engineers. A remark alone earns no native credit. |
| Can we trust the function count? | v8 mapped 1,145 of 1,202 templates (95.3%). Removing 76 flagged approximations leaves 1,069 (88.9%). **The mean across files is 47.6%.** | Test each device family independently. Fix exact template classification and preserve unnumbered functions before growing the symbol library. |
| Do placed ports identify the correct function? | On the v11 Siemens packages, 187 visible terminals were placed and 152 had a unique feature row (81.3%). The three G2 boxes have 24 uniquely linked pins, but all 24 G2 feature rows carry an approximation flag. | Give the function, physical port and drawing occurrence separate identities. A unique match can still point to a substitute function. |
| Is a native box enough? | 12 of 12 located frames became PLCC boxes. Only one used its original DCP. Eight common points and three network sockets changed symbol to supply a base point. | Allow an explicit geometric placement origin so electrical terminals keep their roles. |
| Can we promise real wiring? | The offline test with simulated target definitions verified three boxes, two addresses, one wire and nine rejection cases. The shipped Siemens inputs have no absolute project addresses or candidate PLC routes. | Obtain a versioned target catalog and test real saved electrical connections. Leave absent information blank. |

### Why the denominator matters

The [historical v8 and v9 regression notes](../development.md) cover 10 real EDZ packages and 51 materials. The workbook's **Baseline** sheet transcribes the v8 per-file counts from the earlier EDZ/EMA audit. ACS510 alone contributed 817 of 1,202 templates. With ACS510 removed, the unflagged ratio is 271/385 (70.4%). Across **all ten** files, taking the arithmetic mean of each file's unflagged rows divided by its own templates gives 47.6%. Three files have no unflagged rows. Absence of a flag is only a screening measure. Inferred rows still need an independent reference.

The v9 snapshot brought window views to 102/114 and placed pins to 2,005/2,016, with 1,848 unique links among the placed pins. These are decoded occurrences. Missing source objects can fall outside the denominator. We have kept versions and input sets separate throughout this report.

### Where to look next

| Offline diagnostic | Count | Smallest increase to reach 90% on that fixed denominator | Next investigation |
|---|---:|---:|---|
| v8 unflagged template rows | 1,069/1,202 | 13 | Audit 53 unparsed, 4 parsed but unmapped and 76 approximate cases separately. Reaching the pooled target would still hide weak files. |
| v8 unflagged rows outside ACS510 | 271/385 | 76 | Start with missing exact bus, multi-terminal and special-contact definitions. Confirm each against the source function tuple. |
| v11 Siemens window views | 23/33 | 7 | G2 accounts for 9 of 10 missing views. Inspect its unresolved library anchors, terminal locations and geometry. The CPU accounts for the other view. |
| v11 visible pins linked to a unique row | 152/187 | 17 | 27 CPU and 8 SINAMICS occurrences lack such a link. Of these 35, 23 are PLC connector-strip symbols. Determine which genuinely require a row before mapping them. |

These are investigation counts. A legitimate unnumbered socket, graphical reference or repeated terminal must never be assigned a made-up function to reach a quota.

## 2. What to change, and who can change it

ADS 1.0 is a gzip-compressed JSON package with materials and shared resources. It already supports package references, macro variants, graph symbols, wires and optional fields. The [schema](../spec/ea-part-structure.types.ts) describes the file. The [known import findings](../development.md) describe a particular importer implementation. Recheck those findings against a named Eleace build before changing the specification.

| Priority and owner | Current limitation | Requested behavior and proof |
|---|---|---|
| **P0 · Eleace importer** | A bound macro can rebuild `otherAttributes.features`. Main-function flags, descriptions, safety, terminal levels, channel and cable fields can disappear. `potentialType` and `shieldedFrom` exist in the type but lack effective mapping on both documented paths. | **Merge by function identity.** Keep explicit engineering fields and derive drawing details separately. Return conflicts. Import the same material with and without a macro and compare saved functions, safety values and reports. |
| **P0 · ADS + library service** | Resource `refKey` exists, while function rows and terminal slots lack a shared portable reference across representations. The documented importer filters custom functions and symbols by local numeric IDs. | **Resolve references in two passes.** Create or reuse resources, then bind exact function, symbol, variant and port keys. Report any ambiguity before writing. Import into two libraries with different local IDs and compare normalized bindings. |
| **P0 · Eleace platform** | A valid ADS can still lose fields during import. Local graph IDs can change on save. Current PLC readback checks a designated test macro only. | **Add preflight and a save receipt.** Report source key, saved key, disposition, field differences and reasons. Retrieve the saved material, macro and connection data and re-export ADS. Reimport unchanged input without duplicates. |
| **P1 · EDOX reader + mapper** | The reader keeps selected XML scopes. An undesignated template may have no parsed row. Repeated PE labels and unknown library anchors make matching ambiguous. | **Inventory before filtering.** Record original template ordinal, category/group/definition, physical slot, direction and source evidence. Distinguish absent, unresolved and unsupported records. Verify that two PE points remain separate. |
| **P1 · ADS + Eleace catalog** | Symbols and point models depend on the installed library. A standalone window macro can be associated only through `edzImport.windowMacroRefKey` on the current workaround path. | **Publish a versioned offline catalog.** Include stable function keys, symbol variants, pin roles, offsets, orientations and writable attribute codes. Support multiple associated views without rebuilding material functions. Preserve view-specific geometry and ownership. |
| **P1 · ADS + PLC editor** | A PLCC base depends on a DCP/PCP. Address assignment uses a material number and terminal. The same part can occur twice in a project. | **Separate placement, port and instance.** Add a geometric origin and member references. Model channel, signal, direction and data type on the port. Scope the address to a project instance and controller. Verify two instances with different addresses and all 12 original box roles. |
| **P1 · Electrical editor** | Existing wires reference graph and pin IDs. Colocated ends, potential transfers, interruptions and unresolved junctions need different treatment. | **Bind wire endpoints to stable port occurrences.** Resolve pins against the correct catalog revision. Preserve permitted junction turns, net membership, potentials and breaks separately. Move, undo and reopen. Compare the resulting netlist, including prohibited connections. |
| **P2 · ADS + material service** | The reader distinguishes components, accessories, fits and successors. `buildRelatedItems` emits component/accessory item references without component quantities. A flattened description also hides original units and locales. | **Add typed property and relationship records.** Keep property identifier, localized values, unit, raw value and scope. Keep quantity, relationship type, variant and unresolved external reference. Validate search, unit conversion and an exploded bill of materials. |
| **P2 · ADS + asset service** | One primary image and a 2D layout cannot express all documents, alternative media or a 3D installation model. | **Add a resource manifest.** Give each item a role, media type, digest, units, coordinate frame, transform and part associations. Check document retrieval and mounting points. Distinguish a preview from a usable 3D model. |

**Order of work.** The importer can fix data loss on existing 1.0 fields immediately. The reader can inventory missing source records in parallel. New catalog keys, instance bindings and electrical behavior need agreement between the format owner, library service and editor. Extending only the converter cannot guarantee those behaviors.

## 3. A proposed exchange contract

Keep two local representations. The **source record** preserves scoped values, object references, unknown records and optional original assets for traceability. The **engineering model** represents materials, functions, physical ports, drawings, connections and relationships. One physical port can have many occurrences. A drawing occurrence can have no electrical role. An address belongs to an instance, with its source recorded.

### Proposed changes to the ADS types

These field names are candidates for design review. Start by correcting the importer behavior on existing fields. Add each new field only with a reader, writer, validation rule and saved-data test.

| Existing structure | Proposed addition | Required invariant |
|---|---|---|
| `AdsMaterialFeatureItem` | `functionKey`, `functionRefKey`, `symbolRefKey`, `portKeys[]` | Every reference resolves once. Preserve an unplaced function even when there is no drawing occurrence. |
| `AdsMaterialOtherAttributes` | `ports[]`, `properties[]`, `viewBindings[]` | A physical port belongs to one material variant. View bindings include role, macro reference, representation and variant. Use names at the boundary to avoid swapping EPLAN and ADS codes 2 and 4. |
| `AdsMacroGraphJson` and `AdsMacroWireJson` | `occurrenceKey`, `portKey`, `boxKey`, `originMm` and endpoint references | Store the geometric origin on the box. Resolve each wire end to one occurrence and one pin role. Retain existing graph and pin IDs for the matching catalog only. |
| `AdsComponentGroupItem` and related items | `targetRefKey`, `relationType`, `quantity`, `unit`, `variantKey` | Keep an unresolved external target explicit. Prevent recursive BOM expansion through cycles. |
| `AdsResources` | `assets[]` with `refKey`, role, media type, digest, length and optional transform | Validate declared lengths, permitted media and references. Deduplicate content without losing language or placement associations. |
| Project-side companion | `instanceBindings[]` keyed by controller, device instance and port | Separate address assignments from reusable library defaults. Reject conflicting writes and show both sources. |

For example, a macro-generated function description may be blank even when the supplied material contains one. Keep the material description and identify its source in the import receipt. When both values are present and disagree, surface the conflict before committing. The same rule should protect safety flags, terminal levels and channel identifiers.

### A two-port example

The following JSON is an **illustrative design fragment** for discussion. It is neither a complete ADS file nor a supported Eleace API. The references are synthetic. The example uses the pilot addresses.

```json
{
  "materialKey": "m1",
  "functions": [
    {"key": "f1", "role": "digitalOutput", "portKeys": ["p1"]},
    {"key": "f2", "role": "digitalInput", "portKeys": ["p2"]}
  ],
  "ports": [
    {"key": "p1", "terminal": "X1.2", "slot": 0},
    {"key": "p2", "terminal": "X2.1", "slot": 0}
  ],
  "views": [{
    "key": "v1", "representation": "Multi-line", "variant": "A",
    "boxes": [
      {"key": "b1", "originMm": [0, 0], "members": ["o1"]},
      {"key": "b2", "originMm": [0, 28], "members": ["o2"]}
    ],
    "occurrences": [
      {"key": "o1", "portKey": "p1", "pinRole": "output"},
      {"key": "o2", "portKey": "p2", "pinRole": "input"}
    ],
    "wires": [{"key": "w1", "from": "o1", "to": "o2"}]
  }],
  "instanceBindings": [{
    "instanceKey": "demo-device", "controllerKey": "demo-cpu",
    "assignments": [
      {"portKey": "p1", "address": "%Q0.3", "source": "project"},
      {"portKey": "p2", "address": "%I4.0", "source": "project"}
    ]
  }]
}
```

- **Identity.** Scope keys to the package and owning object. Base persistent identity on source part, variant, object and slot where stable. Store a mapping when keys change. Duplicate text, proximity and array position alone cannot establish identity. Library exports omit project bindings by default.
- **Conflict policy.** Preserve explicit source fields and any existing user edits. Show both values when a source, project or catalog conflicts. Hold the affected assignment or connection for review. Never infer a wire from an address or overwrite an existing project value silently.
- **Compatibility.** Keep the 1.0 writer and validator unchanged until the platform supports a negotiated revision. Prototype with a local companion file keyed to the ADS digest. Keep existing `otherAttributes.edzImport` and `content.extra` as optional evidence. Send only fields a target declares it understands. For an older target, export the supported subset plus a local loss report. Block unsafe electrical substitutions.
- **Readback.** Capture target build, catalog revision, input and output digests and per-key outcomes such as exact, adapted, preserved only, conflict or dropped. Compare normalized functions, ports, nets and asset digests after save and re-export. Keep originals and project data local unless sharing is authorized.

## 4. Evidence and reproduction

The ten-package results are historical. We rechecked **ACS510 from the supplied EDZ**, the **three checked-in v11 ADS outputs**, and the **offline PLC fixture**. The ACS510 run produced 21 materials, 798/817 template rows, 19 window macros with 57 variants and 1,520/1,596 unique row links. The 76 ambiguous PE occurrences were kept apart. This run used 2D macros, name overrides and extension remarks. The original EDZ is not distributed here.

After the [build prerequisites](../development.md), run from the repository root. Substitute the local source path for the optional ACS510 step.

```sh
pnpm install --frozen-lockfile
pnpm build:wasm
pnpm build:mapper
node scripts/e2e/acs510-verify.mjs "/path/to/ACS510.edz"
node scripts/e2e/plc-verify.mjs downloads/plc-v11/S7-1200-PLC-v11.ads downloads/plc-v11/SINAMICS-v11.ads downloads/plc-v11/S7-1200-G2-v11.ads
node scripts/e2e/plc-check-verify.mjs
```

The [Siemens ZIP](../../downloads/plc-v11/PLC-v11-samples.zip?raw=true) includes the source-view counts in `PLC-v11-audit.xlsx`. For the extra diagnostics, parse each material's `otherAttributes`. Count `edzImport.approximateRowIds` and group `emaConnections[].windowPins` with missing `featureRowId` by `symbolName`. The two connector-strip names are `PLC_CBOX_LEFT` and `PLC_CBOX_CON`. Treat the counts as occurrences, including repeated views.

| Evidence in this repository | What to inspect |
|---|---|
| [Source XML](../../crates/edz-worker/src/source_xml.rs) · [Extractor](../../crates/edz-worker/src/extractor.rs) | Scope, byte limits, missing templates, relationships and source data |
| [Mapper](../../packages/ads-mapper/src/mapper.ts) · [Report](../../packages/ads-mapper/src/report.ts) | Optional extensions, relationship projection, field loss list and coverage denominators |
| [Representations](../../packages/ads-mapper/src/representation.ts) · [Validation](../../packages/ads-mapper/src/packager.ts) | Single-line and overview code conversion, box membership and pin checks |
| [PLC verification](../../scripts/e2e/plc-check-verify.mjs) · [Readback logic](../../scripts/eleace-plc-check/logic.mjs) | Simulated definitions, negative cases and the narrower live test contract |

**Next decision.** Agree on the [36 checks and release criteria](roadmap.md), then run the live PLC pilot and a bound-versus-unbound feature comparison before committing to a new ADS revision.
