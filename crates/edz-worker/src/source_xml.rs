//! OpenECraft exposes attachment references and designated functions. Recover the
//! physical inventory and the XML source scopes independently of that projection.
use crate::intermediate::{
    ArchiveInventory, DeviceBoxTemplate, Diagnostic, DiagnosticSeverity, EplanSource, FeatureType,
    IntermediatePackage, ManifestCounts, ManifestItem, Part, Relationship, RelationshipType,
    XmlScope,
};
use openecraft_parts::{
    language_text,
    xml::{self, Element},
};
use sevenz_rust2::{ArchiveReader, Password};
use std::{
    collections::HashMap,
    io::{Cursor, Read},
};

const MAX_SOURCE: usize = 16 * 1024 * 1024;
type Pairs = [(String, String)];

fn attr<'a>(attrs: &'a Pairs, key: &str) -> Option<&'a str> {
    attrs
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case(key))
        .map(|(_, v)| v.trim())
        .filter(|v| !v.is_empty())
}

fn scope(el: &Element) -> XmlScope {
    XmlScope {
        attributes: el.attributes.clone(),
        accessory_positions: el
            .all("accessoryposition")
            .map(|t| t.attributes.clone())
            .collect(),
        function_templates: el
            .all("functiontemplate")
            .map(|t| t.attributes.clone())
            .collect(),
    }
}

fn effective(source: &EplanSource) -> &XmlScope {
    source
        .variant
        .as_ref()
        .filter(|v| !v.function_templates.is_empty())
        .unwrap_or(&source.part)
}

fn definition(row: &Pairs) -> Option<[String; 3]> {
    Some([
        attr(row, "functiondefcategory")?.into(),
        attr(row, "functiondefgroup")?.into(),
        attr(row, "functiondefid")?.into(),
    ])
}

// Main device boxes have no designation. Keep them apart from the reader's
// numbered features so feature indices and duplicate terminal slots stay intact.
fn device_box(index: usize, row: &Pairs) -> Option<DeviceBoxTemplate> {
    let definition = definition(row)?;
    if attr(row, "connectionDesignation").is_some() || definition != ["1303", "1", "1"] {
        return None;
    }
    Some(DeviceBoxTemplate {
        template_index: index,
        position: attr(row, "pos").map(str::to_owned),
        definition,
    })
}

// The generic reader omits EPLAN accessoryposition rows. A reference can
// survive without a local material, and repeated targets have distinct slots.
fn link_accessories(parts: &mut [Part]) {
    let mut counts = HashMap::new();
    for part in parts.iter() {
        let variant = part
            .eplan_source
            .as_ref()
            .and_then(|s| s.variant.as_ref())
            .and_then(|v| attr(&v.attributes, "P_ARTICLE_VARIANT"));
        *counts
            .entry((part.source_number.clone(), None))
            .or_insert(0usize) += 1;
        if let Some(v) = variant {
            *counts
                .entry((part.source_number.clone(), Some(v.to_string())))
                .or_default() += 1;
        }
    }
    for part in parts {
        let Some(source) = &part.eplan_source else {
            continue;
        };
        let mut rows = Vec::new();
        for (scope, xml) in std::iter::once(("part", &source.part))
            .chain(source.variant.iter().map(|v| ("variant", v)))
        {
            for (index, attrs) in xml.accessory_positions.iter().enumerate() {
                let Some(number) = attr(attrs, "partnr") else {
                    part.diagnostics.push(Diagnostic::new(
                        DiagnosticSeverity::Warning,
                        "ACCESSORY_NO_TARGET",
                        format!("{scope} accessoryposition {} 缺部件号", index + 1),
                    ));
                    continue;
                };
                let variant = attr(attrs, "variant").map(str::to_owned);
                let resolved = counts.get(&(number.to_owned(), variant.clone())) == Some(&1);
                let mut properties = HashMap::from([
                    ("partNumber".into(), number.to_owned()),
                    ("source".into(), "accessoryposition".into()),
                    ("scope".into(), scope.to_owned()),
                    ("sourceIndex".into(), index.to_string()),
                ]);
                for key in ["variant", "pos", "necessary", "parttype", "quantity"] {
                    if let Some(value) = attr(attrs, key) {
                        properties.insert(key.into(), value.to_owned());
                    }
                }
                rows.push(Relationship {
                    relationship_type: RelationshipType::Accessory,
                    target_part_id: format!("part::{number}"),
                    properties,
                    resolved,
                });
            }
        }
        if !rows.is_empty() {
            let explicit: std::collections::HashSet<_> =
                rows.iter().map(|r| &r.target_part_id).collect();
            part.relationships.retain(|r| {
                !matches!(r.relationship_type, RelationshipType::Accessory)
                    || !explicit.contains(&r.target_part_id)
            });
            part.relationships.extend(rows);
        }
    }
}

