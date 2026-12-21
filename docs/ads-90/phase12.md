# Phase 12 · Native Hirschmann connector rows

[405 variants](phase12-variants.csv) · [Input hashes](phase11-files.csv) · [Phase 11 baseline](phase11.md) · [ADS design notes](ads-evolution.md) · [Roadmap](roadmap.md)

**All 1,258 connector templates now have native ADS rows on the 135 affected parts.** The reopened files contain 270 plug definitions, 724 ordinary contacts and 264 protective earth contacts. All 988 terminal labels and 16 descriptions matched. All 135 empty variants remained empty. The same rows survived with source remarks and macro generation disabled.

The population comes from the [Hirschmann catalog split by edzsplit-rs v0.2.3](https://github.com/wuwenhou/edzsplit-rs/releases/tag/v0.2.3). Each of the 474 downloaded EDZ hashes matched the Phase 11 inventory. The tests cover the EDZ and saved ADS files. Live Eleace behavior and independent certification of the proposed code correspondence remain unverified.

## What changed

[OpenECraft's parts reader](../../crates/vendor/openecraft/crates/openecraft-parts/src/eplan.rs) builds a normalized function when `connectionDesignation` exists. For these connectors the EDZ supplies `terminalNr` alone. The [adapter](../../crates/edz-worker/src/source_xml.rs) already retained these records in part and variant order. The [mapper](../../packages/ads-mapper/src/device-points.ts) now uses those records directly when a complete connector group lacks normalized functions. The vendored parser and ADS schema are unchanged.

| EDZ code | Meaning used here | Count | ADS lookup |
|---|---|---:|---|
| `103/1/1` | Combined plug definition | 135 | `插头定义，公插针和母插针` |
| `103/1/2` | Male plug definition | 10 | `插头定义，公插针` |
| `103/1/3` | Female plug definition | 125 | `插头定义，母插针` |
| `101/2/1` | Combined contact | 362 | `IEC_SYS_Symbol/XBS` |
| `101/2/4` | Male contact | 47 | `IEC_SYS_Symbol/XSD` |
| `101/2/5` | Female contact | 315 | `IEC_SYS_Symbol/XBD` |
| `101/2/2` | Combined PE | 132 | `PE公插针和母插针` |
| `101/2/6` | Male PE | 8 | `PE公插针，2个连接点` |
| `101/2/7` | Female PE | 124 | `PE母插针，2个连接点` |

The role assignment is based on the observed combinations. In variant `1`, the 10 male and 125 female product descriptions align with distinct plug and contact codes. Across every part, `CS` has the same ordered terminal labels and a common set of codes for both sexes. We interpret this as the combined representation. The runtime checks the code combination and labels, independently of brand, filename, variant name and language.

The six [unique names](../../packages/ads-mapper/src/system-catalog.json) use `featureDefinition`. The three ordinary contact names each occur twice in the [catalog snapshot](../../packages/ads-mapper/src/macro-map-data.ts). Those rows use the [system symbol pair](../../packages/ads-mapper/src/symbol-number-data.ts) alone. Only the library and symbol names are written. No local numeric IDs are exported.

### Example from HIR.14640

Each variant shares order number `14640` and keeps a separate material key.

| Variant | Before | Now | Ordered native rows |
|---|---:|---:|---|
| `1` | 0 | 5 | Female definition, XBD 1, XBD 2, XBD 3, female PE |
| `CS` | 0 | 5 | Combined definition, XBS 1, XBS 2, XBS 3, combined PE |
| `NFD` | 0 | 0 | Empty |

The definition is the main row with a null pin, unless the source disallows main status. A contact gets its exact `terminalNr` once in `linkPointIndex`. In this group it labels a contact. Treating it as a PLC plug prefix would misplace the number. `description` goes to `featureDesc` and `connectiondescription` to `linkPointDesc`. HIR.934449002 and HIR.934450002 supply `BN`, `WH`, `BU` and `BK` on two variants each. No color is inferred.

The mapper requires unique source positions, one leading definition and compatible numeric or explicit PE contacts. Duplicate labels, mixed contact roles, missing identifiers or conflicting PE data reject the group and produce a warning. Mixed function families and already normalized templates retain their existing paths. These rules do not establish mappings for arbitrary contact labels or other connector families. A synthetic macro could replace native rows during import, so these definitions block macro binding. With remarks enabled, `edzImport.templateRows` links each native row to its variant's zero-based XML index.

## Scope of the improvement

| All 474 split files | Phase 11 | Phase 12 |
|---|---:|---:|
| Native template candidates | 503 / 4,518 | 1,761 / 4,518 |
| Approximate templates | 293 | 293 |
| Unmatched templates | 3,722 | 2,464 |
| Native terminal labels | 621 / 3,989 | 1,609 / 3,989 |

The other 339 files still account for all 2,464 unmatched templates. All 339 and the previous 23 original exports matched their Phase 11 ADS files after excluding the export timestamp. The largest remaining family is `300/4/5` with 1,712 occurrences. The targeted connector result cannot be used as an overall conversion percentage.

## Reproduce the check

Use the [Phase 4 prerequisites](phase4.md#reproduce-locally) and unpack the [verified Phase 11 release](phase11.md#reproduce-locally) into `.scratch/hir`. Use a fresh ADS directory. The input list below selects the 135 files from the published inventory.

```bash
pnpm build:mapper
pnpm test:mapper
python3 scripts/e2e/test_edz_coverage.py -v
mapfile -t inputs < <(python3 - <<'PY'
import csv
from pathlib import Path
for item in csv.DictReader(open('docs/ads-90/phase11-files.csv', encoding='utf-8')):
    if item['sibling_variants'] == '3':
        print(Path('.scratch/hir') / item['source_file'])
PY
)
test "${#inputs[@]}" -eq 135 || exit 1
node scripts/e2e/edz-coverage.mjs .scratch/connector-ads "${inputs[@]}" > .scratch/converted.jsonl
python3 scripts/e2e/edz-coverage.py --require-connectors --require-variants --check-details \
  .scratch/connector-ads "${inputs[@]}" > .scratch/connectors.jsonl
```

The [verifier](../../scripts/e2e/edz-coverage.py) checks the actual saved row, code family, main status, identity, order, literal label, description and symbol or definition. The connector flag requires at least one definition and contact and applies the full function check to the input set. All 135 reopened ADS files passed schema validation without warnings. Thirteen altered copies were rejected, covering swapped symbols and labels, wrong library, numeric IDs, wrong definition or PE role, reordered rows, incorrect main status, duplicate feature names, populated NFD, reused row pointers, bound macros and missing rows.

Native CLI and WebAssembly outputs agreed after excluding export time for HIR.14640, HIR.931434001, HIR.934449002, HIR.934450002 and HIR.934888101. The same five CLI files kept their feature rows with remarks disabled.
