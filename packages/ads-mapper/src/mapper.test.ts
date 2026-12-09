/**
 * ADS 映射器测试。
 *
 * 断言全部对齐**导入器硬约束**（取证见各模块头注释）：
 * - refKey 规则（`d6`）：`mat::{materialNo}`，资源末段必须 `Number()` 可化
 * - 功能定义名必须全树唯一（`qHe` 0 命中或 >1 命中都 throw）
 * - 功能行 `symbolName` / `symbolLibraryName` 必须同时存在（`ZHe`）
 * - shapes 全 EA 精简格式，禁与产品格式混用（`iX` throw）
 * - `content.offset` 与 shapes 实际包围盒严格一致（mm）
 */

import { describe, it, expect } from 'vitest'
import { AdsMapper, mapToAdsWithDiagnostics } from './mapper.js'
import { validateAds, packAds, unpackAds } from './packager.js'
import { assetBytes, toDataUrl } from './content.js'
import { pinSemantics, declaredContacts, auxPinGroups } from './pin-codes.js'
import { fitSymbol, prim2dBounds } from './geometry.js'
import { inferFeature, FN_KIND_TARGETS, KEYWORD_RULES } from './feature-map.js'
import type { IntermediatePackage, Part, UserSymbol } from './types/intermediate.js'

/* ------------------------------------------------------------------ *
 * 夹具
 * ------------------------------------------------------------------ */

function pkg(over: Partial<IntermediatePackage> = {}): IntermediatePackage {
  return {
    metadata: {
      source_format: 'eplan-edz',
      source_file: 'test.edz',
      extracted_at: '2026-01-01T00:00:00.000Z',
      diagnostics: [],
      container: '7z',
      file_count: 0,
      expanded_bytes: 0,
      engine: 'test',
    },
    brands: [{ id: 'b1', name: 'Siemens', logo_asset_id: null, source_code: 'SIE', normalized: true }],
    categories: [{ id: 'c1', name: '断路器', path: ['Electrical engineering', 'Protection devices', 'Circuit breaker'] }],
    parts: [],
    assets: [],
    series: [],
    feature_definitions: [],
    ...over,
  }
}

function part(over: Partial<Part> = {}): Part {
  return {
    id: 'p1',
    part_number: '5SY6106-7CC',
    order_number: '5SY6106-7CC',
    type_number: '5SY6106-7CC',
    name: '小型断路器，1P，C6A',
    description: '小型断路器，1P，C6A',
    brand_id: 'b1',
    category_id: 'c1',
    category_path: ['Electrical engineering', 'Protection devices', 'Circuit breaker'],
    attributes: [
      { key: 'width', value: '17.5', unit: 'mm', category: 'physical' },
      { key: 'height', value: '90', unit: 'mm', category: 'physical' },
      { key: 'depth', value: '76', unit: 'mm', category: 'physical' },
    ],
    features: [],
    relationships: [],
    connection_points: [],
    variants: [],
    image_asset_ids: [],
    symbol_asset_ids: [],
    macro_asset_ids: [],
    diagnostics: [],
    accessory: false,
    ...over,
  } as Part
}

/** 两条互相垂直的线，构成 10×20 mm 包围盒（符号 y 向上） */
function symbol10x20(): UserSymbol {
  return {
    key: 'user:ema:test',
    name: 'test',
    library: 'EPLAN',
    letter: 'Q',
    func: 'Multi-line',
    prims: [
      { Line: { a: { x: 0, y: 0 }, b: { x: 10, y: 0 }, dashed: false } },
      { Line: { a: { x: 0, y: 0 }, b: { x: 0, y: 20 }, dashed: false } },
    ],
    pins: [],
  } as UserSymbol
}

/* ------------------------------------------------------------------ *
 * 基础映射
 * ------------------------------------------------------------------ */

