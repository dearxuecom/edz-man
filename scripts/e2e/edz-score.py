"""Score a complete, hash-pinned EDZ catalog from local conversion and verification JSONL.

Default mode writes all findings. --require-90 also fails if any applicable
group on any file falls short. Missing evidence always fails the run.
"""
import argparse
import csv
import json
import sys
from collections import Counter
from pathlib import Path

GROUPS = ("properties", "functions", "terminals", "views", "images", "relationships")
DETAILS = ("property_native", "property_label", "distinct_labels", "property_document", "property_unmapped",
           "blank_or_zero", "property_provenance", "property_resource", "variant_in_spec", "attribute_labels",
           "described", "signal_conflict", "approx", "unmatched", "view_drawing", "view_layout",
           "drawing_anchor_match", "originals", "lossless_png", "document_image_match",
           "terminal_positions_match", "construction_positions_match", "drilling_positions_match", "views_3d")


def keyed(records):
    files = {}
    for row in records:
        key = row["file"]
        if key in files or "failure" in row:
            raise ValueError(f"{key}: duplicate or failed record {row.get('failure', '')}")
        files[key] = row
    return files


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_pair(manifest, converted, audit):
    name = manifest["file"]
    require(converted["sha256"] == audit["sha256"] == manifest["input_sha256"], f"{name}: EDZ hash mismatch")
    require(converted["ads_sha256"] == audit["ads_sha256"], f"{name}: validated and inspected ADS differ")
    require(converted["validation"]["valid"] is True and not converted["validation"]["errors"],
            f"{name}: invalid ADS")
    c = Counter(audit["counts"])
    require(int(manifest["materials"]) == c["expected"] == c["paired"] == c["materials"] == len(audit["details"]),
            f"{name}: incomplete or ambiguous material pairing")
    # A parser regression must not turn a known group into N/A.
    for key in ("attributes", "templates", "slots", "schematic", "panel", "images", "relationships"):
        require(int(manifest[key]) == c[key], f"{name}: source inventory changed for {key}")
    require(c["attributes"] == c["retained"] == c["blank_or_zero"] + sum(
        c["property_" + k] for k in ("native", "label", "document", "unmapped", "resource", "provenance")),
        f"{name}: incomplete property inventory")
    expected = {"drawing_anchor": "drawing_anchors", "detail": "detail_expected", "language": "language_entries",
                "sibling": "sibling_variants"}
    for key in ("terminal_positions", "construction_positions", "drilling_positions", "drawing_anchor",
                "plcbussystem", "plcbusinterface", "detail", "language", "sibling", "text_fields", "nested"):
        require(c[expected.get(key, key)] == c[key + "_match"], f"{name}: incomplete {key} evidence")
    for k in ("position_errors", "missing_patterns", "unconfirmed_offsets", "extra_anchors", "unresolved_macros",
              "quality_mismatch", "extra_document_links", "missing_review_warning", "shared_property_gaps"):
        require(not c[k], f"{name}: {k}={c[k]}")
    return c


def score_counts(c, clean):
    return {
        "properties": (c["property_native"] + c["property_label"] + c["property_document"] + c["distinct_labels"],
                       c["attributes"] - c["blank_or_zero"] - c["property_provenance"]
                       - c["property_resource"] + c["distinct_values"]),
        "functions": (c["candidate"] + c["box"], c["templates"]),
        "terminals": (c["slots_native"], c["slots"]),
        "views": (clean, c["schematic"] + c["panel"]),
        "images": (c["originals"] + c["lossless_png"] + c["document_image_match"],
                   c["images"] + c["document_images"]),
        "relationships": (c["accessory_visible"] + c["component_qualified"], c["relationships"]),
    }


def outcome(matched, total):
    require(0 <= matched <= total, "Invalid score counts")
    return "N/A" if not total else "pass" if 10 * matched >= 9 * total else "review"


