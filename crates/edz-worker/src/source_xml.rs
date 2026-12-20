//! OpenECraft does not expose part XML in Edz.files. Recover the source scopes
//! separately, without inventing electrical functions for undesignated pins.
use crate::intermediate::{EplanSource, Part, XmlScope};
use openecraft_parts::{
    language_text,
    xml::{self, Element},
};
use sevenz_rust2::{ArchiveReader, Password};
use std::io::{Cursor, Read};

// Include repeated parent attributes in the budget for multi-variant parts.
const MAX_SOURCE: usize = 16 * 1024 * 1024;

fn scope(el: &Element) -> XmlScope {
    XmlScope {
        attributes: el.attributes.clone(),
        function_templates: el
            .all("functiontemplate")
            .map(|t| t.attributes.clone())
            .collect(),
    }
}

fn number(el: &Element) -> Option<&str> {
    el.attributes
        .iter()
        .find(|(k, v)| k.eq_ignore_ascii_case("P_ARTICLE_PARTNR") && !v.trim().is_empty())
        .map(|(_, v)| v.as_str())
}

struct Collector<'a> {
    parts: &'a [Part],
    sources: Vec<EplanSource>,
    remaining: usize,
}

impl Collector<'_> {
    fn visit(&mut self, el: &Element) -> anyhow::Result<()> {
        if !el.name.eq_ignore_ascii_case("part") {
            for child in &el.children {
                self.visit(child)?;
            }
            return Ok(());
        }
        let mut variants = el.all("variant").peekable();
        if variants.peek().is_none() {
            self.push(el, None)?;
        }
        for variant in variants {
            self.push(el, Some(variant))?;
        }
        Ok(())
    }

    fn push(&mut self, part: &Element, variant: Option<&Element>) -> anyhow::Result<()> {
        let Some(raw) = variant.and_then(number).or_else(|| number(part)) else {
            return Ok(());
        };
        let key = language_text(raw);
        if key.is_empty() {
            return Ok(());
        }
        // Match the reader's document/variant order, including repeated numbers.
        anyhow::ensure!(
            self.parts
                .get(self.sources.len())
                .is_some_and(|p| p.source_number == key),
            "部件顺序与 OpenECraft 不一致"
        );
        let source = EplanSource {
            part: scope(part),
            variant: variant.map(scope),
        };
        self.remaining = self
            .remaining
            .checked_sub(serde_json::to_vec(&source)?.len())
            .ok_or_else(|| anyhow::anyhow!("原始属性超过 16 MiB"))?;
        self.sources.push(source);
        Ok(())
    }

    fn parse(&mut self, data: &[u8]) -> anyhow::Result<()> {
        anyhow::ensure!(data.len() <= MAX_SOURCE, "单个 XML 超过 16 MiB");
        let text = openecraft_edz::decode_text(data);
        let root = xml::parse(text.trim_start_matches('\u{feff}')).map_err(anyhow::Error::msg)?;
        self.visit(&root)
    }
}

fn is_xml(name: &str) -> bool {
    name.rsplit_once('.')
        .is_some_and(|(_, ext)| ext.eq_ignore_ascii_case("xml"))
        && !name.eq_ignore_ascii_case("manifest.xml")
}

pub fn attach(bytes: &[u8], parts: &mut [Part]) -> anyhow::Result<()> {
    let mut collector = Collector {
        parts,
        sources: Vec::new(),
        remaining: MAX_SOURCE,
    };
    if bytes.starts_with(b"PK") {
        for (name, data) in openecraft_core::zip::read_zip(bytes).map_err(anyhow::Error::msg)? {
            if is_xml(&name) {
                collector.parse(&data)?;
            }
        }
    } else {
        let mut reader = ArchiveReader::new(Cursor::new(bytes), Password::empty())?;
        let mut failure = None;
        reader.for_each_entries(|entry, data| {
            if !entry.is_directory() && is_xml(entry.name()) {
                let mut buf = Vec::new();
                data.take(MAX_SOURCE as u64 + 1).read_to_end(&mut buf)?;
                if let Err(err) = collector.parse(&buf) {
                    failure = Some(err);
                    return Ok(false);
                }
            } else {
                // Solid archives require consuming intervening entries.
                std::io::copy(data, &mut std::io::sink())?;
            }
            Ok(true)
        })?;
        if let Some(err) = failure {
            return Err(err);
        }
    }
    anyhow::ensure!(
        collector.sources.len() == parts.len(),
        "原始 XML 部件数量不一致"
    );
    let sources = collector.sources;
    for (part, source) in parts.iter_mut().zip(sources) {
        part.eplan_source = Some(source);
    }
    Ok(())
}