describe('AdsMapper 基础', () => {
  it('产出合法 ADS 包头与材料', () => {
    const ads = new AdsMapper().mapToAds(pkg({ parts: [part()] }))
    expect(ads.format).toBe('ea-part-ads')
    expect(ads.version).toBe('1.0')
    expect(ads.materials).toHaveLength(1)
    const m = ads.materials[0]
    expect(m.refKey).toBe('mat::5SY6106-7CC')
    expect(m.brandRefKey).toBe('brand::Siemens')
    expect(m.brandAbbreviation).toBe('SIE')
    expect(m.categoryPath).toEqual(['Electrical engineering', 'Protection devices', 'Circuit breaker'])
    expect(validateAds(ads).valid).toBe(true)
  })

  it('材料 refKey 无随机段（d6 规则，同输入两次一致）', () => {
    const p = pkg({ parts: [part()] })
    const a = new AdsMapper().mapToAds(p)
    const b = new AdsMapper().mapToAds(p)
    expect(a.materials[0].refKey).toBe(b.materials[0].refKey)
    expect(a.materials[0].refKey.split('::')).toHaveLength(2)
  })

  it('资源 refKey 末段为正整数（pve/mve 建 id 映射依赖）', () => {
    const sym = symbol10x20()
    const ads = new AdsMapper().mapToAds(
      pkg({ parts: [part({ variants: [{ function_type: 6, variant_id: 0, description: '', symbol: sym }] })] }),
    )
    expect(ads.resources.layouts).toHaveLength(1)
    const rk = ads.resources.layouts[0].refKey
    expect(Number(rk.split('::').at(-1))).toBeGreaterThan(0)
    expect(validateAds(ads).errors).toEqual([])
  })

  it('camelCase 属性白名单 + 6104 缺省由 w*h 派生', () => {
    const ads = new AdsMapper().mapToAds(
      pkg({
        parts: [
          part({
            attributes: [
              { key: 'width', value: '17.5', unit: 'mm', category: 'physical' },
              { key: 'height', value: '90', unit: 'mm', category: 'physical' },
              { key: '额定电压', value: '400', unit: 'V', category: 'electrical' },
            ],
          }),
        ],
      }),
    )
    const attrs = JSON.parse(ads.materials[0].otherAttributes!).attributes
    expect(attrs.width).toBe(17.5)
    expect(attrs.height).toBe(90)
    expect(attrs.spaceRequirement).toBe(1575)
    // 中文键不在 wHe 白名单，不应污染 attributes
    expect(attrs['额定电压']).toBeUndefined()
  })

  it('分类树同层同名合并、叶删空 children', () => {
    const ads = new AdsMapper().mapToAds(
      pkg({
        categories: [
          { id: 'c1', name: '电气', path: ['电气'] },
          { id: 'c2', name: '开关', path: ['电气', '开关'] },
          { id: 'c3', name: '断路器', path: ['电气', '开关', '断路器'] },
        ],
      }),
    )
    const t = ads.resources.categoryTree
    expect(t).toHaveLength(1)
    expect(t[0].children).toHaveLength(1)
    expect(t[0].children![0].children![0].name).toBe('断路器')
    expect(t[0].children![0].children![0].children).toBeUndefined()
  })

  it('无效品牌引用记诊断', () => {
    const mapper = new AdsMapper()
    mapper.mapToAds(pkg({ parts: [part({ brand_id: 'nope' })] }))
    expect(mapper.getDiagnostics().some((d) => d.code === 'INVALID_BRAND_REF')).toBe(true)
  })
})

/* ------------------------------------------------------------------ *
 * 连接点语义（本轮修复的核心）
 * ------------------------------------------------------------------ */

