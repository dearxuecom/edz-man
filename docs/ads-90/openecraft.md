# How the converter uses OpenECraft

[Phase 9 verification](phase9.md) · [Phase 8 verification](phase8.md) · [Implementation guide](../development.md) · [ADS proposals](ads-evolution.md)

The local converter runs the vendored OpenECraft crates. For this comparison we also read upstream revision [1910168](https://github.com/nilres/OpenECraft/tree/191016867cb7c662f3f1713fef2a37aae14604a1/crates). The two revisions differ. Phase 8 keeps the vendored code unchanged.

## Follow an EDZ part into ADS

1. [`openecraft-edz::read`](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-edz/src/archive.rs#L239) reads the archive and connects its part records with manifest items, pictures and macros. It passes the parts documents to `openecraft-parts`. The converter calls this entry point in [extractor.rs](../../crates/edz-worker/src/extractor.rs).
2. [`openecraft-parts::from_eplan_documents`](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/eplan.rs#L598-L624) expands one `Part` per XML variant. `part_of` takes the effective variant value or falls back to the part. Variant function templates take precedence if present. The XML reader also resolves terminal and drilling records.
3. [`Part`, `Component` and `FunctionTemplate`](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/part.rs#L355-L533) define the normalized fields. The converter copies them into its [intermediate model](../../crates/edz-worker/src/intermediate.rs). [source_xml.rs](../../crates/edz-worker/src/source_xml.rs) supplements those records with XML evidence after checking the number of parts, order and source numbers. If that check fails, the worker reports `SOURCE_XML_SKIPPED`.
4. The [ADS mapper](../../packages/ads-mapper/src/mapper.ts) builds material rows, resources and optional `edzImport` metadata. [Independent checks](../../scripts/e2e/edz-coverage.py) read the EDZ and saved ADS separately.

| Part model | How ADS uses it | What the adapter adds |
|---|---|---|
| `number`, `order_number`, `type_number` | Keep the order number as material number when available. Retain the full EPLAN source number for matching. | Distinct explicit sibling variant IDs qualify package keys. Resolve a reference only if its number and any supplied variant select one record. |
| `description`, `note` | Use the primary description and selected technical labels. | Keep DESCR1–3 and NOTE distinct, including both scopes and all translations. Use [OpenECraft language helpers](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/eplan.rs#L40-L77) for locale order and preferred text. Preserve user and free property rows and their uniquely matched definitions separately. |
| `functions`, `connection_points` | Map verified templates to native function rows and supported symbols. | Keep source position, definition and actual line boundaries. Upstream [qualifies each designation with the plug](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/eplan.rs#L166-L176). In F73, `1.` and `1` on X3 become `X3.1.` and `X3.1`. For F71 the single label `DC OK` on `OUT DC` retains both spaces. |
| `accessories`, `fits`, `components` | Distinguish accessories, reverse compatibility and assembly members. Each component has a number and a floating-point quantity. | Preserve XML position, variant, raw quantity spelling and missing or conflicting attributes. The upstream [configurator package reader](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-edz/src/package.rs#L285-L300) builds components from a separate bill of materials. It provides no manufacturer EDZ evidence for the two position tags tested in D02. |

## Function templates and pinless sources

The [parts reader](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/eplan.rs#L360-L365) takes the variant template list when present and falls back to the part list. [Building a normalized function](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/eplan.rs#L166-L175) requires a connection designation. The [collection step](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/eplan.rs#L540) therefore omits the four Phoenix Contact pinless voltage sources. A normalized feature ordinal can diverge from its XML index.

The adapter retains [source templates](../../crates/edz-worker/src/source_xml.rs) and [O17 fields](../../crates/edz-worker/src/ema.rs) for the macros resolved by `openecraft-edz`. [The mapper](../../packages/ads-mapper/src/device-points.ts) checks the original index, position and definition for each numbered row. It recovers a pinless voltage source only when its main template and a unique multiline box agree, including the drawing's part number. Use F69–F72 as positive cases and D02 as the missing-owner control. No vendor change is needed.

## Phase 10 comparison

We checked upstream [archive resolution](https://github.com/nilres/OpenECraft/blob/2ccb35027b551289bd104e0332da5fb368e356d1/crates/openecraft-edz/src/archive.rs), [EPLAN part expansion](https://github.com/nilres/OpenECraft/blob/2ccb35027b551289bd104e0332da5fb368e356d1/crates/openecraft-parts/src/eplan.rs#L360-L365) and [component quantities](https://github.com/nilres/OpenECraft/blob/2ccb35027b551289bd104e0332da5fb368e356d1/crates/openecraft-parts/src/part.rs#L387-L412). The converter keeps each occurrence and its exact quantity text. An absent XML value stays absent even when another representation defaults to one. The [Phase 10 verification](phase10.md) counts sibling XML variants separately from O17 evidence in different drawing views.

## Three meanings of variant

- An XML `part/variant` identifies a parts record, e.g. the two materials for DEMO.TB-10 in D01.
- `Part.eplan_variants` represents macro views. The 57 ACS510 schematic views belong to 19 drives. Counting them as part variants would inflate the sample size.
- Upstream [`variant_of` and its resolver](https://github.com/nilres/OpenECraft/blob/191016867cb7c662f3f1713fef2a37aae14604a1/crates/openecraft-parts/src/variant.rs) model database inheritance from another part, including defaults such as zero. Applying that rule indiscriminately to an EDZ XML position could erase an explicitly supplied zero.

When updating the vendor snapshot, compare the two readers together. Rerun D01 and D02, confirm both plug labels on F73, check all 45 Phoenix Contact slots and verify that the original ACS510 template indices, repeated PE rows and picture hashes remain stable.
