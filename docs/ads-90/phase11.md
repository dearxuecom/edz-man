# Phase 11 · Manufacturer variants, assembly quantities and earth pins

[474 file results](phase11-files.csv) · [13 terminal checks](phase11-earth.csv) · [ADS design proposals](ads-evolution.md) · [Phase 10](phase10.md)

**135 Hirschmann parts produced 405 separate ADS materials.** Each retained its source variant ID, order number, package key, specification label, attributes and ordered template lists. **All 1,258 connector templates on these parts remain in source metadata only.** A consumer reading native ADS function rows gets none of them. The converter still needs connector mapping before those materials can be counted as fully converted.

**No manufacturer assembly quantities were available.** We verified the locations and warning fields of all 13 remaining Siemens conflicts. None of the additional evidence establishes an unambiguous PE or FE classification. The converter keeps both values.

## Which files were tested

| Source | EDZ files | ADS materials | Parts with sibling IDs | Component rows | Explicit quantities |
|---|---:|---:|---:|---:|---:|
| [Previous original exports](phase10-files.csv), rerun | 23 | 98 | 0 | 0 | 0 |
| Hirschmann catalog split by a third party | 474 | 744 | 135 | 0 | 0 |
| [D01, public XML demo](phase8.md) | 1 | 6 | 1 | 0 | 0 |
| [D02, derived assembly control](../../scripts/e2e/edz-phase8-fixture.py) | 1 | 4 | 2 | 9 | 8 |