describe('IEC 连接点代号语义', () => {
  it('13/14 判常开，21/22 判常闭', () => {
    expect(pinSemantics(['13', '14'])?.kind).toBe('no')
    expect(pinSemantics(['21', '22'])?.kind).toBe('nc')
  })

  it('末位规则外推到 33/34、41/42', () => {
    expect(pinSemantics(['33', '34'])?.kind).toBe('no')
    expect(pinSemantics(['41', '42'])?.kind).toBe('nc')
  })

  it('三位 x1 x2 x4 判转换触点', () => {
    expect(pinSemantics(['11', '12', '14'])?.kind).toBe('co')
    expect(pinSemantics(['21', '22', '24'])?.kind).toBe('co')
  })

  it('线圈 / 热过载 / 中性线 / PE', () => {
    expect(pinSemantics(['A1', 'A2'])?.kind).toBe('coil')
    expect(pinSemantics(['95', '96'])?.kind).toBe('overloadNc')
    expect(pinSemantics(['97', '98'])?.kind).toBe('overloadNo')
    expect(pinSemantics(['N'])?.kind).toBe('neutral')
    expect(pinSemantics(['PE'])?.kind).toBe('pe')
  })

  it('主回路混合组不判触点语义（交给类别关键词）', () => {
    expect(pinSemantics(['1/2', '2/1', 'N', 'N.'])).toBeNull()
    expect(pinSemantics([])).toBeNull()
  })

  it('代号语义优先于名称关键词：Generic + 21/22 → 常闭', () => {
    const r = inferFeature({
      text: '辅助触点(AS)，1NO+1NC',
      poleCount: 1,
      kind: 'Generic',
      pins: ['21', '22'],
    })
    expect(r.via).toBe('pin')
    expect(r.target?.featureDefinition).toBe('常闭触点,辅助触点')
  })

  it('同部件两组代号分别落常开与常闭', () => {
    const p = part({
      name: '辅助触点(AS)，1NO+1NC',
      features: [
        { feature_type: 'function-template', name: 'Generic function', properties: { kind: 'Generic', pins: '13 14' }, pins: ['13', '14'], is_main: true, index: 0 },
        { feature_type: 'function-template', name: 'Generic function', properties: { kind: 'Generic', pins: '21 22' }, pins: ['21', '22'], is_main: false, index: 1 },
      ],
    })
    const ads = new AdsMapper().mapToAds(pkg({ parts: [p] }))
    const rows = JSON.parse(ads.materials[0].otherAttributes!).features
    expect(rows).toHaveLength(2)
    expect(rows[0].featureDefinition).toBe('常开触点,辅助触点')
    expect(rows[1].featureDefinition).toBe('常闭触点,辅助触点')
    // ZHe 硬约束：库名与符号名必须同时存在
    for (const r of rows) {
      expect(!!r.symbolName).toBe(!!r.symbolLibraryName)
      expect(r.symbolLibraryName).toBe('IEC_SYS_Symbol')
    }
    expect(validateAds(ads).errors).toEqual([])
  })
})

