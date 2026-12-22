# Phase 16 and remaining EDZ → ADS conversion checks

> The [497-file rebuild](coverage.md) supersedes the image counts below. Two TIFFs with `.jpg` names in HIR.942133272 and HIR.942133273 had byte-identical copies under JPEG names in earlier downloads. Rebuilding the Phase 16 reader skipped both. The current converter produces 691 unchanged pictures and three lossless PNGs for Hirschmann, or 789 unchanged pictures and three PNGs across both sets. It also links 36 supplemental pictures.

[48 Phase 16 rows](phase16-rows.csv) · [314 other reviewed rows](completion-rows.csv) · [497 file results](completion-files.csv) · [Phase 15 baseline](phase15.md) · [ADS evolution](ads-evolution.md)

The 474-file Hirschmann split now has a saved representation for every function template and every supplied terminal slot. Of 4,518 templates, **4,488 (99.34%)** have unflagged native candidates. Another 18 use descriptions to convey a type missing from the ADS catalog. Twelve dual-rated pins need review. These counts measure the reopened ADS files. They cannot establish how Eleace will render or re-export them.

## The requested 48 templates

The [OpenECraft parts model](../../crates/vendor/openecraft/crates/openecraft-parts/src/eplan.rs) supplies the normalized pins. The [EDZ reader](../../crates/vendor/openecraft/crates/openecraft-edz/src/archive.rs) links the attachments, and the [adapter](../../crates/edz-worker/src/source_xml.rs) retains the original part and variant templates. The [mapper](../../packages/ads-mapper/src/device-points.ts) checks those links before selecting ADS rows. All 48 templates on 13 parts retain their 67 slots.

| Source | Drawing evidence | ADS representation | Templates | Slots |
|---|---|---|---:|---:|
| `430/1/1` | `IEC_symbol/1573` | `IEC_SYS_Symbol/ANT` | 35 | 35 |
| `1302/99/1` | `SPECIAL/512` or `SPECIAL/427` | `SPECIAL/DCP2` and a variable-point description | 10 | 20 |
| `1302/99/1` | `SPECIAL/529` | General device point with an explicit four-slot description | 3 | 12 |

**WLAN antennas.** The name `天线` occurs at several levels of the ADS catalog. Each row therefore uses only the unique symbol and library pair. The material designation and signal are authoritative. The multiline drawing confirms 33. On BAT867, multiline labels `1a` and `1b` differ from the template. The overview confirms `1` and `2` with `WLAN 1` and `WLAN 2`. No additional pin is created from a trailing separator in a drawing.

**Variable device points.** The primary multiline variant must have a unique object with the complete ordered designations and descriptions. HIR.943875001 repeats the same objects in three views. Each template still yields one row. In HIR.943874001 the four PE slots stay together as `3 3.1 3.2 3.3`. The native `featureDesc` gives the slot count. The optional `edzImport.functionDetails` records the designations, template index, ADS row and drawing object. All 13 count as described rows. The CSV uses ` | ` between source lines.

## Completion of the other template families

| Phase 15 status | Templates | Result |
|---|---:|---|
| Missing | 5 | `1302/1/2` numbered PE device points, verified by plug, pin, PE signal and `SPECIAL/408` |
| Missing | 5 | `300/99/0` plug-only connections, verified against `SPECIAL/385`. Pin number stays null |
| Missing | 4 | `700/99/1` voltage-source boxes with empty slots serialized as semicolons |
| Missing | 1 | `801/99/1` owner-matched housing, retained as a box with its source code in the description |
| Approximate | 210 | `300/2/5` positive card supplies, preserving `24V_P1`, `24V_P2`, `24V*` and other literal labels |
| Approximate | 71 | `300/2/4` PE card connections corroborated by `SPECIAL/34` |
| Approximate | 6 | `300/99/0` variable optical connections. The range `1-2` is one source designation |
| Approximate | 12 | Six `L/+` and six `N/-` on four parts, retained as unspecified card supplies with native review notes |

The five owner-matched boxes use `SPECIAL/DC`, the catalog's black-box symbol. The converter checks the owner, absence of real pins, main-function eligibility and source position. Their specific meanings count as descriptions. For the dual AC/DC inputs, the reviewer should check both pins on each plug. The format proposal is in the [separate ADS document](ads-evolution.md). No wiring, address assignments, project edits or EPLAN runtime calls were added.

## Catalog results

| Hirschmann measure | Phase 15 | Current |
|---|---:|---:|
| Unflagged candidates | 4,156 | 4,488 |
| Described rows | 0 | 18 |
| Approximate rows | 299 | 12 |
| Unmatched templates | 63 | 0 |
| Source slots in native fields | 3,912 / 3,989 | 3,989 / 3,989 |
| Byte-identical product photos | 676 / 694 | 693 / 694 |
| Pixel- and profile-identical PNG conversions | 0 | 1 |

