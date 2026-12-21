# Phase 14 · Hirschmann cable definitions and cores

[98 affected parts](phase14-files.csv) · [392 source and ADS rows](phase14-rows.csv) · [Input hashes](phase11-files.csv) · [Phase 13 baseline](phase13.md) · [ADS design notes](ads-evolution.md) · [Roadmap](roadmap.md)

**All 392 previously unmatched cable templates now have native ADS rows.** The 98 affected parts each contain one cable definition and three cores. The reopened files preserve all 294 core colors in source order, including 26 parts where green-yellow comes first. Of these cores, 291 have a verified cross-section. The three on HIR.942067101 have no supplied size and keep both size fields absent.

## Interpreting the EDZ

[OpenECraft's parts reader](../../crates/vendor/openecraft/crates/openecraft-parts/src/eplan.rs) skips a function with no `connectionDesignation` and normally joins `terminalNr` to the designation. This leaves the cable definition out of the normalized functions and produces labels such as `0,75.BN`. The [EDZ adapter](../../crates/edz-worker/src/source_xml.rs) also retains the original records and identifies the corresponding XML row. The [cable mapper](../../packages/ads-mapper/src/cable.ts) checks the normalized label and source index before separating the values.

| Source | Native ADS | Count |
|---|---|---:|
| `400/1/1` | `电缆定义` with `SPECIAL/CABDL` | 98 |
| `4/1/4` | `芯线/导线` with `SPECIAL/CDP` | 294 |
| Core `connectionDesignation` | `cableColor` (3205) | 294 |
| Core `terminalNr` confirmed by the cable size | `cabDiameter` (3206) | 291 |
| Explicit `mm²` in the cable designation, with unit code `1` | `cabUnit` (3207) | 291 |

The function definitions are unique in the [ADS tree](../../packages/ads-mapper/src/system-catalog.json). Each has a single matching SPECIAL symbol in the [catalog snapshot](../../packages/ads-mapper/src/macro-map-data.ts). The exported rows use names and omit local numeric IDs. The definition is the main row unless the source forbids it. All four rows have `linkPointIndex: null` and omit `plugLocationAuto`. The [macro planner](../../packages/ads-mapper/src/macro-map.ts) prevents synthetic macro binding from replacing the cable columns. The [ADS proposals](ads-evolution.md) explain the importer limitation.

The converter checks the declared wire count, one leading definition, unique source positions, normalized row links and each core's color or number. When the part gives a cross-section, its value must agree with every core and the count and size in the cable designation. The converter preserves the decimal comma. A conflicting group receives a warning and no guessed cable rows. This mapping covers the observed complete groups. Mixed groups, individual wire templates, other units and arbitrary cable notation need separate evidence.

| Sample | Ordered `cableColor` values | Size per core |
|---|---|---|
| HIR.10565 | BN, BU, GNYE | 0,75 mm² |
| HIR.16386 | BN, BU, GNYE | 0,5 mm² |
| HIR.934889083 | GNYE, BU, BN | 0,75 mm² |
| HIR.942067101 | BK, BU, GNYE | Absent |

The 57 cables marked `3G0,5mm²` supply 171 sized cores. Another 40 marked `3G0,75mm²` supply 120. The `characteristics` value on GNYE is `3` on 88 parts and `0` on ten. We preserve that raw value in the optional source data and avoid assigning an electrical role from color alone.

## Full catalog results

Each SHA-256 matched the [474-file Hirschmann split](phase11.md#which-files-were-tested). This third-party split cannot establish the contents of the original unsplit archive. Checks cover files and the catalog snapshot. Live Eleace import and independent certification of the code correspondence remain open.

| All 474 files | Phase 13 | Phase 14 |
|---|---:|---:|
| Native function candidates | 3,473 / 4,518 | 3,865 / 4,518 |
| Approximate templates | 293 | 293 |
| Unmatched templates | 752 | 360 |
| Source slot values in native fields | 3,321 / 3,989 | 3,615 / 3,989 |

The slot inventory includes the 294 conductor designations now preserved as colors. The verifier counts these under `slots_cable`. The 90.6% slot result measures this one group. Native function coverage is 85.5%. Neither is an overall EDZ conversion score.

All 98 cable files validated without warnings and kept their original pictures. The 376 other Hirschmann files and the 23 earlier original exports matched their prior ADS versions after excluding export timestamps. The catalog's 237 existing drawing warnings remained unchanged. The largest remaining gap is `300/2/7` with 215 occurrences.

## Reproduce the checks

Follow the [Phase 4 prerequisites](phase4.md#reproduce-locally) and unpack the [verified archive](phase11.md#reproduce-locally) into `.scratch/hir`. Use a fresh output directory.

```bash
pnpm build:mapper
pnpm test:mapper
python3 scripts/e2e/test_edz_coverage.py -v
mapfile -t cables < <(python3 - <<'PY'
import csv
from pathlib import Path
for row in csv.DictReader(open('docs/ads-90/phase14-files.csv', encoding='utf-8')):
    print(Path('.scratch/hir') / row['file'])
PY
)
test "${#cables[@]}" -eq 98 || exit 1
node scripts/e2e/edz-coverage.mjs .scratch/cable-ads "${cables[@]}" > .scratch/cable-convert.jsonl
python3 scripts/e2e/edz-coverage.py --require-cables --check-catalog --check-functions --check-details \
  .scratch/cable-ads "${cables[@]}" > .scratch/cable-results.jsonl
python3 - <<'PY'
from collections import Counter
import json
total = Counter()
with open('.scratch/cable-results.jsonl') as stream:
    for item in map(json.loads, stream):
        assert 'failure' not in item
        total.update(item['counts'])
assert total['cable_definition'] == 98 and total['cable_core'] == 294
assert total['cable_sized'] == 291 and total['cable_unsized'] == 3
assert total['templates'] == total['cable_match'] == 392
PY
```

The [verifier](../../scripts/e2e/edz-coverage.py) reads the EDZ XML and independently checks saved definitions, symbols, row order, IDs, cable fields, source records and macro binding. It rejects a set without cables. Eighteen altered files failed, including altered colors, wrong units, invented sizes, pins or plugs, changed order, extra cores, broken source pointers and a bound macro.

The CLI with `--macros --name-wins` and WebAssembly produced identical files after excluding export time for all 98 parts. WebAssembly preserved all 392 native rows with macro generation and extension remarks disabled. The CLI also passed `--no-remark` on six examples covering the observed size, order and characteristics combinations.