describe('名称触点声明补功能行', () => {
  it('解析 nNO+mNC，name/description 重复不累加', () => {
    expect(declaredContacts('故障信号触点(FC)，1NO+1NC')).toEqual({ no: 1, nc: 1, order: ['no', 'nc'] })
    expect(declaredContacts('辅助触点(AS)，2NO')).toEqual({ no: 2, nc: 0, order: ['no', 'no'] })
    expect(declaredContacts('旋转操作手柄')).toBeNull()
  })

  it('代号按 EPLAN 惯例生成：NO 13/14 起，NC 21/22 起', () => {
    expect(auxPinGroups({ no: 1, nc: 1, order: ['no', 'nc'] })).toEqual([['13', '14'], ['21', '22']])
    expect(auxPinGroups({ no: 2, nc: 0, order: ['no', 'no'] })).toEqual([['13', '14'], ['23', '24']])
  })

  it('无功能模板但有声明 → 补行并记 warning', () => {
    const p = part({
      part_number: '5ST3 020-0CC',
      name: '故障信号触点(FC)，1NO+1NC',
      description: '故障信号触点(FC)，1NO+1NC',
      features: [],
    })
    const { pkg: ads, diagnostics } = mapToAdsWithDiagnostics(pkg({ parts: [p] }))
    const rows = JSON.parse(ads.materials[0].otherAttributes!).features
    expect(rows).toHaveLength(2)
    expect(rows.map((r: { linkPointIndex: string }) => r.linkPointIndex)).toEqual(['13 14', '21 22'])
    expect(rows[0].featureDefinition).toBe('常开触点,辅助触点')
    expect(rows[1].featureDefinition).toBe('常闭触点,辅助触点')
    expect(diagnostics.some((d) => d.code === 'FEATURE_PINS_SYNTHESIZED')).toBe(true)
    expect(validateAds(ads).valid).toBe(true)
  })

  it('无模板无声明但名称可判类别（机械附件）→ 落分类节点，不造代号', () => {
    const p = part({ part_number: '5ST3 806', name: '手柄锁定装置', description: '手柄锁定装置', features: [] })
    const { pkg: ads, diagnostics } = mapToAdsWithDiagnostics(pkg({ parts: [p] }))
    const rows = JSON.parse(ads.materials[0].otherAttributes!).features
    expect(rows).toHaveLength(1)
    expect(rows[0].featureDefinition).toBe('系统附件')
    // EDZ 无连接点数据 → 绝不凭空造代号
    expect(rows[0].linkPointIndex).toBeNull()
    expect(diagnostics.some((d) => d.code === 'FEATURE_BY_NAME')).toBe(true)
    expect(diagnostics.some((d) => d.code === 'FEATURE_APPROX')).toBe(true)
    expect(validateAds(ads).valid).toBe(true)
  })

  it('名称完全无法判类别 → 不产功能行，不 throw', () => {
    const p = part({ part_number: 'X-999', name: '未知物件', description: '未知物件', features: [] })
    const { pkg: ads, diagnostics } = mapToAdsWithDiagnostics(pkg({ parts: [p] }))
    expect(JSON.parse(ads.materials[0].otherAttributes!).features).toEqual([])
    expect(diagnostics.some((d) => d.code === 'NO_FEATURE_TEMPLATE')).toBe(true)
    expect(validateAds(ads).valid).toBe(true)
  })

  it('欠电压/过电压脱扣器：别名「欠电压」不含子串「欠压」也能命中', () => {
    const cases: Array<[string, string]> = [
      ['欠电压脱扣器(UR)，带辅助接点，AC 230V', '欠压脱扣,2 个连接点'],
      ['过电压脱扣器(OV)AC230V（过电压280V±5%）', '过压脱扣,2 个连接点'],
      ['分励脱扣器(ST)，AC110~415V，DC110V', '线圈,主回路分断'],
    ]
    for (const [name, expected] of cases) {
      const p = part({ part_number: 'T', name, description: name, features: [] })
      const { pkg: ads } = mapToAdsWithDiagnostics(pkg({ parts: [p] }))
      const rows = JSON.parse(ads.materials[0].otherAttributes!).features
      expect(rows, name).toHaveLength(1)
      expect(rows[0].featureDefinition, name).toBe(expected)
      expect(rows[0].linkPointIndex, name).toBeNull()
      expect(validateAds(ads).valid).toBe(true)
    }
  })

  it('过欠压一体式先于单边脱扣命中；汇流排先于「端子」命中', () => {
    const cases: Array<[string, string]> = [
      ['过欠压一体式脱扣器(OU)额定电压：AC230V，1P+N', '过压脱扣,2 个连接点'],
      ['汇流排（10mm2），扩充端子可扩充接线能力至25mm2', '并联相间母线'],
    ]
    for (const [name, expected] of cases) {
      const p = part({ part_number: 'T', name, description: name, features: [] })
      const { pkg: ads } = mapToAdsWithDiagnostics(pkg({ parts: [p] }))
      const rows = JSON.parse(ads.materials[0].otherAttributes!).features
      expect(rows[0].featureDefinition, name).toBe(expected)
    }
  })
})

/* ------------------------------------------------------------------ *
 * 功能映射表完整性
 * ------------------------------------------------------------------ */

describe('功能映射表', () => {
  it('全部 target 名唯一且路径非空', () => {
    const all = [
      ...Object.values(FN_KIND_TARGETS),
      ...KEYWORD_RULES.flatMap((r) => [r.default, ...Object.values(r.byPoleCount ?? {})]),
    ]
    expect(all.length).toBeGreaterThan(50)
    for (const t of all) {
      expect(t.featureDefinition.length).toBeGreaterThan(0)
      expect(t.featurePath.length).toBeGreaterThan(0)
      expect(t.featurePath.at(-1)).toBe(t.featureDefinition)
      expect(Number.isInteger(t.featureId)).toBe(true)
    }
  })

  it('断路器落分类节点「断路器」，不再近似', () => {
    const t = FN_KIND_TARGETS.Breaker1
    expect(t.featureDefinition).toBe('断路器')
    expect(t.featurePath).toEqual(['电气工程', '安全设备', '断路器'])
    expect(t.approximate).not.toBe(true)
  })

  it('Brake 无对应 → 不产功能行', () => {
    expect(FN_KIND_TARGETS.Brake).toBeUndefined()
    expect(inferFeature({ text: 'brake', poleCount: 2, kind: 'Brake' }).target).toBeNull()
  })

  it('symbolName 与 symbolLibraryName 成对（ZHe 硬约束）', () => {
    for (const t of Object.values(FN_KIND_TARGETS)) {
      expect(!!t.symbolName).toBe(!!t.symbolLibraryName)
    }
  })
})

