//! 资产字节的 JSON 表示：**base64 字符串**，而非 `number[]`。
//!
//! ## 为什么
//!
//! `Vec<u8>` 的默认 serde 表示是 JSON 数组，每字节平均占 3.9 个字符
//! （`0`–`255` + 逗号）。西门子样本内联 268 MB 资产 → JSON ≈ 1.04 GB，
//! 加 `--pretty` 每字节独占一行后再翻倍，直接把磁盘写满
//! （实测 `Os { code: 112, kind: StorageFull }`）。
//!
//! base64 固定 4/3 膨胀：268 MB → 358 MB，且单行无空白放大。
//!
//! ## 兼容性
//!
//! 反序列化同时接受 **base64 字符串**与**旧 `number[]`**，
//! 故此前产出的 `abb-full.json` 等旧文件仍可读。

use base64::Engine as _;
use serde::{Deserialize, Deserializer, Serializer};

const ENGINE: base64::engine::general_purpose::GeneralPurpose =
    base64::engine::general_purpose::STANDARD;

pub fn serialize<S: Serializer>(bytes: &[u8], s: S) -> Result<S::Ok, S::Error> {
    if bytes.is_empty() {
        // 空资产（超预算跳过）保持空串，避免无意义的 padding
        return s.serialize_str("");
    }
    s.serialize_str(&ENGINE.encode(bytes))
}

pub fn deserialize<'de, D: Deserializer<'de>>(d: D) -> Result<Vec<u8>, D::Error> {
    #[derive(Deserialize)]
    #[serde(untagged)]
    enum Repr {
        B64(String),
        Bytes(Vec<u8>),
    }
    match Repr::deserialize(d)? {
        Repr::B64(s) => {
            if s.is_empty() {
                return Ok(Vec::new());
            }
            ENGINE.decode(s.as_bytes()).map_err(serde::de::Error::custom)
        }
        Repr::Bytes(v) => Ok(v),
    }
}

#[cfg(test)]
mod tests {
    use serde::{Deserialize, Serialize};

    #[derive(Serialize, Deserialize, PartialEq, Debug)]
    struct Holder {
        #[serde(with = "super")]
        data: Vec<u8>,
    }

    #[test]
    fn roundtrip_base64() {
        let h = Holder { data: vec![0, 1, 2, 250, 255] };
        let j = serde_json::to_string(&h).unwrap();
        assert_eq!(j, r#"{"data":"AAEC+v8="}"#);
        assert_eq!(serde_json::from_str::<Holder>(&j).unwrap(), h);
    }

    #[test]
    fn accepts_legacy_number_array() {
        let h: Holder = serde_json::from_str(r#"{"data":[0,1,2,250,255]}"#).unwrap();
        assert_eq!(h.data, vec![0, 1, 2, 250, 255]);
    }

    #[test]
    fn empty_is_empty_string() {
        let h = Holder { data: vec![] };
        assert_eq!(serde_json::to_string(&h).unwrap(), r#"{"data":""}"#);
        assert_eq!(serde_json::from_str::<Holder>(r#"{"data":""}"#).unwrap(), h);
    }
}