The [edzsplit-rs v0.2.3 release](https://github.com/wuwenhou/edzsplit-rs/releases/tag/v0.2.3) distributes [Hirschmann-split-474.zip](https://github.com/wuwenhou/edzsplit-rs/releases/download/v0.2.3/Hirschmann-split-474.zip). Its SHA-256 matched the published digest `056ff4e0bcb5b9bed2dc144902cd2757edff66a2ffade598df7dc4854eba3d5b`. Each distinct EDZ was converted as supplied. The upstream author reports splitting and deduplicating a manufacturer export. We could check the distributed files, but could not compare their contents with the original unsplit archive. Cross-file references can therefore remain external. The inventory records each input hash. No manufacturer files are checked into this repository.

## Variant behavior

For `HIR.14640` the three records share material and order number `14640`. Their electrical definitions differ.

| XML variant | ADS refKey | Templates in saved source | Native rows |
|---|---|---:|---:|
| `1` | `mat::14640::variant::1` | 5, starting with `103/1/3` | 0 |
| `CS` | `mat::14640::variant::CS` | 5, starting with `103/1/1` | 0 |
| `NFD` | `mat::14640::variant::NFD` | 0 | 0 |

The [verifier](../../scripts/e2e/edz-coverage.py) now checks each sibling against its own XML, including the empty list. Across 135 parts, `1` and `CS` each have 629 templates and 494 terminal labels. All 135 `NFD` variants stay empty. The 988 contact templates use `terminalNr` without `connectionDesignation`. The remaining 270 are unnumbered plug definitions. The [vendored OpenECraft part reader](../../crates/vendor/openecraft/crates/openecraft-parts/src/eplan.rs) requires a designation to construct a normalized function. Our [adapter](../../crates/edz-worker/src/source_xml.rs) retains the XML. The [mapper](../../packages/ads-mapper/src/device-points.ts) has no equivalent fallback for these connector codes. Disabling source remarks loses that evidence.

| Source family | Codes and counts | Native mapping to check next |
|---|---|---|
| Plug definitions | `103/1/1` × 135, `103/1/2` × 10, `103/1/3` × 125 | Check the definition independently of its contact rows. |
| Contacts | `101/2/1` × 362, `101/2/2` × 132, `101/2/4` × 47, `101/2/5` × 315, `101/2/6` × 8, `101/2/7` × 124 | Verify the ADS contact type and the field for `terminalNr`. Keep explicit PE labels. |

### Other results across all 474 files

All 474 ADS files validated and reopened. The 237 validation warnings concern views without symbol graphs. The catalog check matched 744 material identities by source part and variant, 2,967 language entries, 13,601 nested records and 3,728 accessory references with targets. The 12 empty accessory slots in `HIR.934888101` lack `partnr`. Their attributes survived at all 36 effective positions across three variants. The verifier rejects invented links and requires the original empty slots.

| Check | Result | Interpretation |
|---|---:|---|
| Function templates | 503 candidates, 293 approximate, 3,722 unmatched / 4,518 | Includes the 1,258 unmatched sibling templates. |
| Supplied terminal labels | 621 / 3,989 | Native matches only. |
| Original photo bytes | 676 / 694 | Seventeen saved hashes differ and one referenced photo has no saved image. |
| Schematic and panel views | 456 / 456 and 371 / 371 | The schematics are drawings. File presence cannot establish electrical equivalence. |
| Selected native identity and measurement fields | 2,362 / 2,370 and 1,368 / 1,369 | Per-file misses are listed in the inventory. |

The previous 23-file set again matched all 98 materials, 2,054 effective templates and 2,079 supplied terminal slots under the [Phase 10 rules](phase10.md). The two populations differ substantially. A successful catalog or file validation alone cannot support a 90% overall conversion claim.

## Assembly quantities

In the Hirschmann XML, 443 nonzero `P_ARTICLE_PACKAGINGQUANTITY` values describe sales packs. The 1,316 `accessoryposition` elements describe accessory slots. None is an `assemblyposition` or `componentposition`. The required-quantity test failed as expected on this set. Searches of additional public repositories and releases found no usable manufacturer assembly, and direct manufacturer sites were unavailable from this instance.

D02 retained all eight quantity strings and labels, including `0` and `1,50`. Its ninth component remained unspecified. This control verifies quantity handling and variant targeting. The remaining test needs a manufacturer EDZ with component positions and a per-position `quantity` or `count`. An untouched archive containing both assemblies and sibling variants would also test relationships before splitting.

## Siemens PE and FE

The [row inventory](phase11-earth.csv) matches each XML template with its multiline O17, overview O17, unique physical `terminalPosition` and reopened ADS row. All **13/13** identify X80 pin 2. The ADS definition retains PE, the source signal stays FE, and the visible warning and `reviewRequired` flag survive. CPU 1216 and 1217 share a macro and terminal pattern. Their material identities keep the two occurrences separate. These checks locate a conflict within one manufacturer's files. They cannot certify the electrical role.

| Models | Separate documentary check | Decision |
|---|---|---|
| Ten 1212C, 1212FC, 1214C and 1214FC CPUs | [Siemens G2 system manual](https://github.com/jefersonbraun-projects/automacao-mqtt-aviario-tagoio-siemens-s7-1200/blob/f323f22ddbac14bf37aa9b54dcf159dece052816/docs/manuais-e-datasheets/S71200_G2_system_manual_en-US_en-US.pdf), A5E52923928-AB, pages 286–288, 298–299, 309–311 and 321–322. All ten tables say GND. The diagrams' notes call it chassis ground. Pages 43–44 discuss functional earth at CPU level. | Ground confirmed. No explicit pin-specific PE or FE label found. |
| 1216, 1217 and CSM 1277 | The enclosed Siemens G2 selection catalog identifies the order numbers on pages 16, 17 and 39. The reviewed manual lacks matching pin tables. | Within-package location verified. Independent pin classification remains open. |

The manual SHA-256 was rechecked against [Phase 10](phase10.md#reproducible-sources). F06 was already verified separately and is excluded from the 13. No runtime override was added.

## Reproduce locally

Use the [Phase 4 prerequisites](phase4.md#reproduce-locally). Download the linked release and name it `.scratch/Hirschmann-split-474.zip`. Use fresh output directories. These commands run locally without EPLAN.

```bash
pnpm build:mapper
python3 scripts/e2e/test_edz_coverage.py -v
echo '056ff4e0bcb5b9bed2dc144902cd2757edff66a2ffade598df7dc4854eba3d5b  .scratch/Hirschmann-split-474.zip' | sha256sum -c - || exit 1
unzip -q .scratch/Hirschmann-split-474.zip -d .scratch/hir
node scripts/e2e/edz-coverage.mjs .scratch/hir-ads .scratch/hir/*.edz > .scratch/hir-convert.jsonl
python3 scripts/e2e/edz-coverage.py --require-variants .scratch/hir-ads .scratch/hir/*.edz > .scratch/hir-results.jsonl
```

For the earth check, download F10, F11 and F15 from the [source URLs](phase10-files.csv) and save them by ID. Expect 8, 4 and 1 verified positions respectively.

```bash
inputs=(.scratch/inputs/F{10,11,15}.edz)
node scripts/e2e/edz-coverage.mjs .scratch/earth-ads "${inputs[@]}"
python3 scripts/e2e/edz-coverage.py --check-earth --check-functions --check-catalog \
  .scratch/earth-ads "${inputs[@]}" > .scratch/earth.jsonl
```

Run `--require-quantities` on manufacturer candidates separately from D02. These flags test the supplied data. They cannot certify its origin. Both required-case flags apply across the input set. Check each file's counts when both cases must occur in a single archive.

The native CLI and WebAssembly produced identical material records on HIR.14640, HIR.931434001, HIR.934888101, F10, F11, F15 and D02. After excluding export time, only F10 and F11 differed in drawing resource numbers, by at most 0.000038 drawing units. SVG syntax checks passed on 213,697 Hirschmann and 181,448 original fragments. Fourteen negative cases rejected corrupted or absent evidence, including template reorder, leakage into NFD, an invented link, altered quantity, missing review warning, a missing or duplicate physical pin and an inconsistent overview.
