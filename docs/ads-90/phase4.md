# Phase 4 · EDZ to ADS across manufacturers

[Per-file results, SHA-256 hashes and public sources](phase4-files.csv) · [Coverage rules](README.md#what-counts-toward-90) · [Roadmap](roadmap.md)

**The 90% target remains unmet.** All 69 inputs produced ADS 1.0 files that reopened and passed local validation. The 19 EPLAN export packages contained 94 distinct parts, with one variant each. All 94 matched a material. Only 178 of 395 schematic variants matched a populated macro view. Six accessory references in a Siemens relay produced no ADS accessory items.

## Which samples count

- **19 export packages** contain a manifest, EPLAN part XML and ABB, Pilz or Siemens records. This is the main comparison. F00 is the supplied ABB ACS510, identified by hash. The other 18 are public copies. The manufacturer is the brand in the data. The origin and accuracy of public copies have not been certified by the manufacturers.
- **59 additions to the earlier ten-file run** comprise ten Siemens packages F10–F19 with 46 materials, and 49 generated packages F20–F68. The new Siemens files alone matched 75/281 schematic variants and 629/808 function candidates. They include power supplies, a filter, drives and S7-1200 G2 parts.
- **Separate controls** include the 49 simulator packages labeled with 12 brands and the older F02 DEMO fixture with three invented parts. The simulator files have no function templates or views. All 49 matched the five identity fields and three dimensions. Their mounting-space field contains mounting instructions in Spanish, so it cannot be checked as a numeric area. F02 uses a four-byte dummy macro and references unresolved macros. Its view count is unknown. The controls add 52 materials and are excluded from every table below.

The main set is Siemens-heavy. It cannot establish performance across the entire Data Portal. The previous ten-file baseline included F02, so its total of 51 materials becomes 48 in the main set before adding the 46 new ones.

## What reached ADS

Each ratio is a separate test of the original EDZ against saved ADS. Lower bounds on remaining work use the current check for each file individually. For each row, sum the positive shortfalls from `ceil(0.90 × source items)` over applicable files. A candidate still needs a semantic check. Never add the rows together to estimate overall coverage.

| Check | Matches / source | Rate | Files below 90% / applicable | Additional matches needed |
|---|---:|---:|---:|---:|
| Core identity and positive measurements | 961 / 981 | 98.0% | 1 / 19 | 2 |
| Nonzero variant values found in specification text | 0 / 299 | 0% | 16 / 16 | 276 |
| Functions with an unflagged row or matching box candidate | 1,720 / 2,005 | 85.8% | 13 / 18 | 199 |
| Terminal slots with matching label and supplied description | 1,909 / 2,034 | 93.9% | 9 / 18 | 67 |
| Schematic variants with matching macro content | 178 / 395 | 45.1% | 11 / 18 | 191 |
| Panel variants with matching layout content | 84 / 86 | 97.7% | 2 / 18 | 2 |
| Main image associations with identical bytes | 89 / 94 | 94.7% | 3 / 19 | 5 |
| Accessory targets in ADS | 0 / 6 | 0% | 1 / 1 | 6 |

The two property checks are subsets. A typed native value could satisfy the property goal without appearing in specification text. The two view rows split one coverage group. Combined there are 262/481 view candidates (54.5%). There are 84 standalone symbol resources as well. A separate symbol can preserve artwork even when the corresponding macro view is absent.

| Export brand | Files | Materials | Core fields | Functions | Terminal slots | Schematic | Panel | Photos | Links |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ABB | 1 | 21 | 187/187 | 817/817 | 798/798 | 57/57 | 19/19 | 21/21 | — |
| Pilz | 2 | 20 | 162/181 | 199/225 | 285/285 | 20/20 | 20/20 | 20/20 | — |
| Siemens | 16 | 53 | 612/613 | 704/963 | 826/951 | 101/318 | 45/47 | 48/53 | 0/6 |

## Repair order

1. **Keep the 2D variants that the reader already sees.** All 395 schematic variants appear in the extraction counts. Of 217 without a matched macro view, 147 are multi-line, 54 overview and 16 single-line. F10 and F11 alone account for 126 of these. Review skipped variants against standalone symbols and preserve a labeled graphic fallback when editable conversion is unsafe. F17 and F18 each lack the second panel variant. Nine validator warnings across F12, F13, F15 and F19 flag macros without a multi-line variant. Inspect their material feature handling separately.
2. **Map the most frequent function and terminal gaps.** The reader reported 1,924/2,005 parsed templates. ADS contains 1,809 matched rows, including 132 flagged approximations. Counting 1,677 unflagged rows and 43 distinct box candidates leaves 153 unmatched templates. Start with `1302/2/1` (62 approximate, 14 unmatched), `300/4/1` (24 approximate, 43 unmatched) and `300/99/0` (27 approximate, 2 unmatched). These three definitions account for 172 of the 285 weak or missing matches. Preserve plug-only labels, grouped terminals and source positions. Recheck the 125 missing terminal slots. F10 and F18 account for 69 of them.
3. **Promote useful catalog fields out of remarks.** All 7,833 part/variant XML attributes survived in the original scope in remarks, including 4,841 zeros or blanks. The core checks passed for 450/470 identity fields and 511/511 measurements. F01 and F08 use the order number as the material number for 20 records. Keep the original part key searchable alongside it. The 299 nonzero variant values include 40 voltage types, 38 cross-sections, 35 power dissipation values and 32 voltages. Keep units and variant scope. Preserve the existing 19 ABB series links and 95 ratings from labeled notes. Separately audit the 16 nested user-property records, translations and unclassified zeros.
4. **Fix two image fallback paths.** Four original PNGs in F10 and F11 exceed the 2 MiB per-asset limit. In F15 two PM1207 filenames have identical source bytes. The shared asset keeps the first name, so the exact filename check misses the second and chooses a thumbnail. Resolve aliases by verified content and retain the asset budget. Check all five replacements against source hashes.
5. **Preserve external accessory references.** F03 contains six `accessoryposition` records under `SIE.3SK1211-1BW20`, including `SIE.3ZY1321-2AA00`. The reader returned no relationships. The targets are outside this package. Keep their part numbers, variant, position and required flag without inventing materials. Test in-package targets and quantities using a real assembly next.

## What the checks establish

- The independent inventory reads the original archive through libarchive and parses XML with defusedxml. It pairs material remarks by source part number and variant, then compares native fields separately. Core fields are part number (allowing the known brand prefix), brand, order number, model, one localized primary description, dimensions, area, weight and clearances where supplied. Numeric comparisons use mm and kg and a relative tolerance of 1e-12. Variant values exclude blanks, literal zero and the variant identifier. The specification check searches for the original value verbatim. The complete native property rate is still unknown.
- Effective templates come from the variant, falling back to the part. The check splits nonempty connection designations on line breaks or ¶, qualifies them by plug, and counts a plug-only designation once. One matching feature row is consumed per template. Equal labels can match in order, so physical ownership, direction and repeated labels need additional verification. The 447 terminal-position records are a separate source of geometry and may describe the same slots. No drawing occurrence or geometry record increases the slot count.
- A box candidate requires a corresponding pinless definition and a main SPECIAL/DC or SPECIAL/PLCC symbol, once per part variant across drawings (20 and 23 respectively). The view check matches source representation and variant ID against nonempty referenced macro or layout content. It accepts the window reference in the extension only when the actual ADS resource exists. The reader's 177 window views plus one symbol-macro view account for the 178 schematic matches. Scale, orientation, caption fidelity and native material binding remain open.
- Product photos are SHA-256 comparisons of source files and decoded ADS image data for each material. Relationships check the declared type and target. The source set lacks multi-variant parts, assemblies with quantities, replacements and secondary image sets. More independent manufacturer exports with these features are needed before a broader claim.
- The converter reported 547 resolved manifest items. The SVG check parsed 113,630 fragments with zero XML failures. This run checked saved packages locally. No live import was performed.

## Reproduce locally

Use converter revision `69f2ce1` and the audit scripts in this directory's revision. The source CSV pins each public file by URL and SHA-256. F00 stays local. Use a fresh output directory and unique EDZ basenames. Keep input archives, converted packages and detailed logs local.

After [project setup](../development.md#3-环境准备), use Node, Python 3.10+ and a system libarchive with 7z support. The audit uses [two Python dependencies](../../scripts/e2e/requirements-coverage.txt). Run from the repository root.

```sh
pnpm build:wasm
pnpm build:mapper
python3 -m venv .scratch/coverage-env
.scratch/coverage-env/bin/python -m pip install -r scripts/e2e/requirements-coverage.txt
node scripts/e2e/edz-coverage.mjs .scratch/phase4 a.edz b.edz > .scratch/conversion.jsonl
.scratch/coverage-env/bin/python scripts/e2e/edz-coverage.py .scratch/phase4 a.edz b.edz > .scratch/inventory.jsonl
python3 scripts/e2e/ads-svg-verify.py .scratch/phase4/*.ads
```

The [batch converter](../../scripts/e2e/edz-coverage.mjs) uses WASM, 2D macros, name precedence and extension remarks. It validates the unpacked gzip and refuses to overwrite an ADS. The [independent check](../../scripts/e2e/edz-coverage.py) reads the saved ADS and prints one JSON record per source with per-material gaps and definition counts. Match the two logs by input hash. Both scripts report individual failures and return nonzero on failure. Keep failed files pending. A successful exit does not imply a 90% score. Inspect unresolved macros, unknown XML tags and additional property or relationship types on any new inputs. The independent reader caps the expanded XML, macro and image data it reads at 512 MiB per input.
