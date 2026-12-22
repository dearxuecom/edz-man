/// 资源限制配置
/// 
/// 防止恶意或损坏的EDZ文件消耗过多资源

use std::time::Duration;

#[derive(Debug, Clone)]
pub struct ResourceLimits {
    /// 最大压缩文件大小（字节）
    pub max_compressed_size: usize,
    
    /// 最大解压后大小（字节）
    pub max_expanded_size: usize,
    
    /// 最大文件数量
    pub max_file_count: usize,
    
    /// 执行超时
    pub execution_timeout: Duration,
    
    /// 最大内存使用（字节）
    pub max_memory: usize,

    /// 中间模型内联资产总字节上限。超出后只登记元数据（data 为空 + skipped 标记），
    /// 避免 1 GB 级归档把 JSON / WASM 线性内存撑爆。0 = 不限制。
    pub max_inline_asset_bytes: usize,

    /// 单个附件内联上限（字节）
    pub max_asset_bytes: usize,

    /// Per-file limit for product PNG/JPEG images. The total inline budget still applies.
    pub max_picture_bytes: usize,

    /// 单个 3D 网格内联上限（字节）
    pub max_mesh_bytes: usize,

    /// 3D 类资产（macro-3d / 网格）内联**子预算**（字节）。
    ///
    /// 3D 宏动辄数 MB，若与图片共用一个总预算，会把 ADS 真正需要的
    /// 主图 / 布局挤掉。子预算保证 3D 最多占用这么多，其余留给图片与文档。
    /// 0 = 不单独限制（仍受 max_inline_asset_bytes 约束）。
    pub max_inline_mesh_bytes: usize,
}

// Large manufacturer photos (up to 9,235,004 bytes in the Hirschmann
// catalog) still count against the aggregate inline budget. Only verified
// product PNG/JPEG assets use this separate per-file ceiling.
const PRODUCT_PICTURE_BYTES: usize = 10 * 1024 * 1024;

impl ResourceLimits {
    /// 检查压缩比是否合理（防止压缩炸弹）
    pub fn check_compression_ratio(&self, compressed: usize, expanded: usize) -> Result<(), String> {
        if compressed == 0 {
            return Err("压缩大小为零".to_string());
        }
        
        let ratio = expanded / compressed;
        const MAX_RATIO: usize = 100;
        
        if ratio > MAX_RATIO {
            return Err(format!(
                "压缩比过高: {}:1 (最大允许 {}:1)",
                ratio, MAX_RATIO
            ));
        }
        
        Ok(())
    }
}

impl ResourceLimits {
    /// 浏览器 / WASM 档：线性内存上限 4 GB，实际可用远低于此。
    pub fn wasm() -> Self {
        Self {
            max_compressed_size: 64 * 1024 * 1024,
            max_expanded_size: 512 * 1024 * 1024,
            max_file_count: 5_000,
            execution_timeout: Duration::from_secs(120),
            max_memory: 1024 * 1024 * 1024,
            max_inline_asset_bytes: 48 * 1024 * 1024,
            max_asset_bytes: 2 * 1024 * 1024,
            max_picture_bytes: PRODUCT_PICTURE_BYTES,
            max_mesh_bytes: 4 * 1024 * 1024,
            max_inline_mesh_bytes: 24 * 1024 * 1024,
        }
    }

    /// 自定义解包上限（MB），其余限额沿用浏览器 wasm 档。
    ///
    /// 供大内存机器把默认 512 MB 提到 2 GB+。**硬顶 3 GB**：
    /// wasm32 线性内存上限 4 GB，解包数据 + JSON 序列化峰值约 2~3 倍，
    /// 超过 3 GB 几乎必然 OOM，直接拒绝而不是让浏览器崩页。
    /// 内联资产预算（48 MB）不变 —— 提高的是解包/登记上限，
    /// 资产仍按预算内联、超出登记元数据（INLINE_BUDGET 诊断如实报告）。
    pub fn wasm_with_expanded_mb(mb: u32) -> Result<Self, String> {
        const HARD_CAP_MB: u32 = 3 * 1024;
        if mb == 0 {
            return Err("解包上限必须大于 0 MB".to_string());
        }
        if mb > HARD_CAP_MB {
            return Err(format!(
                "解包上限 {mb} MB 超 WASM 硬顶 {HARD_CAP_MB} MB（wasm32 线性内存 4 GB，序列化峰值会翻倍）。更大文件请走本地服务 / CLI"
            ));
        }
        Ok(Self {
            max_expanded_size: (mb as usize) * 1024 * 1024,
            // 压缩包上限随解包档放宽（压缩比防炸弹检查仍然生效）
            max_compressed_size: 500 * 1024 * 1024,
            max_file_count: 10_000,
            execution_timeout: Duration::from_secs(300),
            ..Self::wasm()
        })
    }

    /// 仅元数据档：不内联任何二进制，用于超大归档的快速预览 / 清单。
    pub fn metadata_only() -> Self {
        Self {
            max_inline_asset_bytes: 1,
            max_asset_bytes: 1,
            max_picture_bytes: 1,
            max_mesh_bytes: 1,
            max_inline_mesh_bytes: 1,
            ..Self::default()
        }
    }
}

impl Default for ResourceLimits {
    fn default() -> Self {
        Self {
            max_compressed_size: 500 * 1024 * 1024,
            max_expanded_size: 2 * 1024 * 1024 * 1024,
            max_file_count: 10_000,
            execution_timeout: Duration::from_secs(300),
            max_memory: 2 * 1024 * 1024 * 1024,
            max_inline_asset_bytes: 256 * 1024 * 1024,
            max_asset_bytes: 8 * 1024 * 1024,
            max_picture_bytes: PRODUCT_PICTURE_BYTES,
            max_mesh_bytes: 24 * 1024 * 1024,
            max_inline_mesh_bytes: 128 * 1024 * 1024,
        }
    }
}