The [497-file table](completion-files.csv) separates the public [Hirschmann split](phase11.md#which-files-were-tested) from the [23 original exports](phase10-files.csv). The split is a third-party repackaging. Each source SHA-256 was checked. F00 is the supplied ACS510 export.

| File check | Hirschmann | Original exports |
|---|---:|---:|
| Materials paired with their source | 744 / 744 | 98 / 98 |
| Source attributes retained with extension enabled | 50,401 / 50,401 | 8,185 / 8,185 |
| Identity values matching native fields | 2,362 / 2,370 | 470 / 490 |
| Positive measurements matching native fields | 1,369 / 1,369 | 531 / 531 |
| Templates with a row or box | 4,518 / 4,518 | 2,054 / 2,054 |
| Slot values in native fields | 3,989 / 3,989 | 2,079 / 2,079 |
| Referenced schematic and panel variants present | 456 + 371 | 399 + 90 |
| Product pictures verified | 694 / 694 | 98 / 98 |
| Relationship records matched | 3,728 / 3,728 | 6 / 6 |
| Existing drawing validation warnings | 237 | 28 |

**Limits of the evidence.** The identity check compares the raw manufacturer fields with ADS display fields. Eight Hirschmann part numbers differ from `materialNo` under the existing naming rules. The raw source retains them. All 4,247 nonzero variant values across both sets survive in the extension, with 1,681 also found under recognized specification labels. An available view can contain graphics without editable symbols. The slot check includes conductor labels, unnumbered plugs and repeated slots. It does not certify physical connectivity. Fourteen PE/FE conflicts on the original exports retain their warnings. No live Eleace import was performed. These results do not establish a single overall conversion percentage.

**Pictures and measurements.** Seventeen previously substituted photos are restored as original JPEGs. The remaining BAT867 file has a JPEG suffix and a TIFF signature. The [bounded Rust decoder](../../crates/edz-worker/src/picture.rs) converts it to PNG, retaining all 3,411 × 4,663 RGB samples and the ICC profile. TIFF container metadata is not promised. Product pictures have a 10 MiB per-file limit. The browser's aggregate inline budget remains 48 MiB. The 5 MiB read limit for decoded EMA metadata includes the two RSPE drawings. HIR.943875001 uses the declared 12,579.42 mm² mounting area in place of the computed 12,579.421 mm².

**Assembly control.** The separate [derived assembly](../../scripts/e2e/edz-phase8-fixture.py) produced nine component rows. All eight quantities matched and the ninth stayed absent. Its two synthetic voltage sources lack the original owner drawings and remain unmatched by design. It is excluded from the 497 files. An untouched manufacturer assembly with explicit quantities is still needed for independent confirmation.

## Regression checks

After excluding export timestamps, the 328 unaffected Hirschmann files and 23 original exports matched their earlier ADS packages. In the 146 changed files all 2,239 previously unflagged feature rows kept their values after accounting for row IDs. Converting these files again without the optional source extension preserved all 2,601 native feature rows.

For 13 representative files the CLI and browser builds produced identical materials, including all 193 native rows. All 26 packages passed validation and a second pack/unpack cycle. Drawing numbers differed slightly in the layouts of eight files and in both the macros and symbols of one file. The maximum absolute difference in the serialized values, including SVG coordinates, was below 0.000305. The check compares saved values and does not test rendering.

## Reproduce

Use the [Phase 4 prerequisites](phase4.md#reproduce-locally), Pillow for checking TIFF against PNG, and [Phase 11 archive instructions](phase11.md#reproduce-locally). Start with fresh output directories. Place the 23 original files under their F identifiers in `.scratch/orig`.

```bash
set -eo pipefail
pnpm build:wasm
pnpm build:mapper
pnpm build:mapper-iife
pnpm check:embed
pnpm test:mapper
cargo test -p edz-worker --lib --test source_xml
cargo test -p edz-cli
python3 scripts/e2e/test_edz_coverage.py -v
node scripts/e2e/edz-coverage.mjs .scratch/ads .scratch/hir/*.edz > .scratch/hir-convert.jsonl
python3 scripts/e2e/edz-coverage.py --check-hirschmann --check-pictures --require-variants \
  .scratch/ads .scratch/hir/*.edz > .scratch/hir-results.jsonl
node scripts/e2e/edz-coverage.mjs .scratch/orig-ads .scratch/orig/*.edz > .scratch/orig-convert.jsonl
python3 scripts/e2e/edz-coverage.py --check-catalog --check-functions --check-earth --check-pictures \
  .scratch/orig-ads .scratch/orig/*.edz > .scratch/orig-results.jsonl
python3 - <<'PY'
from collections import Counter
import csv, json
with open('docs/ads-90/completion-files.csv', encoding='utf-8') as f:
    expected = {r['file']: r for r in csv.DictReader(f)}
assert len(expected) == 497
for group in ['hir', 'orig']:
    totals = Counter()
    with open(f'.scratch/{group}-results.jsonl') as f:
        for item in map(json.loads, f):
            row = expected.pop(item['file'])
            assert 'failure' not in item and item['sha256'] == row['input_sha256']
            for key in ('materials', 'candidate', 'described', 'approx', 'unmatched', 'slots_native', 'originals', 'lossless_png'):
                assert item['counts'].get(key, 0) == int(row[key]), (item['file'], key)
            totals.update(item['counts'])
    assert totals['unmatched'] == 0 and totals['slots'] == totals['slots_native']
    if group == 'hir':
        assert (totals['antenna'], totals['antenna_overview'], totals['variable_device']) == (35, 2, 13)
        assert (totals['candidate'], totals['described'], totals['approx']) == (4488, 18, 12)
assert not expected
PY
```

The [independent verifier](../../scripts/e2e/edz-coverage.py) requires drawing matches, saved columns, quality flags and source links for the reviewed families. `--check-hirschmann` allows only paired, flagged dual ratings as approximations. `--check-functions` continues to reject all approximations.
