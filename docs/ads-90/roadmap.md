# EDZ → ADS engineering roadmap

[Decision report](README.md) · [Editable release scorecard](EDZ-ADS-90-scorecard.xlsx?raw=true) · [Local pilot instructions](../../downloads/plc-v11/README.md)

**Outcome.** An engineer can import a part, place and edit its drawings, wire it, inspect a bill of materials or PLC report, and reopen and export the result with the same electrical meaning. EDOX must parse, convert and validate locally without an EPLAN installation. Live acceptance uses an authorized Eleace test library.

This is a proposed plan. All delivery windows start after agreement on the test scope. They assume two converter engineers, two ADS/Eleace engineers, a test engineer and access to an electrical designer. They are planning estimates. Platform access, catalog ownership, model licensing and available test data can change them.

## 1. First ten working days

| When | Lead | Deliverable and decision |
|---|---|---|
| Days 1–2 | Product + electrical design | Review the 36 checks below. Agree on library scope, critical failures and expected outputs. Appoint a catalog owner. Reserve unseen packages for acceptance. |
| Days 2–4 | EDOX | Freeze source and build hashes. Inventory source templates and views before filtering. Record skipped XML, unresolved objects, repeated PE, approximate rows and unrepresented views with reasons. |
| Days 3–5 | Eleace QA | Run the [PLC pilot](../../downloads/plc-v11/README.md) in a disposable library. Record the test ID, build, ADS, readback JSON and editor results. Confirm two address properties, one real wire, move/undo and single-line membership. |
| Days 4–7 | Importer + QA | Prepare two copies of the same material under distinct test IDs, one with a bound macro and one without. Populate the [at-risk fields](../../packages/ads-mapper/src/report.ts) with distinguishable values. Compare before import, after save, after reopening and after re-export. |
| Days 6–8 | ADS schema + catalog service | Agree on identity scope, function precedence, catalog revision, instance bindings and the error report. Trial the same test in two libraries with different local IDs. |
| Days 9–10 | Joint review | Deliver the first field-level loss table and a list of failures by layer. Decide which 1.0 importer fixes ship first and which additions require a negotiated format revision. Keep unsupported checks open. |

**Evidence per run.** Store the source digest and independent expected values, extraction inventory, converter commit and options, catalog revision, ADS digest, importer build, save receipt, reopened field and connectivity comparison, editor evidence and re-export diff. Use redacted evidence references in shared reports. Keep source files, credentials and customer data out of Git. A person confirms every Eleace write. Cancel on any unexpected overwrite.

## 2. Delivery sequence

| Window | Work and owner | Exit condition |
|---|---|---|
| **Weeks 1–2** · Baseline | QA and EDOX complete the pilot above. Establish separate counters for source inventory, extraction, file preservation, native encoding and verified behavior. | Repeatable evidence for ACS510, the three Siemens samples and the PLC fixture. Record each missing input or unverified stage. Freeze acceptance cases independently. |
| **Weeks 3–6** · Import integrity | Eleace preserves explicit feature rows and resolves resources by portable keys. EDOX preserves source function tuples, raw slots and identity conflicts. Add preflight results, readback mapping and duplicate handling. | All sentinel fields survive both import paths. A clean library resolves custom resources. Reimport produces no duplicates. Two PE terminals stay separate. Covers 01, 04, 05 and 06. |
| **Weeks 7–10** · Views and PLC | Catalog service exports a versioned offline snapshot. CAD editor separates origin from terminals and adds instance-scoped PLC properties. EDOX investigates nine missing G2 views and the CPU gap. | Demonstrate the original terminal types on all 12 known boxes, at least 30/33 reference views and at least 169/187 independently justified row links, or document the unresolved cases and keep the milestone open. Verify two instances and address conflicts. Covers 05–08. |
| **Weeks 11–14** · Electrical connections | CAD and EDOX bind endpoints to specific ports, validate junction turns and distinguish breaks, shielding and potentials. QA compares netlists using real catalog pins. | Expected nets match after save, move, undo and export. Zero invented connections on crossings, open ends, duplicate labels or missing pin models. Covers 09 and the wiring aspects of 08. |
| **Weeks 11–16** · Catalog and 2D | In parallel, material service and EDOX add typed properties, locales, units, relationship types, BOM quantities and document roles. CAD verifies anchors and drawing transforms. | Match expected BOM totals and variant-specific search results. Verify localized data, documents, dimensions, orientation and mounting locations. Covers 02, 03, 10 and 11. |
| **Weeks 17–22** · Spatial data | CAD and asset service agree on supported model formats, reference frames, licensing, limits and storage. EDOX preserves source assets and exports supported geometry. | Demonstrate 3D placement and mounting alignment on licensed models. Record missing geometry explicitly. A thumbnail alone cannot pass 12. |
| **Weeks 23–24+** · Independent acceptance | QA runs the frozen holdout against the release candidate. Electrical design reviews exceptions. Product signs the versioned report. | Publish the numerator, denominator, per-family results, build pair, exclusions and safety findings only when every release gate below passes. Otherwise publish the gaps and schedule the next run. |