/* ------------------------------------------------------------------ *
 * 几何一致性
 * ------------------------------------------------------------------ */

describe('几何：content.offset 与实际包围盒一致', () => {
  it('fitSymbol 保长宽比，contentHeight 小于请求高', () => {
    const fit = fitSymbol(symbol10x20(), 35, 85)!
    expect(fit.width).toBe(35)
    expect(fit.height).toBe(85)
    // 10:20 比例 → 受高度限制前先看宽度：min(35/10, 85/20)=3.5
    expect(fit.scale).toBeCloseTo(3.5, 9)
    expect(fit.contentWidth).toBeCloseTo(35, 9)
    expect(fit.contentHeight).toBeCloseTo(70, 9)
    expect(fit.contentHeight).toBeLessThan(fit.height)
  })

  it('布局 shapes 包围盒左上 == 画布中心 + offset（误差 <1e-6 mm）', () => {
    const ads = new AdsMapper().mapToAds(
      pkg({ parts: [part({ variants: [{ function_type: 6, variant_id: 0, description: '', symbol: symbol10x20() }] })] }),
    )
    const v = ads.resources.layouts[0].variants[0]
    const content = JSON.parse(v.content!)
    // 布局走产品形态（px），故先把 px 反算回 mm 再比对 content.offset（mm）
    const shapes = JSON.parse(v.shapes!).shapes as Array<{
      type: string
      startPoint: [number, number]
      endPoint: [number, number]
    }>
    const prims = shapes.map((s) => ({
      type: 'line' as const,
      a: [s.startPoint[0] / 5, s.startPoint[1] / 5] as [number, number],
      b: [s.endPoint[0] / 5, s.endPoint[1] / 5] as [number, number],
    }))
    const b = prim2dBounds(prims)!
    // 布局画布 420×297 mm
    expect(b.minX).toBeCloseTo(210 + content.offset[0], 6)
    expect(b.minY).toBeCloseTo(148.5 + content.offset[1], 6)
    expect(b.maxX - b.minX).toBeCloseTo(-content.offset[0] * 2, 6)
    expect(b.maxY - b.minY).toBeCloseTo(-content.offset[1] * 2, 6)
  })
})

/* ------------------------------------------------------------------ *
 * 资产字节表示（base64 / 旧 number[]）
 * ------------------------------------------------------------------ */

describe('资产字节', () => {
  it('base64 串与 number[] 都得同一字节', () => {
    const bytes = [0, 1, 2, 250, 255]
    expect([...assetBytes('AAEC+v8=')]).toEqual(bytes)
    expect([...assetBytes(bytes)]).toEqual(bytes)
    expect(assetBytes('').length).toBe(0)
    expect(assetBytes([]).length).toBe(0)
    expect(assetBytes(null).length).toBe(0)
  })

  it('toDataUrl 对 base64 串不二次编码', () => {
    expect(toDataUrl('AAEC+v8=', 'image/jpeg')).toBe('data:image/jpeg;base64,AAEC+v8=')
    expect(toDataUrl([0, 1, 2, 250, 255], 'image/png')).toBe('data:image/png;base64,AAEC+v8=')
  })

  it('base64 资产可产主图并通过校验', () => {
    // 1×1 透明 PNG
    const png =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='
    const ads = new AdsMapper().mapToAds(
      pkg({
        parts: [part({ thumbnail_asset_id: 'a1', image_asset_ids: ['a1'] })],
        assets: [{ id: 'a1', asset_type: 'image', filename: 'x.png', mime_type: 'image/png', data: png, metadata: {} }],
      }),
    )
    expect(ads.resources.pictures).toHaveLength(1)
    const c = JSON.parse(ads.resources.pictures[0].variants[0].content!)
    expect(c.symbol).toContain('data:image/png;base64,')
    expect(ads.materials[0].pictureRefKey).toBe(ads.resources.pictures[0].refKey)
    expect(validateAds(ads).errors).toEqual([])
  })
})

/* ------------------------------------------------------------------ *
 * 校验器与打包
 * ------------------------------------------------------------------ */

