//! 内嵌 skill 指令（薄壳化的正文侧，设计规格 §5.1）。
//!
//! 同源保证：`embed/skills/*.md` 由 `scripts/build-skill-embed.mjs` 从真源
//! `apps/skills/edz-eleace/**` 派生，`--check` 验 sha256。本文件只 `include_str!`，
//! **不复制任何指令文本**（与 embed.rs 对 mapper 的规矩一致）。
//!
//! 为什么内嵌：分发出去的 SKILL.md 只是发现用薄壳，正文由 `edz skills get` 现吐，
//! 与 exe 同版本 → 杜绝「skill 教旧命令面」的漂移。薄壳本身也内嵌（`STUB`），
//! 所以 `edz skills install` 不依赖仓库、不依赖网络，解压 exe 即可装技能。

use serde_json::{json, Value};

/// 一份内嵌指令文档。`name` 是 CLI 参数（`edz skills get <name>`）。
pub struct SkillDoc {
    pub name: &'static str,
    pub title: &'static str,
    pub content: &'static str,
}

pub const DOCS: &[SkillDoc] = &[
    SkillDoc {
        name: "core",
        title: "技能主体：硬规矩 / 人话→命令 / 错误处置表 / 先决条件 P1-P6 / 安全模型 / MCP",
        content: include_str!("../embed/skills/SKILL.md"),
    },
    SkillDoc {
        name: "commands",
        title: "命令面速查 + 退出码 + JSON 契约 + 错误码全表",
        content: include_str!("../embed/skills/commands.md"),
    },
    SkillDoc {
        name: "workflows",
        title: "端到端场景示例（大文件 / 断连自愈 / 未登录处置 / MCP 宿主）",
        content: include_str!("../embed/skills/workflows.md"),
    },
];

/// 分发用薄壳（派生产物，勿手改）：装进宿主 skills 目录的就是这一份。
pub const STUB: &str = include_str!("../../skills/dist/edz-eleace/SKILL.md");

const SHA_FILE: &str = include_str!("../embed/skills/skills.sha256");

/// 整包指纹（任一文档变即变）。`edz info` 回显，agent 可判「指令是否更新过」。
pub fn bundle() -> &'static str {
    SHA_FILE
        .lines()
        .find_map(|l| l.strip_prefix("bundle: "))
        .unwrap_or("")
}

pub fn find(name: &str) -> Option<&'static SkillDoc> {
    DOCS.iter().find(|d| d.name == name)
}

pub fn names() -> Vec<&'static str> {
    DOCS.iter().map(|d| d.name).collect()
}

/// `skills list`：文档清单 + bundle + 安装入口（agent 一次拿全，不必猜名字）。
pub fn list_json() -> Value {
    json!({
        "bundle": bundle(),
        "docs": DOCS.iter().map(|d| json!({
            "name": d.name,
            "title": d.title,
            "bytes": d.content.len(),
        })).collect::<Vec<_>>(),
        "usage": {
            "get": "edz skills get <core|commands|workflows> [--full] [--raw]",
            "install": "edz skills install [--dir <skills 根目录>] [--force]",
        },
        "note": "正文与 exe 同版本；分发用 SKILL.md 是薄壳，只指向本命令",
    })
}

/// `skills get <name>`：缺省 JSON 契约；`--full` 附带其余文档；`--raw` 直出 markdown。
pub fn get_json(name: &str, full: bool) -> Option<Value> {
    let doc = find(name)?;
    let content = if full {
        let mut s = String::from(doc.content);
        for d in DOCS.iter().filter(|d| d.name != name) {
            s.push_str("\n\n---\n\n");
            s.push_str(d.content);
        }
        s
    } else {
        doc.content.to_string()
    };
    Some(json!({
        "name": doc.name,
        "title": doc.title,
        "bundle": bundle(),
        "bytes": content.len(),
        "full": full,
        "content": content,
        "others": DOCS.iter().filter(|d| d.name != name).map(|d| d.name).collect::<Vec<_>>(),
    }))
}

/// 宿主 skills 根目录：Windows `%USERPROFILE%\.workbuddy\skills`，unix `$HOME/.workbuddy/skills`。
/// 不用 dirs crate —— 那是 bridge feature 的可选依赖，瘦身档（--no-default-features）也要能装。
pub fn default_skills_dir() -> Option<std::path::PathBuf> {
    let home = if cfg!(windows) {
        std::env::var_os("USERPROFILE")
    } else {
        std::env::var_os("HOME")
    }?;
    Some(std::path::PathBuf::from(home).join(".workbuddy").join("skills"))
}

/// `skills install`：把薄壳写进宿主目录。**只写一个文件，不删任何东西**；
/// 已存在且内容不同 → 需 `--force`（避免静默覆盖用户改过的技能）。
pub fn install(dir: Option<&str>, force: bool) -> Result<Value, String> {
    let root = match dir {
        Some(d) => std::path::PathBuf::from(d),
        None => default_skills_dir().ok_or("无法定位用户主目录（USERPROFILE/HOME），请用 --dir 指定")?,
    };
    let target_dir = root.join("edz-eleace");
    let target = target_dir.join("SKILL.md");
    let existed = target.exists();
    if existed && !force {
        let cur = std::fs::read_to_string(&target).unwrap_or_default();
        if cur.replace("\r\n", "\n") == STUB.replace("\r\n", "\n") {
            return Ok(json!({
                "installed": false, "path": target.to_string_lossy(),
                "note": "已是同版本薄壳，无需重装",
            }));
        }
        return Err(format!(
            "已存在 {}（内容不同）。确认要覆盖请加 --force；本命令不会删除任何文件",
            target.to_string_lossy()
        ));
    }
    std::fs::create_dir_all(&target_dir).map_err(|e| format!("无法创建 {}: {e}", target_dir.to_string_lossy()))?;
    std::fs::write(&target, STUB).map_err(|e| format!("无法写 {}: {e}", target.to_string_lossy()))?;
    Ok(json!({
        "installed": true,
        "path": target.to_string_lossy(),
        "overwritten": existed,
        "bytes": STUB.len(),
        "bundle": bundle(),
        "note": "薄壳已装：宿主发现技能后，正文由 edz skills get core 现吐（与 exe 同版本）",
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn docs_nonempty_and_named() {
        assert_eq!(names(), vec!["core", "commands", "workflows"]);
        for d in DOCS {
            assert!(d.content.len() > 500, "{} 内容过短，内嵌可能失效", d.name);
            assert!(!d.content.starts_with("---\n"), "{} 应已剥 frontmatter", d.name);
        }
    }

    #[test]
    fn bundle_sha_present() {
        assert_eq!(bundle().len(), 64, "skills.sha256 缺 bundle 行");
    }

    #[test]
    fn stub_points_at_cli_and_keeps_hard_rules() {
        assert!(STUB.contains("edz skills get core"));
        assert!(STUB.contains("入库确认永远人工"));
        assert!(STUB.contains("凭据零经手"));
        assert!(STUB.starts_with("---\nname: edz-eleace"), "薄壳必须保留 frontmatter 供宿主发现");
    }

    #[test]
    fn get_full_contains_all_docs() {
        let v = get_json("core", true).unwrap();
        let c = v["content"].as_str().unwrap();
        for d in DOCS {
            // 按字符取前缀：中文 UTF-8 下按字节切会落在字符中间（panic）
            let head: String = d.content.chars().take(40).collect();
            assert!(c.contains(&head), "--full 应含 {}", d.name);
        }
        assert!(get_json("nope", false).is_none());
    }
}