fn link_features(part: &mut Part, source: &EplanSource) {
    // The default "first feature" heuristic moved to U1 when the original
    // main device box was skipped. A connection point is not that box.
    if source
        .device_boxes
        .first()
        .is_some_and(|b| b.template_index == 0)
    {
        if let Some(first) = part.features.first_mut() {
            first.is_main = false;
        }
    }
    let mut features = part.features.iter_mut().filter(|f| {
        matches!(
            f.feature_type,
            FeatureType::FunctionTemplate | FeatureType::Terminal
        )
    });
    for (index, row) in effective(source).function_templates.iter().enumerate() {
        let Some(pin) = attr(row, "connectionDesignation") else {
            continue;
        };
        let Some(feature) = features.next() else {
            break;
        };
        let label = match attr(row, "terminalNr") {
            Some(plug) => format!("{plug}.{pin}"),
            None => pin.to_owned(),
        };
        if !label
            .split_whitespace()
            .eq(feature.pins.iter().map(String::as_str))
        {
            continue;
        }
        let props = &mut feature.properties;
        props.insert("sourceTemplateIndex".into(), index.to_string());
        if let Some(pos) = attr(row, "pos") {
            props.insert("sourcePosition".into(), pos.into());
        }
        if let Some(key) = definition(row) {
            props.insert("sourceDefinition".into(), key.join("/"));
        }
    }
}

// A manufacturer may put ratings only in a multi-line catalog note. Retain
// their labels and exact value strings without guessing a unit or language.
fn note_fields(note: &str) -> Vec<(String, String)> {
    let mut fields = Vec::new();
    for line in note.lines().map(str::trim).filter(|l| !l.is_empty()) {
        let Some((key, value)) = line.split_once([':', '：']) else {
            return vec![];
        };
        let (key, value) = (key.trim(), value.trim());
        if key.is_empty() || value.is_empty() || value.starts_with("//") || value.starts_with('\\')
        {
            return vec![];
        }
        fields.push((key.to_owned(), value.to_owned()));
    }
    if fields.len() < 2 {
        fields.clear();
    }
    fields
}

fn normalize(path: &str) -> String {
    path.replace('\\', "/")
        .trim_start_matches("./")
        .to_ascii_lowercase()
}

#[derive(Default)]
struct Inventory {
    summary: ArchiveInventory,
    paths: HashMap<String, usize>,
    bytes: usize,
    count: usize,
}

impl Inventory {
    fn add(&mut self, path: &str, size: usize) -> anyhow::Result<()> {
        let path = normalize(path);
        if path.ends_with('/') {
            return Ok(());
        }
        self.bytes = self
            .bytes
            .checked_add(size)
            .ok_or_else(|| anyhow::anyhow!("归档大小溢出"))?;
        self.count += 1;
        match path.rsplit('.').next().unwrap_or_default() {
            "xml" => self.summary.xml_files += 1,
            "ema" => self.summary.ema_files += 1,
            "png" | "jpg" | "jpeg" | "bmp" | "gif" | "tif" | "tiff" | "webp" | "svg" => {
                self.summary.image_files += 1
            }
            _ => self.summary.other_files += 1,
        }
        *self.paths.entry(path).or_default() += 1;
        Ok(())
    }