def stricter_checks(scores, clean_drawings, document_links, native_documents=0):
    # An importer can discard extension-only image bindings. Some applications
    # also require schematic symbols, even when the source graphics survived.
    views, view_total = scores["views"]
    images, image_total = scores["images"]
    require(0 <= native_documents <= document_links <= images, "Invalid native document evidence")
    native_images = images - document_links + native_documents
    stricter = dict(scores, views=(views - clean_drawings, view_total),
                    images=(native_images, image_total))
    failures = [g for g, pair in stricter.items() if outcome(*pair) == "review"]
    return dict(views_with_symbols_or_layout=views - clean_drawings,
                primary_images_ok=images - document_links,
                native_images_ok=native_images,
                stricter_result="review" if failures else "pass", stricter_below_90=" + ".join(failures))


def score(manifest, converted, audit):
    name = manifest["file"]
    c = check_pair(manifest, converted, audit)
    review = []
    clean = clean_drawings = unresolved = omitted = tags = 0
    for d in audit["details"]:
        item = dict(file=name, part=d["part"], variant=d["variant"])
        for f in d["function_matches"]:
            if f["status"] in ("candidate", "box"):
                continue
            review.append(dict(**item, group="functions", source=f["definition"], position=f["position"],
                               reason=f["status"], row=f["row"], plug=f["plug"], pin=f["designation"],
                               signal=f["description"], unresolved="", omitted_tags=""))
        for v in d["matched_views"]:
            u, t = v.get("unresolved", 0), v.get("omitted_fields", 0)
            unresolved += u
            omitted += t
            tags += v.get("tag_fields", 0)
            if not u and not t and v["kind"] in ("window", "bound", "drawing", "layout"):
                clean += 1
                clean_drawings += v["kind"] == "drawing"
            else:
                review.append(dict(**item, group="views", source=v["source"], position="", reason=v["kind"],
                                   row="", plug="", pin="", signal="", unresolved=u, omitted_tags=t))
        for missing in d["unmatched_views"]:
            review.append(dict(**item, group="views", source=missing, position="", reason="missing",
                               row="", plug="", pin="", signal="", unresolved="", omitted_tags=""))
    require(tags == omitted, f"{name}: missing tag positions")
    row = dict(dataset=manifest["dataset"], file=name, materials=c["materials"])
    scores = score_counts(c, clean)
    failed = []
    for group, (matched, total) in scores.items():
        row[group + "_ok"], row[group + "_total"] = matched, total
        if outcome(matched, total) == "review":
            failed.append(group)
    for group in ("functions", "views"):
        ok, total = scores[group]
        require(total - ok == sum(i["group"] == group for i in review), f"{name}: incomplete {group} review")
    row.update(result="review" if failed else "pass", below_90=" + ".join(failed),
               warnings=len(converted["validation"]["warnings"]), unresolved=unresolved, omitted_tags=omitted)
    row.update({k: c[k] for k in DETAILS})
    row.update(stricter_checks(scores, clean_drawings, c["document_image_match"], c["document_native_match"]))
    row["input_sha256"] = audit["sha256"]
    return row, review


def native_views(row, audit, baseline):
    """Account for every formerly graphics-only view and unresolved reference."""
    name = row["file"]
    require(row["input_sha256"] == baseline["input_sha256"], f"{name}: drawing baseline mismatch")
    views, references = [], []
    for part in audit["details"]:
        for v in part["matched_views"]:
            if "recovered" not in v:
                continue
            item = dict(file=name, part=part["part"], variant=part["variant"], source=v["source"])
            placed = v["symbols"] > 0
            require(placed != bool(v["artwork"]) and v["kind"] == ("window" if placed else "drawing"),
                    f"{name}: missing or ambiguous drawing conversion")
            views.append(dict(**item, kind="placed" if placed else "pinless", symbols=v["symbols"],
                              recovered=v["recovered"], outlines=v["outlines"], groups=v["groups"],
                              unresolved=v["unresolved"], omitted_fields=v["omitted_fields"]))
            require(len(v["references"]) == v["recovered"], f"{name}: incomplete reference list")
            references.extend(dict(**item, **ref) for ref in v["references"])
    c = Counter(audit["counts"])
    require(int(baseline["view_drawing"]) == len(views) == c["converted_views"] + c["pinless_views"]
            and row["view_drawing"] == c["pinless_views"] == sum(v["kind"] == "pinless" for v in views)
            and c["converted_symbols"] == sum(v["symbols"] for v in views), f"{name}: drawing inventory changed")
    require(int(baseline["unresolved"]) == c["resolved_references"] == len(references)
            and row["unresolved"] == 0, f"{name}: drawing references incomplete")
    row.update({k: c[k] for k in ("converted_views", "pinless_views", "converted_symbols", "resolved_references")})
    return views, references