**If Eleace changes take longer.** Continue the local inventory, catalog adapter, exact mappings, reference fixtures and conservative 1.0 export. Keep the semantic companion and loss report local. Publish measured offline results by stage. Leave native release approval pending until the target can demonstrate the behavior.

## 3. What qualifies as 90%+

The proposed denominator is **36 named engineering capabilities across 12 equally represented families**. This benchmark measures what engineers can do after import. Track source record coverage and byte preservation separately. Agree on the benchmark before the holdout run. Version any change and retain the original results.

1. **Freeze the corpus.** Reserve at least 30 independent real EDZ packages across at least five manufacturers, separate from development inputs. Cover drives, safety devices, protection, terminals, PLC I/O, networking, assemblies, media and spatial data. Deduplicate repackaged files and near-identical family variants. Exclude standalone EMA and synthetic fixtures from the real-package totals. Use them for additional negative tests.
2. **Declare applicability from the source.** A designer specifies the applicable packages, expected objects, relationships, units, tolerances and negative controls for each check before conversion. Each check needs at least three applicable packages across at least two manufacturers. A reader failure never removes an applicable package. A missing fixture leaves the check open.
3. **Score one outcome per applicable package per check.** Pass only if all expected instances for that check survive import, save, reopen, the stated engineering operation and normalized ADS re-export. Compare semantic keys, values, membership and connectivity. Ignore regenerated local IDs and timestamps. Compare geometry to a predeclared tolerance. Zero, missing and unknown remain distinct. For project-only bindings, compare the saved project and verify library export excludes instance data as specified.
4. **Score a capability.** Test every applicable package. Require evidence and passing negative controls. Ordinary checks require at least 90% of applicable packages to pass. Each of the **13 critical checks** requires 100%. Unreviewed approximations, text substitutes, raw remarks and simulated-only results receive no native pass.
5. **Approve a release.** At least **33/36** checks must pass (91.7%). Require at least two of three checks in every family, all critical checks, complete test evidence across all 36, the frozen corpus minimums and zero open safety blockers. Wrong nets, silent safety-field loss, swapped terminals, unapproved address overwrites and false BOM quantities block release regardless of score. A missing run is never a pass.

**Example.** A result of 33 passes with all three 3D checks failing is blocked by the family minimum. A result of 35 passes with a false wire is also blocked. At present the verified native score is **unmeasured**.

### Acceptance register

The IDs below match the **Checks** sheet. For each build, copy the workbook and fill the blue cells. In **Release**, enter the total number of real packages, manufacturers and open safety blockers, plus a reference to the frozen test manifest and the build IDs. In **Checks**, enter each capability's applicable, tested and passed package counts, manufacturer count, negative-control result and evidence ID. Count a reader failure as tested and failed. QA selects **REVIEWED** only after checking evidence and exceptions. The **Baseline** and **PLC** sheets supply historical context and never contribute to the release formula.