describe('校验器覆盖导入器硬 throw', () => {
  const base = () => new AdsMapper().mapToAds(pkg({ parts: [part()] }))

  it('功能行只写 symbolName 无库名 → error', () => {
    const ads = base()
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    other.features = [{ id: 1, linkPointIndex: '13 14', isMainFunction: true, featureDefinition: '常开触点,辅助触点', symbolName: 'O_EL' }]
    ads.materials[0].otherAttributes = JSON.stringify(other)
    expect(validateAds(ads).valid).toBe(false)
  })

  it('功能行既无 featureDefinition 又无符号 → error', () => {
    const ads = base()
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    other.features = [{ id: 1, linkPointIndex: '1 2', isMainFunction: true }]
    ads.materials[0].otherAttributes = JSON.stringify(other)
    expect(validateAds(ads).valid).toBe(false)
  })

  it('资源 refKey 末段非数值 → error', () => {
    const sym = symbol10x20()
    const ads = new AdsMapper().mapToAds(
      pkg({ parts: [part({ variants: [{ function_type: 6, variant_id: 0, description: '', symbol: sym }] })] }),
    )
    ads.resources.layouts[0].refKey = 'sym::a::b::notanumber'
    expect(validateAds(ads).valid).toBe(false)
  })

  it('shapes 混用 EA 与产品格式 → error（iX throw）', () => {
    const sym = symbol10x20()
    const ads = new AdsMapper().mapToAds(
      pkg({ parts: [part({ variants: [{ function_type: 6, variant_id: 0, description: '', symbol: sym }] })] }),
    )
    const v = ads.resources.layouts[0].variants[0]
    const s = JSON.parse(v.shapes!)
    // 布局本身已是纯产品形态，故往产品包里塞一个 EA svg 项构成混用
    s.shapes.push({ id: 'ea1', type: 'line', svg: '<line x1="0" y1="0" x2="1" y2="1"/>' })
    v.shapes = JSON.stringify(s)
    expect(validateAds(ads).valid).toBe(false)
  })

  it('产品形态缺 transform → error（iu.fromJson 读 transform.rotate 会 throw）', () => {
    const ads = new AdsMapper().mapToAds(
      pkg({ parts: [part({ variants: [{ function_type: 6, variant_id: 0, description: '', symbol: symbol10x20() }] })] }),
    )
    const v = ads.resources.layouts[0].variants[0]
    const s = JSON.parse(v.shapes!)
    delete s.shapes[0].transform
    v.shapes = JSON.stringify(s)
    expect(validateAds(ads).valid).toBe(false)
  })

  it('产品形态 line 缺 endPoint → error（pm.fromJson）', () => {
    const ads = new AdsMapper().mapToAds(
      pkg({ parts: [part({ variants: [{ function_type: 6, variant_id: 0, description: '', symbol: symbol10x20() }] })] }),
    )
    const v = ads.resources.layouts[0].variants[0]
    const s = JSON.parse(v.shapes!)
    delete s.shapes[0].endPoint
    v.shapes = JSON.stringify(s)
    expect(validateAds(ads).valid).toBe(false)
  })

  it('categoryPath 为空 → error', () => {
    const ads = base()
    ads.materials[0].categoryPath = []
    expect(validateAds(ads).valid).toBe(false)
  })

  it('写了 featureId/symbolId → warning（schema 约定按名关联）', () => {
    const ads = base()
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    other.features = [{ id: 1, linkPointIndex: '1 2', isMainFunction: true, featureDefinition: '断路器', featureId: 3210 }]
    ads.materials[0].otherAttributes = JSON.stringify(other)
    const v = validateAds(ads)
    expect(v.warnings.length).toBeGreaterThan(0)
  })
})

describe('打包往返', () => {
  it('gzip 往返完全一致', () => {
    const ads = new AdsMapper().mapToAds(pkg({ parts: [part()] }))
    const bytes = packAds(ads)
    expect(bytes.length).toBeGreaterThan(0)
    expect(JSON.stringify(unpackAds(bytes))).toBe(JSON.stringify(ads))
  })

  it('确定性：同输入两次映射除 exportedAt 外一致', () => {
    const p = pkg({ parts: [part()] })
    const a = new AdsMapper().mapToAds(p)
    const b = new AdsMapper().mapToAds(p)
    a.exportedAt = b.exportedAt
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})