def strict_resources(row, audit, previous):
    """Require both native and legacy resources without counting either twice."""
    name = row["file"]
    c = Counter(audit["counts"])
    require(row["input_sha256"] == previous["input_sha256"], f"{name}: strict baseline mismatch")
    for group in GROUPS:
        require(row[group + "_total"] == int(previous[group + "_total"])
                and row[group + "_ok"] >= int(previous[group + "_ok"]), f"{name}: {group} regression")
    require(row["views_with_symbols_or_layout"] >= int(previous["views_with_symbols_or_layout"]),
            f"{name}: electrical view regression")
    groups, pictures = [], []
    for d in audit["details"]:
        item = dict(file=name, part=d["part"], variant=d["variant"])
        for view in d["matched_views"]:
            if view.get("pinless_group"):
                require(view["artwork"] and view["kind"] == "drawing" and view["symbols"] == 0
                        and view["group_shapes"] >= 2, f"{name}: invalid pinless view")
                groups.append(dict(**item, source=view["source"], group_id=view["pinless_group"],
                                   shapes=view["group_shapes"], outlines=view["outlines"],
                                   omitted_tags=view["omitted_fields"]))
        for doc in d["document_pictures"]:
            require(doc["native"] and doc["standalone"] and doc["letter"] and doc["letter"] != "A"
                    and doc["picture"] and doc["sha256"], f"{name}: incomplete document evidence")
            pictures.append(dict(**item, **doc))
    require(len(groups) == c["pinless_groups"] == int(previous["pinless_views"])
            and sum(g["shapes"] for g in groups) == c["group_shapes"], f"{name}: incomplete pinless groups")
    require(len(pictures) == c["document_native_match"] == c["document_standalone_match"]
            == int(previous["document_image_match"]), f"{name}: incomplete supplemental pictures")
    row.update(previous_strict=previous["stricter_result"], pinless_groups=len(groups),
               group_shapes=c["group_shapes"], native_documents=len(pictures))
    return groups, pictures


