# Phase 15 · Hirschmann power connections

[133 affected files](phase15-files.csv) · [297 source and ADS rows](phase15-rows.csv) · [Input hashes](phase11-files.csv) · [Phase 14](phase14.md) · [ADS design proposal](ads-evolution.md) · [Roadmap](roadmap.md)

**All 297 previously unmatched templates have a saved ADS row.** The audit found 291 unflagged native candidates and six approximate rows across four parts. The latter carry `N/-`, a dual AC/DC rating for which ADS has no single matching definition.

## How to read a row

The [OpenECraft parts reader](../../crates/vendor/openecraft/crates/openecraft-parts/src/eplan.rs) normally joins the plug and the designation. The [EDZ adapter](../../crates/edz-worker/src/source_xml.rs) also retains the raw part and variant templates. The [mapper](../../packages/ads-mapper/src/device-points.ts) checks the effective template index, unique position, definition, single designation and normalized pin before selecting a [catalog definition](../../packages/ads-mapper/src/system-catalog.json). It rejects duplicate pins within a plug and unsupported signal combinations.

| EDZ template | Signal and evidence | ADS definition | Rows |
|---|---|---|---:|
| `300/2/7` | `0V` (175), `0 V` (5), `0V_P1` (14), `0V_P2` (14) | `PLC 连接点, PLC卡电源(-)` | 208 |
| `300/2/7` | `N` opposite `L` | `PLC 连接点, PLC卡电源(N)` | 1 |
| `300/2/7` | `N/-` opposite `L/+` | `PLC 连接点, PLC卡电源(未定义)` with a review note | 6 |
| `300/2/1` | `n.c.` (22) or relay signals (44) | `PLC 连接点, PLC卡电源(未定义)` | 66 |
| `300/3/7` | `0V GND` (10) or `DI-` opposite `DI+` (6) | `PLC 连接点, PLC电源(-)` | 16 |

The paired cases require a unique pin 1 on the same plug as pin 2. The mapper checks `300/2/5` for `L` and `L/+`, and `300/1/2` for `DI+`. The positive pin keeps its existing mapping. A zero-volt label supports a return connection in these examples. The output makes no additional earth or potential assignment.

* **Terminal identity.** All 288 supplied plugs appear in `plugLocationAuto` and qualify `linkPointIndex`. Nine unqualified pins retain `2` with the plug omitted. Each row is a secondary function and uses the unique definition name without catalog IDs or a synthetic symbol.
* **Signal text.** `linkPointDesc` preserves `connectiondescription` on every row. All 44 relay points have `idx1="n.c."`. Their actual signals are `R1_in`, `R1_out`, `R2_in` or `R2_out`, 11 of each. The unspecified definition preserves the source family without inventing a relay contact type.
* **Review.** Filter the [row table](phase15-rows.csv) to `status=approx`. The six dual ratings retain `N/-` and the native `featureDesc` note `源信号 N/-，请核对中性线或负极`. The optional extension also includes their IDs in `approximateRowIds`. Disabling the extension leaves the note intact.
* **Drawing agreement.** An independent scan of the original EMA data found exactly one multiline `SPECIAL/34` object per target with the same definition, plug, designation and signal. All 297 object references are recorded in the table. A drawing confirms the supplied labels. It cannot settle the intended operating voltage or certify an ADS catalog equivalence.

## Results after reopening the files

The [public 474-file split](phase11.md#which-files-were-tested) matched the saved SHA-256 inventory. It contains 744 materials. These results apply to that split. No live Eleace import was performed.

| Hirschmann metric | Phase 14 | Phase 15 |
|---|---:|---:|
| Unflagged native function candidates | 3,865 / 4,518 (85.5%) | 4,156 / 4,518 (92.0%) |
| Approximate templates | 293 | 299 |
| Unmatched templates | 360 | 63 |
| Source slot values in native fields | 3,615 / 3,989 | 3,912 / 3,989 (98.1%) |

The candidate count excludes all 299 approximations. Slot coverage includes verbatim pin values on approximate rows and the conductor designations counted since Phase 14. Neither percentage measures overall EDZ conversion fidelity.

Within the 133 files, all 2,068 previously linked rows kept their field values and quality flags after matching by template index and ignoring renumbered row IDs. The 297 new rows brought the total to 2,365 of 2,410 templates, including 284 approximate rows. All 133 files produced the same native rows with macros and extension remarks disabled. The 341 other Hirschmann outputs and all 23 original exports matched prior outputs apart from export time. The originals retained all 2,054 template matches and 2,079 slots.

The 237 existing drawing validation warnings across the catalog include 176 on the 133 changed files. In 11 CLI spot checks, both CLI and WebAssembly passed validation and gzip round trips, with identical native feature lists including 31 target rows. Eight files differed in layout fields, one of those also in picture content. Two RSPE files differed in optional source views and EMA connection evidence. The raw EMA comparison includes both RSPE files. Use the native rows and the source table when comparing these channels.

The remaining 63 unmatched templates comprise `430/1/1` (35), `1302/99/1` (13), `1302/1/2` (5), `300/99/0` (5), `700/99/1` (4) and `801/99/1` (1). Approximate rows comprise `300/2/5` (216), `300/2/4` (71), `300/99/0` (6) and `300/2/7` (6).

## Reproduce the checks

Follow the [Phase 4 prerequisites](phase4.md#reproduce-locally) and [Phase 11 archive instructions](phase11.md#reproduce-locally). Start with a fresh output directory.

```bash
set -eo pipefail
pnpm build:mapper
pnpm test:mapper
python3 scripts/e2e/test_edz_coverage.py -v
node scripts/e2e/edz-coverage.mjs .scratch/power-ads .scratch/hir/*.edz > .scratch/power-convert.jsonl
python3 scripts/e2e/edz-coverage.py --require-power-points --require-switch-ports --require-cables \
  --require-variants --check-details .scratch/power-ads .scratch/hir/*.edz > .scratch/power-results.jsonl
python3 - <<'PY'
from collections import Counter
import csv, json
with open('docs/ads-90/phase11-files.csv', encoding='utf-8') as stream:
    expected = {r['source_file']: r['input_sha256'] for r in csv.DictReader(stream)}
total, codes = Counter(), Counter()
with open('.scratch/power-results.jsonl') as stream:
    for item in map(json.loads, stream):
        assert 'failure' not in item and expected.pop(item['file']) == item['sha256']
        total.update(item['counts'])
        for part in item['details']:
            codes.update(r['definition'] for r in part['function_matches']
                         if r['definition'] in ('300/2/7', '300/2/1', '300/3/7'))
assert not expected and codes == {'300/2/7': 215, '300/2/1': 66, '300/3/7': 16}
assert total['power_templates'] == total['power_match'] == total['power_multiline'] == 297
assert (total['card_minus'], total['card_neutral'], total['card_dual']) == (208, 1, 6)
assert (total['card_unspecified'], total['supply_minus']) == (66, 16)
assert (total['candidate'], total['approx'], total['unmatched']) == (4156, 299, 63)
assert total['slots_native'] == 3912
PY
```

The [verifier](../../scripts/e2e/edz-coverage.py) requires at least one power template with `--require-power-points`. It checks the persisted rows independently of other families. The full-catalog assertions separately require all three codes and their drawing evidence. Ten intentionally altered copies of HIR.GRS1030-16T9SM9Z9HHSE2SXX.X failed verification, covering definition, plug, pin, signal, review note, approximation flag, duplicate row, macro binding, retained source and row order.