| ID | Family | Critical | Operation to verify |
|---|---|---|---|
| 01A | Part identity | Yes | Keep manufacturer, part number, order number and variant distinct when labels repeat. |
| 01B | Part identity | — | Preserve parent defaults and variant overrides, including explicit empty values. |
| 01C | Part identity | Yes | Reimport into another library and update the same part twice without duplicates or silent overwrites. |
| 02A | Technical data | — | Search both source and translated descriptions without losing language tags. |
| 02B | Technical data | — | Compare rated values and dimensions after unit conversion, including zero versus missing. |
| 02C | Technical data | — | Edit a typed custom property and recover its identifier, original unit and scope on export. |
| 03A | BOM and relations | Yes | Explode a nested assembly and match component variants, quantities and totals. |
| 03B | BOM and relations | — | Keep optional accessories and compatible parts separate from required components. |
| 03C | BOM and relations | — | Preserve successor and external part references through a missing-target and later resolution test. |
| 04A | Functions | — | Map the exact function category, group and ID, including a template with no terminal label. |
| 04B | Functions | Yes | Keep main function, safety, intrinsic safety, potential and shielding with and without a bound macro. |
| 04C | Functions | — | Keep terminal level, plug, channel, cable data and function descriptions after editing the macro. |
| 05A | Physical ports | Yes | Select two distinct PE terminals carrying the same label and trace each to its own function. |
| 05B | Physical ports | Yes | Keep the order, directions and blank slots of a multi-pin device without creating extra contacts. |
| 05C | Physical ports | — | Trace one physical port across views and retain an intentionally hidden or unnamed port. |
| 06A | Symbol catalog | — | Import a custom symbol and function into a clean library and resolve references after local IDs change. |
| 06B | Symbol catalog | Yes | Match variant pin roles, offsets and orientation after rotation or mirroring against a second catalog. |
| 06C | Symbol catalog | — | Resolve exact bus, special-contact and PLC roles and flag an unsupported symbol without a guessed replacement. |
| 07A | Macro views | — | Reopen multi-line, single-line and overview A as distinct representations with correct variant names. |
| 07B | Macro views | — | Switch variants while retaining the material association, insertion point and original member positions. |
| 07C | Macro views | — | Place a standalone window macro alongside a bound symbol macro and preserve their distinct function ownership. |
| 08A | PLC | Yes | Move a box and retain its members, original common and network symbols, and independent origin. |
| 08B | PLC | Yes | Assign different addresses to two instances of one material and verify both in the native PLC report. |
| 08C | PLC | Yes | Edit channel and data type, check direction, and detect a source versus project address conflict. |
| 09A | Connectivity | Yes | Connect the intended pins and compare the saved netlist after move, undo and reopen. |
| 09B | Connectivity | Yes | Preserve junction turns and shared branches while leaving crossing lines electrically separate. |
| 09C | Connectivity | Yes | Keep interrupted conductors, shield links and potential transfers distinct from physical wires. |
| 10A | 2D presentation | — | Preserve text, rotation, line styles and dynamic bindings in the editable drawing. |
| 10B | 2D presentation | — | Measure the 2D layout at the expected physical scale and orientation after a units round trip. |
| 10C | 2D presentation | — | Place a panel layout and verify its actual mounting origin, boundaries and clearance values. |
| 11A | Documents and images | — | Retrieve the correct primary image for each variant without mixing up shared assets. |
| 11B | Documents and images | — | Open an additional embedded document by role and language and compare the original attachment digest. |
| 11C | Documents and images | — | Retain multiple media and document links, mark broken links and keep external retrieval opt-in. |
| 12A | 3D placement | — | Load the correct supported model for the variant with declared units, axes and handedness. |
| 12B | 3D placement | — | Align the model to its mounting face and check transformed connection point positions. |
| 12C | 3D placement | — | Change placement and verify the envelope, clearance and interference result after re-export. |

## 4. Regression and migration policy

- **At every change**, run deterministic source-to-model checks, schema validation and packed ADS inspection. Use [the repository checks](README.md#4-evidence-and-reproduction). Keep negative controls for unknown definitions, a missing pin model, duplicate labels and conflicting addresses. Never turn an absent input into a passing test.
- **At each milestone**, compare the same inputs using the current writer and the proposed profile. Verify older targets receive valid ADS 1.0 with explicit omissions. Stop electrical export on unresolved critical bindings. Preserve the last working writer and catalog snapshot for rollback.
- **Before release**, freeze both builds and the catalog. Re-run acceptance after a catalog or importer change. Report both object counts and per-file rates. Treat a code change after an acceptance failure as a new candidate and refresh any holdout examples used for debugging.

## 5. After the first qualified release

1. **Bidirectional exchange.** Read exported ADS into the same engineering model, compare semantic changes and regenerate the supported subset of Parts XML. First demonstrate unchanged source replay using local original bytes. Test edited exports independently. Preserve unsupported source records or explicitly refuse an unsafe rewrite.
2. **More families and versions.** Expand the benchmark with new manufacturer families and source versions. Keep earlier scores comparable by publishing a versioned crosswalk and separate denominators.
3. **Project interoperability.** Evaluate project pages, cross-page nets, PLC configuration and 3D routing under a separate contract. Keep the part-library pipeline independent of an EPLAN runtime.
