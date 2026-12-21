# Phase 5 · EDZ to ADS 2D macro conversion

[Results by file](phase5-files.csv) · [Original package hashes and sources](phase4-files.csv) · [ADS evolution proposals](ads-evolution.md) · [Roadmap](roadmap.md)

**All 219 previously missing views have content in the saved ADS files.** Of the 217 schematic recoveries, 142 include ADS symbols and 75 are vector drawings. Both missing panel variants retain the letter B. This result covers the same 19 ABB, Pilz and Siemens export packages and 94 materials as [Phase 4](phase4.md). Fifty demo or generated controls were tested separately.

## What changed

| Representation | Phase 4 | Added with symbols | Added as drawings | Added layouts | Phase 5 |
|---|---:|---:|---:|---:|---:|
| Multi-line | 148 | 123 | 24 | — | 295 / 295 |
| Single-line | 10 | 10 | 6 | — | 26 / 26 |
| Overview | 20 | 9 | 45 | — | 74 / 74 |
| **Schematics** | **178** | **142** | **75** | — | **395 / 395** |
| Panel | 84 | — | — | 2 | 86 / 86 |

**Symbol coverage is 320/395 (81.0%).** This includes 319 independent window views and one pre-existing material-bound view in F08. The converter's window counter reports 394 because it includes the 75 drawings and excludes that bound view. The 86 panel variants occupy 84 layout resources. Both counts are now available in the report.

Matching requires the same input hash, source part and part variant, representation and letter, with nonempty content on a referenced ADS resource. Each view is consumed once. Reopening the old and new files showed identical variant payloads for all 178 earlier schematic matches and all 84 earlier panel matches. All 1,809 material feature rows and the retained source records compared equal. A matching view does not establish complete electrical behavior or visual equivalence.

## What the converter now preserves

- **Large sources.** The two Siemens CPU packages F10 and F11 account for 126 recoveries, including 102 with symbols. In the normal WASM path the reader can examine up to 4 MiB of source EMA XML for an already decoded EDZ drawing. It keeps the 2 MiB inline limit, aggregate metadata budget and existing higher native limit. Ambiguous file and variant matches cannot supply new placement data.
- **Terminal placements.** The converter checks measured slots, source labels, object identity, plug, orientation and position. Missing and blank number fields stay anonymous. The four F11 single-line views use an explicit S142x5 border that agrees with the source object, extents and decoded insertion point. A bounding box alone cannot establish a visible frame.
- **Partial drawings.** An unconverted variant can accompany electrical views from the same referenced EMA. The mapper keeps the representation and letter, source geometry and literal captions. Empty text does not discard an entire drawing. Dynamic tags are omitted and counted. Each drawing carries `content.extra.edzGraphic` and has no generated symbols, wires or electrical links. The report flags `EMA_GRAPHIC_ONLY`. Alternate or missing source paths and duplicate keys are excluded from this fallback.
- **Panel variants.** F17 and F18 now contain separate A and B previews and shape data under one material layout each. F17 has four shapes in each view with distinct content and offsets. F18 has 688 shapes in A and 354 in B. The converter fits each panel independently and keeps its source letter.

## What still needs work

The 75 drawings contain 38,651 vector graph records. Of these views, 29 have 50 unresolved library references and 51 omit 53 dynamic tag fields. The counts overlap. The most frequent unresolved masters are SPECIAL/14/0 (16) and SPECIAL/43/0 (10). Of 45 graphics-only overviews, 31 have one measured PLC frame and zero decoded pins. Do not invent a base terminal for these frames. The [ADS proposal](ads-evolution.md) describes a placement option to test.

At least 49 of the drawings across 11 files would need symbols to reach 90% symbol presence in each applicable file. The CSV sums the positive differences between the rounded-up per-file target and its current symbol count. Presence is a limited test. A valid illustration may have no electrical content to map.

The [overall 90% conversion target](README.md#what-counts-toward-90) remains open. Confirm scale, orientation, captions, electrical meaning and material association in an actual import. Function candidates rose from 1,720 to 1,732 of 2,005 because the box check now matches 55 distinct candidates, up from 43. The 1,677 unflagged material rows are unchanged. There are 132 approximate and 141 unmatched templates, 125 unmatched terminal slots, five photo substitutions and six missing accessory targets.

## Verification

- All 69 conversions reopened and validated locally with zero errors. The 24 validator warnings all identify multi-line drawings without a symbol from which to derive features. The converter keeps those windows independent of the supplied material rows. The number of such warnings excludes single-line drawings and overviews.
- All 180,929 SVG fragments parsed. The [panel check](../../scripts/e2e/edz-panel-verify.mjs) compared all 5,335 line endpoints and polygon vertices across F17 and F18 against the decoded source geometry. Both axes agreed within 0.00001 mm after fitting. The four captions matched.
- A separate check of the nine files with PLC symbols verified 240 electrical views and 1,070 visible points. It checked 84 native box placements, including 83 with an adapted base contact. Those adaptations can change specialized symbol behavior. The ACS510 regression retained 798 feature rows and 1,596 unique occurrence links including 76 repeated PE cases.
- The test used the locally built WASM reader and mapper with macros, extension remarks and name precedence enabled. No EPLAN installation or live Eleace import was used.

The native CLI was checked separately on F11 and F17–F19. Its view keys, kinds, symbol and graph counts, and drawing loss counts matched the WASM run. Photos can differ because the native profile admits larger originals. For F11 the extracted JSON was about 85 MiB. In a local debug build, switching to QuickJS’s built-in JSON functions reduced F11 conversion time from 707 seconds to 176 seconds. This is a single comparison under concurrent load. The old and new CLI results for all four inputs were identical apart from the export timestamp. Running the native mapper and Node on the same F11 intermediate JSON produced identical ADS fields except the export timestamp.

To reproduce, run the [Phase 4 commands](phase4.md#reproduce-locally) on this revision with a fresh output directory. Match the SHA-256 values in both logs against the CSV. The independent inventory now returns `details[].matched_views` with source type/ID, kind and symbol counts for schematic views. Check that `unmatched_views` is empty, that the three schematic kinds sum to the source count, and that `view_layout` equals the panel count. The independent check rejects marked drawings with inconsistent source keys, missing vector data or electrical content. Keep F02's dummy macro denominator unknown.

For files named by their CSV IDs, run the additional checks from the repository root with Bash.

```sh
node scripts/e2e/edz-panel-verify.mjs .scratch/phase5 .scratch/inputs/F{17,18}.edz
node scripts/e2e/plc-verify.mjs .scratch/phase5/F{05,06,09,10,11,12,13,15,19}.ads
python3 scripts/e2e/ads-svg-verify.py .scratch/phase5/*.ads
node scripts/e2e/acs510-verify.mjs .scratch/inputs/F00.edz
```