    fn publish(&self, pkg: &mut IntermediatePackage) {
        let meta = &mut pkg.metadata;
        meta.file_count = self.count;
        meta.expanded_bytes = self.bytes;
        meta.archive = Some(self.summary.clone());
    }
}

#[derive(Default)]
struct Collector {
    sources: Vec<(String, EplanSource)>,
    manifest: HashMap<String, Option<Vec<ManifestItem>>>,
    used: usize,
    manifest_skipped: bool,
}

impl Collector {
    fn charge(&mut self, bytes: usize) -> anyhow::Result<()> {
        self.used += bytes;
        anyhow::ensure!(self.used <= MAX_SOURCE, "原始属性超过 16 MiB");
        Ok(())
    }

    fn visit(&mut self, el: &Element, root: &Element) -> anyhow::Result<()> {
        if !el.name.eq_ignore_ascii_case("part") {
            for child in &el.children {
                self.visit(child, root)?;
            }
            return Ok(());
        }
        let mut variants = el.all("variant").peekable();
        if variants.peek().is_none() {
            self.push(el, None, root)?;
        }
        for variant in variants {
            self.push(el, Some(variant), root)?;
        }
        Ok(())
    }

    fn push(
        &mut self,
        part: &Element,
        variant: Option<&Element>,
        root: &Element,
    ) -> anyhow::Result<()> {
        let number = |e: &Element| attr(&e.attributes, "P_ARTICLE_PARTNR").map(language_text);
        let Some(key) = variant.and_then(number).or_else(|| number(part)) else {
            return Ok(());
        };
        if key.is_empty() {
            return Ok(());
        }
        let mut source = EplanSource {
            part: scope(part),
            variant: variant.map(scope),
            length_unit: attr(&root.attributes, "length-unit").map(str::to_owned),
            weight_unit: attr(&root.attributes, "weight-unit").map(str::to_owned),
            manifest_items: Vec::new(),
            device_boxes: Vec::new(),
            note_fields: Vec::new(),
        };
        source.device_boxes = effective(&source)
            .function_templates
            .iter()
            .enumerate()
            .filter_map(|(index, row)| device_box(index, row))
            .collect();
        self.charge(serde_json::to_vec(&source)?.len())?;
        self.sources.push((key, source));
        Ok(())
    }

    fn parse(&mut self, name: &str, data: &[u8], inv: &mut Inventory) -> anyhow::Result<()> {
        // A catalog can still be readable when the optional manifest isn't.
        // Keep the original XML scopes available in that case.
        if name.eq_ignore_ascii_case("manifest.xml") {
            if data.len() > MAX_SOURCE {
                self.manifest_skipped = true;
                return Ok(());
            }
            let text = openecraft_edz::decode_text(data);
            if let Ok(root) = xml::parse(text.trim_start_matches('\u{feff}')) {
                self.parse_manifest(&root, inv);
            } else {
                self.manifest_skipped = true;
            }
            return Ok(());
        }
        anyhow::ensure!(data.len() <= MAX_SOURCE, "单个 XML 超过 16 MiB");
        let text = openecraft_edz::decode_text(data);
        let root = xml::parse(text.trim_start_matches('\u{feff}')).map_err(anyhow::Error::msg)?;
        self.visit(&root, &root)
    }

