# Phase 13 · Hirschmann network and bus switch ports

[174 affected files](phase13-files.csv) · [19 drawing exceptions](phase13-review.csv) · [Input hashes](phase11-files.csv) · [Previous results](phase12.md) · [ADS design notes](ads-evolution.md) · [Roadmap](roadmap.md)

**All 1,712 `300/4/5` part templates now have native ADS feature rows.** We reopened the 174 affected ADS files and checked every port against the EDZ XML. All 1,611 designated ports and 101 plug-only ports retained their plugs, descriptions and order. A second conversion with macros and extension remarks disabled produced the same feature lists.

These are file-level checks on a [third-party split of a Hirschmann export](phase11.md#which-files-were-tested). We verified each input hash. The part templates and linked drawings provide evidence for the mapping. A live Eleace import and independent certification of the code correspondence remain open.

## How a port maps

The [OpenECraft parts reader](../../crates/vendor/openecraft/crates/openecraft-parts/src/eplan.rs) builds a normalized function only when a designation is present. Its function kind does not identify `300/4/5`. The [EDZ adapter](../../crates/edz-worker/src/source_xml.rs) retains the source templates and links normalized rows to their XML positions. The [mapper](../../packages/ads-mapper/src/device-points.ts) now checks the category, group, ID, source position, plug and designation. The [row builder](../../packages/ads-mapper/src/mapper.ts) inserts unnumbered sockets in the correct order, including on 54 parts with both forms.

The [ADS catalog](../../packages/ads-mapper/src/system-catalog.json) has two electrical entries under the network and bus branch. We used the unique switch connection definition `网络电缆连接点/总线电缆连接点, 开关连接点` for `300/4/5`. The existing `300/4/1` mapping stays general. The source code determines the role, including for USB and serial ports. The label supplies the description. The mapper writes the definition name, omits local IDs and symbols, and marks the port as a secondary function. A synthetic macro binding could replace these rows during import, so the window drawings remain separate resources.

| Part | Plug | Source designation | ADS `linkPointIndex` | ADS `linkPointDesc` |
|---|---|---|---|---|
| HIR.942014002 | X5 | `1-8` | `X5.1-8` | V.24 |
| HIR.942014002 | X101 | absent | `null` | OPT_ENET 1 |
| HIR.942146001 | X5 | `CTS/RTS/GND/RXD/TXD` | `X5.CTS/RTS/GND/RXD/TXD` | RS232 |
| HIR.942148011 | X101 | `1-9` | `X101.1-9` | CH1 |

Every row also carries the plug in `plugLocationAuto`. The 1,522 occurrences of `1-8` each denote one source designation. The converter never expands a range or slash-separated signal label into individual pins. It declines the switch definition on a missing plug, conflicting position, placeholder dot, multiple slots or failed normalized source link. The raw `plcbussystem` value survives in optional source metadata. ADS 1.0 has no corresponding native field on the [feature row](../spec/ea-part-structure.types.ts).

## When a drawing differs

We checked the part's referenced EMA files inside the EDZ for a unique SPECIAL O17 object with the same function code, plug, designation and description. The [verifier](../../scripts/e2e/edz-coverage.py) checks multiline and overview views separately. An object match supports the source interpretation. It cannot establish how Eleace will render a socket.

| Exact drawing match | Ports |
|---|---:|
| Both views | 1,627 |
| Multiline only | 32 |
| Overview only | 34 |
| Neither view | 19 |

The [19 exceptions](phase13-review.csv) retain the part values. Nine USB templates omit a designation where a drawing says `1`. Eight RS32 templates say `X201` through `X208` where the drawings use `X103` through `X110`. Two RS20 ports have no corresponding USB or RJ11 record in the checked views. No drawing value was copied into these part rows.

## Full split catalog

| All 474 EDZ files | Phase 12 | Phase 13 |
|---|---:|---:|
| Native template candidates | 1,761 / 4,518 | 3,473 / 4,518 |
| Approximate templates | 293 | 293 |
| Unmatched templates | 2,464 | 752 |
| Supplied terminal slots in native fields | 1,609 / 3,989 | 3,321 / 3,989 |

The 174 affected parts also have **342 unmatched and 287 approximate templates outside this family**. The largest gaps across all files are `4/1/4` (294) and `300/2/7` (215). Each of the 98 files with `4/1/4` has three such templates and one `400/1/1`. The port count measures one family. It cannot establish 90% overall conversion coverage.

All 474 files passed ADS validation. The same 237 warnings about graphic views without symbol objects remained, including 226 on affected parts. All 174 affected window macros retained their drawing content. Adding the switch definition shifted local resource keys and the corresponding references. All 772 previously linked feature rows on affected parts retained their values after matching by XML index and excluding local row IDs. The 300 unaffected files and the 23 original exports matched the previous outputs after excluding export time.

### CLI and WebAssembly

Seven comparisons used HIR.942003001, HIR.942014002, HIR.942141020, HIR.942146001, HIR.942148011, HIR.943969401 and HIR.RS32-0802T1T1SPAEHFXX.X. All material records agreed with `edz convert --macros --name-wins`. All seven retained their native rows with `--no-remark`. Three had drawing coordinate differences of at most 0.000152 drawing units. For HIR.942148011 the CLI embedded the original 6,652,190-byte JPEG. WebAssembly used a smaller image under its [3 MiB picture limit](../../crates/edz-worker/src/limits.rs). This pre-existing difference is outside the port mapping.

## Reproduce the checks

Use the [Phase 4 prerequisites](phase4.md#reproduce-locally) and [verified Phase 11 archive](phase11.md#reproduce-locally). Unpack into `.scratch/hir` and choose a fresh output directory.

```bash
pnpm build:mapper
pnpm test:mapper
python3 scripts/e2e/test_edz_coverage.py -v
node scripts/e2e/edz-coverage.mjs .scratch/phase13-ads .scratch/hir/*.edz > .scratch/phase13-convert.jsonl
python3 scripts/e2e/edz-coverage.py --require-switch-ports --require-variants --check-details \
  .scratch/phase13-ads .scratch/hir/*.edz > .scratch/phase13-results.jsonl
python3 - <<'PY'
from collections import Counter
import json
totals = Counter()
with open('.scratch/phase13-results.jsonl') as results:
    for entry in map(json.loads, results):
        assert 'failure' not in entry
        totals.update(entry['counts'])
assert totals['switch_templates'] == totals['switch_match'] == 1712
assert totals['switch_numbered'] == 1611 and totals['switch_plug_only'] == 101
assert totals['candidate'] == 3473 and totals['unmatched'] == 752
PY
```

`--require-switch-ports` requires a nonempty set of verified switch ports and checks every supplied `300/4/5` template. Other function families may have remaining gaps. The verifier reads the actual saved fields and uses the extension only for identity, raw XML retention and row pointers. Fifteen deliberately altered files failed, covering invented pins, changed plugs, split labels, wrong main status, definition, description, ID or symbol, order, macro binding, missing or extra rows, reused links, changed bus metadata and approximate flags.
