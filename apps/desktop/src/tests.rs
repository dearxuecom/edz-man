use super::{
    catalog::Catalog,
    export::{self, Control, Format, Options},
    preview,
};
use sevenz_rust2::{ArchiveEntry, ArchiveWriter, EncoderConfiguration, EncoderMethod};
use std::{
    collections::{HashMap, HashSet},
    fs::{self, File},
    path::Path,
};

pub(super) fn fixture(dir: &Path, extra: &str) -> anyhow::Result<Catalog> {
    let path = dir.join("demo.edz");
    let mut zip = ArchiveWriter::new(File::create(&path)?)?;
    zip.set_content_methods(vec![EncoderConfiguration::new(EncoderMethod::COPY)]);
    let mut manifest = String::from(r#"<manifest version="2.0"><packages>"#);
    for n in 1..=3 {
        let id = format!("TEST.P{n}");
        let xml = format!(
            r#"<partsmanagement><part P_ARTICLE_PARTNR="{id}" P_ARTICLE_TYPENR="M{n}" P_ARTICLE_MANUFACTURER="TEST" P_ARTICLE_DESCR1="en_US@Switch;zh_CN@开关;"><userproperty P_ARTICLE_FREE_DATA_IDENTNAME="TEST.property{n}"/></part></partsmanagement>"#
        );
        manifest.push_str(&format!(r#"<package type="propertydefinition" key="TEST.property{n}"><items><item type="partxml" name="propertydefinition" locator="TEST.property{n}.xml"/></items></package>"#));
        zip.push_archive_entry(
            ArchiveEntry::new_file(&format!("items/partxml/TEST.property{n}.xml")),
            Some("<partsmanagement/>".as_bytes()),
        )?;
        let additional = if n == 1 { extra } else { "" };
        manifest.push_str(&format!(
            r#"<package type="part" key="{id}" name="{id}"><items>
        <item type="partxml" name="part" locator="{id}.part.xml"/>
        <item type="partxml" name="manufacturer" locator="TEST.manufacturer.xml"/>
        {additional}</items></package>"#
        ));
        zip.push_archive_entry(
            ArchiveEntry::new_file(&format!("items/partxml/{id}.part.xml")),
            Some(xml.as_bytes()),
        )?;
    }
    manifest.push_str("</packages></manifest>");
    zip.push_archive_entry(
        ArchiveEntry::new_file("items/partxml/TEST.manufacturer.xml"),
        Some("<partsmanagement/>".as_bytes()),
    )?;
    zip.push_archive_entry(
        ArchiveEntry::new_file("manifest.xml"),
        Some(manifest.as_bytes()),
    )?;
    zip.finish()?;
    Catalog::open(&path, |_, _| {})
}
fn opts() -> Options {
    Options {
        ids: vec![0, 2],
        split: false,
        name: "demo".into(),
        format: Format::Edz,
        verify: true,
        link_macros: true,
        workers: 2,
    }
}

#[test]
fn selection_preserves_shared_resources_without_clobbering_input() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let c = fixture(dir.path(), "")?;
    assert_eq!(c.rows[0].model, "M1");
    assert_eq!(c.rows[0].description, "开关");
    let source = fs::read(&c.path)?;
    let report = export::run(&c, &opts(), dir.path(), &Control::default(), |_| {})?;
    assert!(report.errors.is_empty(), "{:?}", report.errors);
    assert_eq!(report.files, [dir.path().join("demo (1).edz")]);
    assert_eq!(fs::read(&c.path)?, source);
    let result = Catalog::open(&report.files[0], |_, _| {})?;
    assert_eq!(
        result
            .rows
            .iter()
            .map(|r| r.number.as_str())
            .collect::<Vec<_>>(),
        ["TEST.P1", "TEST.P3"]
    );
    assert_eq!(result.archive.files.len(), 6);
    assert!(!result
        .archive
        .files
        .iter()
        .any(|e| e.name.ends_with("property2.xml")));
    let mut crc: HashMap<_, _> = result
        .archive
        .files
        .iter()
        .map(|e| (e.name.clone(), e.crc as u32))
        .collect();
    let keys = HashSet::from(["TEST.P1", "TEST.P3"]);
    result.verify(&crc, &keys)?;
    *crc.get_mut("manifest.xml").unwrap() ^= 1;
    assert!(result.verify(&crc, &keys).is_err());
    Ok(())
}

#[test]
fn directory_markers_and_relative_names_survive_selection() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let path = dir.path().join("paths.edz");
    let mut zip = ArchiveWriter::new(File::create(&path)?)?;
    zip.push_archive_entry::<&[u8]>(ArchiveEntry::new_directory("items/partxml"), None)?;
    // Some repackers store the folder as an empty file with a final separator.
    zip.push_archive_entry::<&[u8]>(ArchiveEntry::new_file(r"items\partxml\"), None)?;
    zip.push_archive_entry(
        ArchiveEntry::new_file(r".\items\partxml\\A&B.xml"),
        Some(br#"<partsmanagement><part P_ARTICLE_PARTNR="TEST.A"/></partsmanagement>"#.as_slice()),
    )?;
    zip.push_archive_entry(
        ArchiveEntry::new_file("manifest.xml"),
        Some(
            br#"<manifest><packages><package type="part" key="TEST.A"><items>
            <item type="partxml" name="part" locator="./A&amp;B.xml"/>
        </items></package></packages></manifest>"#
                .as_slice(),
        ),
    )?;
    zip.finish()?;
    let c = Catalog::open(&path, |_, _| {})?;
    let selected = c.select(&[0], false)?;
    assert_eq!(
        selected.files,
        HashSet::from(["items/partxml/A&B.xml".into()])
    );
    assert!(selected.manifest.contains(r#"locator="A&amp;B.xml""#));
    let options = Options {
        ids: vec![0],
        ..opts()
    };
    let report = export::run(&c, &options, dir.path(), &Control::default(), |_| {})?;
    assert!(report.errors.is_empty(), "{:?}", report.errors);
    let copy = Catalog::open(&report.files[0], |_, _| {})?;
    assert_eq!(copy.archive.files.len(), 2);
    assert_eq!(copy.rows[0].number, "TEST.A");
    Ok(())
}

#[test]
fn abb_empty_manufacturer_is_not_a_file_but_survives_edz_export() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let placeholder = r#"<item type="partxml" name="manufacturer" locator=""/>"#;
    let catalog = fixture(dir.path(), placeholder)?;
    let subset = catalog.select(&[0], false)?;
    assert!(subset.manifest.contains(placeholder));
    assert!(subset.files.contains("items/partxml/TEST.manufacturer.xml"));
    assert!(!subset.files.contains("items/partxml/"));
    assert_eq!(catalog.rows[0].brand, "TEST");
    let control = Control::default();
    let result = export::run(&catalog, &opts(), dir.path(), &control, |_| {})?;
    assert!(result.errors.is_empty(), "{:?}", result.errors);
    let copy = Catalog::open(&result.files[0], |_, _| {})?;
    assert!(copy.select(&[0], false)?.manifest.contains(placeholder));
    assert_eq!(
        export::convert_ads(&copy, &[0], &control, true, true)?.count,
        1
    );

    for invalid in [
        r#"<item type="partxml" name="manufacturer" locator="missing.xml"/>"#,
        r#"<item type="partxml" name="manufacturer"/>"#,
        r#"<item type="partxml" name="part" locator=""/>"#,
        r#"<item type="macro" name="manufacturer" locator=""/>"#,
    ] {
        assert!(
            fixture(dir.path(), invalid)?.select(&[0], false).is_err(),
            "{invalid}"
        );
    }
    Ok(())
}

#[test]
fn empty_locator_is_a_missing_file_on_its_own_part() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let c = fixture(
        dir.path(),
        r#"<item type="partxml" name="supplier" locator=""/>"#,
    )?;
    assert_eq!(c.rows.len(), 3);
    assert!(c.select(&[0], true).is_ok());
    let err = c.select(&[0], false).err().unwrap().to_string();
    assert!(
        err.contains("TEST.P1") && err.contains("supplier") && err.contains("locator"),
        "{err}"
    );
    assert!(c.select(&[1, 2], false).is_ok());
    Ok(())
}

#[test]
fn refuse_unsafe_and_ambiguous_archive_paths() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    for path in [
        "../x.xml",
        "/abs",
        r"\root",
        r"\\host\file",
        "C:/x",
        "a.xml:stream",
        "a/../b",
        "a./b",
        "a /b",
        "a/.",
    ] {
        let item = format!(r#"<item type="partxml" locator="{path}"/>"#);
        let error = fixture(dir.path(), &item).err().expect(path).to_string();
        assert!(
            error.contains("TEST.P1") && error.contains("locator"),
            "{error}"
        );
    }
    for name in [
        "items/partxml/",
        "items/partxml/../bad.xml",
        "ITEMS//partxml/./P.xml",
    ] {
        let path = dir.path().join("invalid.edz");
        let mut zip = ArchiveWriter::new(File::create(&path)?)?;
        for n in ["items/partxml/p.xml", name] {
            zip.push_archive_entry(ArchiveEntry::new_file(n), Some(b"data".as_slice()))?;
        }
        zip.finish()?;
        let error = Catalog::open(&path, |_, _| {})
            .err()
            .expect(name)
            .to_string();
        assert!(error.contains(name), "{error}");
    }
    Ok(())
}

#[test]
fn invalid_paths_missing_resources_and_stale_sources_fail_closed() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    assert!(fixture(dir.path(), r#"<item type="macro" locator="..\other.ema"/>"#).is_err());
    let c = fixture(dir.path(), r#"<item type="macro" locator="missing.ema"/>"#)?;
    assert!(c.select(&[0], false).is_err());
    assert!(c.select(&[1, 1], false).is_err());
    assert!(c.select(&[3], false).is_err());
    assert!(c.select(&[], false).is_err());
    let report = export::run(
        &c,
        &Options {
            split: true,
            ..opts()
        },
        dir.path(),
        &Control::default(),
        |_| {},
    )?;
    assert_eq!(report.files, [dir.path().join("TEST.P3.edz")]);
    assert_eq!(report.errors.len(), 1);
    assert_eq!(dir.path().read_dir()?.count(), 2);
    fs::write(&c.path, b"changed")?;
    assert!(c.source().is_err());
    Ok(())
}

#[test]
fn stop_during_progress_retains_only_finished_files() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let c = fixture(dir.path(), "")?;
    let state = Control::default();
    let report = export::run(
        &c,
        &Options {
            split: true,
            workers: 1,
            ..opts()
        },
        dir.path(),
        &state,
        |p| {
            if p.done == 1 {
                state.stop();
                state.pause(false);
            }
        },
    )?;
    assert!(report.stopped);
    assert_eq!(report.files.len(), 1);
    assert_eq!(dir.path().read_dir()?.count(), 2);
    Ok(())
}

#[test]
fn ads_export_runs_the_shared_mapper_on_the_selection() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let c = fixture(dir.path(), "")?;
    let report = export::run(
        &c,
        &Options {
            format: Format::Ads,
            ..opts()
        },
        dir.path(),
        &Control::default(),
        |_| {},
    )?;
    assert!(report.errors.is_empty(), "{:?}", report.errors);
    let ads: serde_json::Value =
        serde_json::from_str(&edz_cli::embed::unpack_ads(&fs::read(&report.files[0])?)?)?;
    let models: HashSet<_> = ads["materials"]
        .as_array()
        .unwrap()
        .iter()
        .map(|m| m["model"].as_str().unwrap())
        .collect();
    assert_eq!(models, HashSet::from(["M1", "M3"]));
    Ok(())
}

#[test]
fn embedded_3d_bitmap_keeps_variant_and_rejects_truncated_records() {
    let mut pages = Vec::new();
    preview::embedded(br#"<Ema>
     <VariantPreview MacroFuncType="10" VariantId="4">EBitmap{0,8,137,80,78,71,13,10,26,10}</VariantPreview>
     <VariantPreview MacroFuncType="10" VariantId="7">EBitmap{0,20,137,80,78,71,13,10,26,10}</VariantPreview>
     </Ema>"#,"x.ema",&mut pages);
    assert_eq!(pages.len(), 1);
    assert_eq!(pages[0].kind, 10);
    assert_eq!(pages[0].variant, 4);
    assert!(pages[0].bytes.starts_with(b"\x89PNG"));
}

#[test]
fn large_catalog_keeps_checked_rows_across_search_and_preview() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let path = dir.path().join("bulk.edz");
    let mut zip = ArchiveWriter::new(File::create(&path)?)?;
    zip.set_content_methods(vec![EncoderConfiguration::new(EncoderMethod::COPY)]);
    let mut manifest = String::from("<manifest><packages>");
    for n in 0..5000 {
        let id = format!("TEST.P{n:04}");
        let xml = format!(
            r#"<partsmanagement><part P_ARTICLE_PARTNR="{id}" P_ARTICLE_MANUFACTURER="TEST"/></partsmanagement>"#
        );
        manifest.push_str(&format!(r#"<package type="part" key="{id}"><items><item type="partxml" name="part" locator="{id}.part.xml"/></items></package>"#));
        zip.push_archive_entry(
            ArchiveEntry::new_file(&format!("items/partxml/{id}.part.xml")),
            Some(xml.as_bytes()),
        )?;
    }
    manifest.push_str("</packages></manifest>");
    zip.push_archive_entry(
        ArchiveEntry::new_file("manifest.xml"),
        Some(manifest.as_bytes()),
    )?;
    zip.finish()?;
    let rows = Catalog::open(&path, |_, _| {})?.rows;
    let mut list = super::window::Selection::default();
    list.filter(&rows);
    assert_eq!(list.shown.len(), 5000);
    list.toggle(0, &rows);
    list.query = "TeSt P499".into();
    list.filter(&rows);
    assert_eq!(list.active, Some(4990));
    assert_eq!(list.shown.len(), 10);
    list.bulk(false, &rows);
    assert_eq!(list.checked.len(), 11);
    list.bulk(true, &rows);
    assert_eq!(list.checked.len(), 1);
    list.toggle(4999, &rows);
    list.query.clear();
    list.only = true;
    list.filter(&rows);
    assert_eq!(list.shown, [0, 4999]);
    list.toggle(0, &rows);
    assert_eq!(list.active, Some(4999));
    Ok(())
}

#[test]
#[ignore = "set EDZ_STUDIO_SAMPLES to a folder containing ACS510.edz, F09.edz and F10.edz"]
fn manufacturer_previews_and_selected_exports() -> anyhow::Result<()> {
    use preview::Content;
    let samples = std::path::PathBuf::from(std::env::var_os("EDZ_STUDIO_SAMPLES").unwrap());
    let ctx = eframe::egui::Context::default();
    let _ = ctx.run(Default::default(), |_| {});
    for (name, parts, pages, triangles) in [
        ("ACS510", 21, 5, 0),
        ("F09", 2, 9, 7002),
        ("F10", 8, 16, 37712),
    ] {
        let c = Catalog::open(&samples.join(format!("{name}.edz")), |_, _| {})?;
        assert_eq!(c.rows.len(), parts, "{name}");
        let p = preview::get(&ctx, &c, 0, &Control::default())?;
        eprintln!("{name} · {parts} parts, {} preview pages", p.pages.len());
        assert_eq!(p.pages.len(), pages, "{name}");
        assert!(matches!(p.pages[0].content, Content::Photo(_)));
        let mesh = p.pages.iter().find_map(|p| match &p.content {
            Content::Model(m) => Some(m.triangles.len()),
            _ => None,
        });
        assert_eq!(mesh.unwrap_or_default(), triangles, "{name}");
        if name != "ACS510" {
            assert!(p.pages.iter().any(|p| p.name.starts_with("3D 预览")));
            continue;
        }
        assert_eq!(p.sources.len(), 1);
        assert!(p.sources[0].path.ends_with("ACS550-01-012A-4.ema"));
        assert!(p.sources[0].text.contains("Logo.gif"));
        for (page, count) in p.pages[1..4].iter().zip([42, 10, 32]) {
            let Content::Drawing(d) = &page.content else {
                panic!("expected EMA")
            };
            assert_eq!(d.contacts, count);
            d.check_device_artwork(count);
        }
        let dir = tempfile::tempdir()?;
        for (format, split) in [
            (Format::Edz, true),
            (Format::Edz, false),
            (Format::Ads, false),
        ] {
            let options = Options {
                format,
                split,
                ids: vec![0, parts - 1],
                ..opts()
            };
            let report = export::run(&c, &options, dir.path(), &Control::default(), |_| {})?;
            assert!(report.errors.is_empty(), "{:?}", report.errors);
            assert_eq!(report.files.len(), if split { 2 } else { 1 });
            if matches!(format, Format::Ads) {
                let ads: serde_json::Value = serde_json::from_str(&edz_cli::embed::unpack_ads(
                    &fs::read(&report.files[0])?,
                )?)?;
                let macros = ads["resources"]["macros"].as_array().unwrap();
                assert_eq!(macros.len(), 1);
                let key = macros[0]["refKey"].as_str().unwrap();
                let part = ads["materials"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .find(|m| m["materialNo"] == "ACS510-01-012A-4")
                    .unwrap();
                assert_eq!(part["macroRefKey"], key);
                let attrs: serde_json::Value =
                    serde_json::from_str(part["otherAttributes"].as_str().unwrap())?;
                assert_eq!(attrs["features"].as_array().unwrap().len(), 42);
                let views = macros[0]["variants"].as_array().unwrap();
                assert_eq!(views.len(), 3);
                for (view, count) in views.iter().zip([42, 10, 32]) {
                    let content: serde_json::Value =
                        serde_json::from_str(view["content"].as_str().unwrap())?;
                    let g = content["graphs"].as_array().unwrap();
                    assert_eq!(g.iter().filter(|g| g["type"] == "picture").count(), 1);
                    assert_eq!(
                        g.iter()
                            .filter(|g| g["symbolInfo"]["symbolName"] == "DCP")
                            .count(),
                        count
                    );
                }
            }
        }
    }
    Ok(())
}

#[test]
fn portable_font_renders_controls_without_system_fonts() {
    use eframe::egui::{Context, FontData, FontDefinitions, FontFamily, FontId};
    let ctx = Context::default();
    let mut fonts = FontDefinitions::empty();
    fonts.font_data.insert(
        "sc".into(),
        FontData::from_static(include_bytes!("../fonts/studio-sc.otf")).into(),
    );
    fonts
        .families
        .insert(FontFamily::Proportional, vec!["sc".into()]);
    ctx.set_fonts(fonts);
    let _ = ctx.run(Default::default(), |ctx| {
        ctx.fonts_mut(|fonts| {
            for ch in "打开部件原理图勾选导出搜索".chars() {
                assert!(fonts.has_glyph(&FontId::proportional(14.), ch), "{ch}");
            }
        });
    });
}

#[test]
fn delivery_and_manual_export_preserve_the_same_materials() -> anyhow::Result<()> {
    let dir = tempfile::tempdir()?;
    let c = fixture(dir.path(), "")?;
    let opts = Options {
        format: Format::Ads,
        ..opts()
    };
    let control = Control::default();
    let delivery = export::convert_ads(&c, &opts.ids, &control, true, true)?;
    assert_eq!(delivery.count, 2);
    assert_eq!(dir.path().read_dir()?.count(), 1);
    let manual = export::run(&c, &opts, dir.path(), &control, |_| {})?;
    let materials = |data: &[u8]| -> anyhow::Result<Vec<String>> {
        let ads: serde_json::Value = serde_json::from_str(&edz_cli::embed::unpack_ads(data)?)?;
        Ok(ads["materials"]
            .as_array()
            .unwrap()
            .iter()
            .map(|m| m["materialNo"].as_str().unwrap().to_owned())
            .collect())
    };
    assert_eq!(
        materials(&delivery.bytes)?,
        materials(&fs::read(&manual.files[0])?)?
    );
    control.stop();
    assert!(export::convert_ads(&c, &opts.ids, &control, true, true).is_err());
    Ok(())
}