def write_csv(path, rows, keys):
    with path.open("w", newline="", encoding="utf-8") as f:
        table = csv.DictWriter(f, fieldnames=keys, lineterminator="\n")
        table.writeheader()
        for r in rows:
            table.writerow({k: " | ".join(v.splitlines()) if isinstance(v, str) else v for k, v in r.items()})


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--require-90", action="store_true")
    cli.add_argument("--native-2d", action="store_true",
                     help="Compare against the original 497-file drawing audit and export placements and references")
    cli.add_argument("--strict-native", action="store_true",
                     help="Also require all pinless groups, native document variants and 90%% strict file coverage")
    cli.add_argument("--manifest", type=Path, default=Path("docs/ads-90/completion-files.csv"))
    cli.add_argument("output", type=Path)
    cli.add_argument("conversion", type=Path)
    cli.add_argument("inventories", nargs="+", type=Path)
    args = cli.parse_args()
    if args.strict_native:
        args.native_2d = True
        with Path("docs/ads-90/native-2d/coverage-files.csv").open(encoding="utf-8") as f:
            previous = keyed(csv.DictReader(f))
        pinless, pictures = [], []
    with args.manifest.open(encoding="utf-8") as f:
        expected = keyed(csv.DictReader(f))

    def load(paths):
        for path in paths:
            with path.open(encoding="utf-8") as f:
                yield from map(json.loads, f)

    converted = keyed(load([args.conversion]))
    inspected = keyed(load(args.inventories))
    require(expected and expected.keys() == converted.keys() == inspected.keys(), "Missing or unexpected files")
    if args.strict_native:
        require(previous.keys() == expected.keys(), "Strict baseline inputs differ")
    if args.native_2d:
        with Path("docs/ads-90/coverage-files.csv").open(encoding="utf-8") as f:
            baseline = keyed(csv.DictReader(f))
        require(expected.keys() == baseline.keys(), "Drawing baseline inputs differ")
        views, references = [], []
    rows, review, fields = [], [], {}
    for name, manifest in expected.items():
        row, issues = score(manifest, converted[name], inspected[name])
        if args.native_2d:
            drawings, refs = native_views(row, inspected[name], baseline[name])
            views.extend(drawings)
            references.extend(refs)
        if args.strict_native:
            groups, docs = strict_resources(row, inspected[name], previous[name])
            pinless.extend(groups)
            pictures.extend(docs)
        rows.append(row)
        review.extend(issues)
        for name_scope, field in inspected[name]["fields"].items():
            fields.setdefault(name_scope, Counter()).update(field)
    totals = []
    for group in GROUPS:
        pairs = [(r[group + "_ok"], r[group + "_total"]) for r in rows]
        hits, source = map(sum, zip(*pairs))
        result = Counter(outcome(*p) for p in pairs)
        totals.append(dict(group=group, matched=hits, source=source,
                           percent=round(100 * hits / source, 4) if source else "N/A",
                           passed=result["pass"], below_90=result["review"], not_applicable=result["N/A"]))
        print(group, hits, source, result)
    require(sum(f["all"] for f in fields.values()) == sum(int(r["attributes"]) for r in expected.values()),
            "Incomplete field breakdown")
    args.output.mkdir(parents=True, exist_ok=True)
    if args.strict_native:
        def view_keys(items):
            return Counter((r["file"], r["part"], str(r["variant"]), r["source"]) for r in items)
        with Path("docs/ads-90/native-2d/coverage-views.csv").open(encoding="utf-8") as f:
            require(view_keys(pinless) == view_keys(v for v in csv.DictReader(f) if v["kind"] == "pinless"),
                    "Pinless source variants changed")
        require(pinless and pictures, "Missing group or picture inventory")
        write_csv(args.output / "coverage-pinless.csv", pinless, pinless[0].keys())
        write_csv(args.output / "coverage-pictures.csv", pictures, pictures[0].keys())
        print(f"{len(pinless)} pinless groups, {len(pictures)} native picture variants")
    if args.native_2d:
        require(views and references, "Missing native 2D evidence")
        write_csv(args.output / "coverage-views.csv", views, views[0].keys())
        write_csv(args.output / "coverage-references.csv", references, references[0].keys())
        print(f"{len(views)} former graphics-only views, {len(references)} recovered references")
    columns = "all blank zero provenance resource native label document unmapped".split()
    write_csv(args.output / "coverage-fields.csv",
              [dict(field=k, **{col: v[col] for col in columns}) for k, v in sorted(fields.items())],
              ["field", *columns])
    write_csv(args.output / "coverage-files.csv", rows, rows[0].keys())
    write_csv(args.output / "coverage-groups.csv", totals, totals[0].keys())
    write_csv(args.output / "coverage-review.csv", review,
              "file part variant group source position reason row plug pin signal unresolved omitted_tags".split())
    passed = sum(r["result"] == "pass" for r in rows)
    print(f"{passed}/{len(rows)} files passed all applicable groups")
    strict = sum(r["stricter_result"] == "pass" for r in rows)
    print(f"{strict}/{len(rows)} also passed "
          "requiring schematic symbols and excluding extension-only image bindings")
    if args.strict_native and 10 * strict < 9 * len(rows):
        return 2
    return 2 if args.require_90 and passed != len(rows) else 0


if __name__ == "__main__":
    sys.exit(main())