    fn parse_manifest(&mut self, root: &Element, inv: &mut Inventory) {
        let mut counts = ManifestCounts::default();
        let mut packages = Vec::new();
        root.descendants("package", &mut packages);
        for package in packages
            .into_iter()
            .filter(|p| p.attribute("type") == Some("part"))
        {
            counts.packages += 1;
            let mut items = Vec::new();
            let mut entries = Vec::new();
            package.descendants("item", &mut entries);
            for item in entries {
                let field = |k| attr(&item.attributes, k).unwrap_or_default().to_owned();
                let kind = field("type");
                let locator = field("locator");
                let path = normalize(&format!("items/{kind}/{locator}"));
                let resolved = inv.paths.get(&path) == Some(&1);
                counts.items += 1;
                counts.unresolved += usize::from(!resolved);
                items.push(ManifestItem {
                    kind,
                    role: field("name"),
                    locator,
                    resolved,
                });
            }
            if let Some(key) = attr(&package.attributes, "key") {
                // Never arbitrarily bind a duplicate package key.
                self.manifest
                    .entry(key.into())
                    .and_modify(|v| *v = None)
                    .or_insert(Some(items));
            }
        }
        inv.summary.manifest = Some(counts);
    }

    fn finish(mut self, parts: &mut [Part]) -> anyhow::Result<()> {
        anyhow::ensure!(self.sources.len() == parts.len(), "原始 XML 部件数量不一致");
        let mut sources = std::mem::take(&mut self.sources);
        for (part, (key, source)) in parts.iter().zip(&mut sources) {
            anyhow::ensure!(part.source_number == *key, "部件顺序与 OpenECraft 不一致");
            source.note_fields = note_fields(&part.note);
            if let Some(Some(items)) = self.manifest.get(key) {
                source.manifest_items = items.clone();
            }
            self.charge(serde_json::to_vec(&(&source.note_fields, &source.manifest_items))?.len())?;
        }
        for (part, (_, source)) in parts.iter_mut().zip(sources) {
            link_features(part, &source);
            part.eplan_source = Some(source);
        }
        link_accessories(parts);
        Ok(())
    }
}

fn is_xml(name: &str) -> bool {
    name.rsplit_once('.')
        .is_some_and(|(_, ext)| ext.eq_ignore_ascii_case("xml"))
}

pub fn attach(bytes: &[u8], pkg: &mut IntermediatePackage, full: bool) -> anyhow::Result<()> {
    let mut collector = Collector::default();
    let mut inv = Inventory::default();
    inv.summary.attachment_references = pkg.metadata.file_count;
    if bytes.starts_with(b"PK") {
        let entries = openecraft_core::zip::read_zip(bytes).map_err(anyhow::Error::msg)?;
        for (name, data) in &entries {
            inv.add(name, data.len())?;
        }
        inv.publish(pkg);
        if !full {
            return Ok(());
        }
        for (name, data) in entries {
            if is_xml(&name) {
                collector.parse(&name, &data, &mut inv)?;
            }
        }
    } else {
        let mut reader = ArchiveReader::new(Cursor::new(bytes), Password::empty())?;
        for entry in &reader.archive().files {
            if !entry.is_directory() {
                inv.add(entry.name(), usize::try_from(entry.size())?)?;
            }
        }
        inv.publish(pkg);
        if !full {
            return Ok(());
        }
        let mut failure = None;
        reader.for_each_entries(|entry, data| {
            if !entry.is_directory() && is_xml(entry.name()) {
                let mut buf = Vec::new();
                data.take(MAX_SOURCE as u64 + 1).read_to_end(&mut buf)?;
                if let Err(err) = collector.parse(entry.name(), &buf, &mut inv) {
                    failure = Some(err);
                    return Ok(false);
                }
            } else {
                std::io::copy(data, &mut std::io::sink())?;
            }
            Ok(true)
        })?;
        if let Some(err) = failure {
            return Err(err);
        }
    }
    inv.publish(pkg);
    if collector.manifest_skipped {
        pkg.diagnostic(
            DiagnosticSeverity::Warning,
            "MANIFEST_SKIPPED",
            "清单超过 16 MiB 或无法解析，未据此关联资源".to_owned(),
        );
    }
    if let Some(counts) = &inv.summary.manifest {
        if counts.unresolved > 0 {
            pkg.diagnostic(
                DiagnosticSeverity::Warning,
                "MANIFEST_UNRESOLVED",
                format!("{} 个清单引用没有唯一匹配的归档条目", counts.unresolved),
            );
        }
    }
    collector.finish(&mut pkg.parts)
}
