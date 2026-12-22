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
import { SYMBOL_NUMBER_ENTRIES } from './symbol-number-data.js'
import catalog from './system-catalog.json'
import { AdsMapper, mapToAdsWithDiagnostics } from './mapper.js'
import { validateAds, packAds, unpackAds } from './packager.js'
import { assetBytes, symbolVariant, toDataUrl } from './content.js'
import { pinSemantics, declaredContacts, auxPinGroups } from './pin-codes.js'
import { fitSymbol, prim2dBounds, symbolToEaShapes } from './geometry.js'
import { inferFeature, FN_KIND_TARGETS, KEYWORD_RULES } from './feature-map.js'
import { markPowerContact, typedDevicePoint, typedVariable } from './device-points.js'
import type { EdzFunctionDetail } from './report.js'
import type { AdsMaterialFeatureItem } from './types/ads.js'
import type { EmaFunction, IntermediatePackage, Part, UserSymbol } from './types/intermediate.js'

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

  it('新建包提供器件模型集合，旧包可同时省略，材料不可引用不存在的模型', () => {
    const ads = new AdsMapper().mapToAds(pkg({ parts: [part()] }))
    expect(ads.resources.deviceModels).toEqual([])
    expect(ads.resources.folderTrees.deviceModel).toEqual([])
    ads.materials[0].deviceModelRefKey = 'dm::Sample'
    expect(validateAds(ads).errors.join()).toContain('deviceModelRefKey')
    ads.resources.deviceModels.push({ refKey: 'dm::Sample', folderPath: [], name: 'Sample',
      fileName: 'sample.glb', fileData: 'Z2xURg==' })
    expect(validateAds(ads).errors).toEqual([])
    delete ads.materials[0].deviceModelRefKey
    Reflect.deleteProperty(ads.resources, 'deviceModels')
    expect(validateAds(ads).errors.join()).toContain('器件模型')
    Reflect.deleteProperty(ads.resources.folderTrees, 'deviceModel')
    expect(validateAds(ads).errors).toEqual([])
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

  it('占用面积按 mm 原文保留小数，非 mm 不覆盖规范化结果', () => {
    const area = (length_unit: string) => {
      const p = part({ attributes: [{ key: 'spaceRequirement', value: '12579.421', unit: 'mm²', category: 'physical' }],
        eplan_source: { length_unit, part: { attributes: [['P_ARTICLE_MOUNTINGSPACE', '12579,42']], function_templates: [] } } })
      const ads = new AdsMapper().mapToAds(pkg({ parts: [p] }))
      return JSON.parse(ads.materials[0].otherAttributes!).attributes.spaceRequirement
    }
    expect(area('mm')).toBe(12579.42)
    expect(area('inch')).toBe(12579.421)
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

describe('EDZ 变体规格、原图和附件', () => {
  function variant(id: string, voltage: string) {
    return part({
      id: 'part::SIE.X', source_number: 'SIE.X', part_number: 'X', order_number: 'X', features: [],
      eplan_source: {
        part: { attributes: [['P_ARTICLE_PARTNR', 'SIE.X'], ['P_ARTICLE_VOLTAGE', '999 V']], function_templates: [] },
        variant: { attributes: [
          ['P_ARTICLE_VARIANT', id], ['P_ARTICLE_VOLTAGE', voltage], ['P_ARTICLE_POWERDISSIPATION', '3,3 W'],
          ['P_ARTICLE_CONNECTIONCROSSSECTION', '1,5 mm²'], ['P_ARTICLE_CHARACTERISTICS', 'A\nB'],
          ['P_ARTICLE_PLCISCPU', '0'], ['P_ARTICLE_PLCTYPE', ' '], ['custom', 'private'],
        ], function_templates: [] },
        note_fields: [['Output current', '8 A']],
      },
    })
  }

  it('同一物料两个变体分别保留原单位、小数逗号和换行，关闭备注也能读取规格', () => {
    const input = pkg({ parts: [variant('1', '24 V'), variant('2', '230 V')] })
    const mapper = new AdsMapper({ emitExtensionRemark: false })
    const ads = unpackAds(packAds(mapper.mapToAds(input)))
    expect(validateAds(ads).errors).toEqual([])
    expect(new Set(ads.materials.map(m => m.refKey)).size).toBe(2)
    for (const [i, m] of ads.materials.entries()) {
      expect(m.materialNo).toBe('X')
      expect(JSON.parse(m.otherAttributes!).edzImport).toBeUndefined()
      expect(m.specification).toBe('Output current: 8 A · Variant: ' + (i + 1) + ' · Voltage: ' +
        (i ? '230 V' : '24 V') + ' · Power dissipation: 3,3 W · Connection cross-section: 1,5 mm² · Characteristics: A\nB')
    }
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ specificationValues: 10, variantValues: 8 })
    const plain = mapper.mapToAds(pkg({ parts: [input.parts[0]] }))
    expect(plain.materials[0].refKey).toBe('mat::X')
    expect(JSON.parse(new AdsMapper().mapToAds(input).materials[1].otherAttributes!).edzImport.eplanSource)
      .toEqual(input.parts[1].eplan_source)
  })

  it('preserves distinct source identifiers, unit, prose and localized ratings without remarks', () => {
    const p = variant('2', '24 V')
    p.name = p.description = 'Connector'
    const source = p.eplan_source!
    source.note_fields = []
    source.part.attributes = [['P_ARTICLE_PARTNR', 'SIE.Y'], ['P_ARTICLE_MANUFACTURER', 'SIE'],
      ['P_ARTICLE_PACKAGINGQUANTITY', '12'], ['P_ARTICLE_IDENTCODE', '00123']]
    source.part.localized = [
      { field: 'P_ARTICLE_NOTE', preferred: 'M12 connector', entries: [] },
      { field: 'P_ARTICLE_QUANTITYUNIT', preferred: 'piece', entries: [] },
    ]
    source.part.properties = [{ kind: 'attributeposition', attributes: [['pos', '02'], ['P_ARTICLE_ATTRIBUTE_VALUE', '0']] }]
    source.variant!.attributes.push(['P_ARTICLE_CONNECTIONMETHOD', 'de_DE@Schraube;en_US@Screw;'],
      ['P_ARTICLE_CABLELENGTH', '2,5'], ['P_ARTICLE_SYMBOLNUMBER', '0'])
    source.variant!.localized = [{ field: 'P_ARTICLE_CONNECTIONMETHOD', preferred: 'Screw', entries: [] }]
    const convert = () => new AdsMapper({ emitExtensionRemark: false }).mapToAds(pkg({ parts: [p] })).materials[0]
    const m = convert()
    expect(m).toMatchObject({ name: 'Connector', materialNo: 'X', unit: 'piece', description: 'M12 connector' })
    const labels = m.specification!.split(' · ')
    expect(labels).toEqual(expect.arrayContaining(['Source part number: SIE.Y', 'Pack quantity: 12',
      'Identifier: 00123', 'Attribute 02: 0', 'Connection method: Screw', 'Cable length: 2,5', 'Symbol number: 0']))
    expect(m.specification).not.toContain('private')
    p.description = 'Separate catalog description'
    expect(convert().description).toBe(p.description)
  })

  it('按本部件文件绑定找到去重原图，重名或非本部件的资产回退并报告', () => {
    const p = variant('1', '24 V')
    const photo = { kind: 'picture', role: 'picturefile', locator: 'SIE/B.jpg', resolved: true }
    p.eplan_source!.manifest_items = [photo]
    p.image_asset_ids = ['thumb', 'shared']
    p.thumbnail_asset_id = 'thumb'
    p.picture_files = [['B.jpg', 'shared']]
    const a = { id: 'shared', asset_type: 'image' as const, filename: 'A.jpg',
      mime_type: 'image/jpeg', data: '/9j/AA==', metadata: { role: 'picture' } }
    const thumb = { ...a, id: 'thumb', data: '/9j/AQ==', metadata: { role: 'thumbnail' } }
    const mapper = new AdsMapper({ emitExtensionRemark: false })
    const image = () => {
      const ads = mapper.mapToAds(pkg({ parts: [p], assets: [a, thumb, { ...a, id: 'foreign' }] }))
      return JSON.parse(ads.resources.pictures[0].variants[0].content!).symbol
    }
    expect(image()).toContain(a.data)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ originalPictures: 1, declaredPictures: 1 })
    const png = { ...a, mime_type: 'image/png', data: 'iVBORw0KGgo=', metadata: { ...a.metadata, sourceMime: 'image/tiff' } }
    const converted = mapper.mapToAds(pkg({ parts: [p], assets: [png, thumb] }))
    expect(converted.resources.pictures[0].variants[0].content).toContain('data:image/png;base64,' + png.data)
    expect(mapper.getDiagnostics().some(d => d.code === 'PICTURE_TRANSCODED')).toBe(true)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ originalPictures: 0, declaredPictures: 1 })
    const invalid = mapper.mapToAds(pkg({ parts: [p], assets: [{ ...a, mime_type: 'image/tiff' }, thumb] }))
    expect(invalid.resources.pictures[0].variants[0].content).toContain(thumb.data)
    p.picture_files.push(['b.jpg', 'foreign'])
    expect(image()).toContain(thumb.data)
    p.picture_files = [['B.jpg', 'foreign']]
    expect(image()).toContain(thumb.data)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ originalPictures: 0, declaredPictures: 1 })
  })

  it('retains document numbers and contact drawings separately from the primary picture', () => {
    const p = variant('1', '24 V')
    p.eplan_source!.part.attributes.push(
      ['P_ARTICLE_EXTERNAL_DOCUMENT_2', '$(MD_DOCUMENTS)\\Catalog\\pins.jpg\nen_US@Contacts;'],
      ['P_ARTICLE_EXTERNAL_DOCUMENT_3', 'https://example.com/file.pdf'],
      ['P_ARTICLE_EXTERNAL_DOCUMENT_8', 'C:\\private\\report.pdf'],
      ['P_ARTICLE_EXTERNAL_DOCUMENT_9', '$(MD_DOCUMENTS)/../outside.pdf'])
    p.eplan_source!.manifest_items = [
      { kind: 'document', role: 'externalDocument2', locator: 'Catalog/pins.jpg', resolved: true },
      { kind: 'picture', role: 'picturefile', locator: 'Product/main.jpg', resolved: true },
    ]
    p.picture_files = [['pins.jpg', 'pins'], ['main.jpg', 'main']]
    p.image_asset_ids = ['pins', 'main']
    const assets = ['pins', 'main'].map((id, n) => ({ id, asset_type: 'image' as const, filename: id + '.jpg',
      mime_type: 'image/jpeg', data: n ? '/9j/AQ==' : '/9j/AA==', metadata: { role: 'picture' } }))
    const input = pkg({ parts: [p], assets })
    const ads = unpackAds(packAds(new AdsMapper().mapToAds(input)))
    expect(validateAds(ads).valid).toBe(true)
    const m = ads.materials[0]
    expect(m.description).toContain('Document 2: $(MD_DOCUMENTS)\\Catalog\\pins.jpg\nDocument 3: https://example.com/file.pdf')
    expect(m.description).not.toMatch(/private|outside/)
    const link = JSON.parse(m.otherAttributes!).edzImport.documentPictures[0]
    expect(link.number).toBe('2')
    expect(ads.resources.pictures.find(r => r.refKey === link.refKey)!.variants[0].content).toContain(assets[0].data)
    const photos = ads.resources.pictures.find(r => r.refKey === m.pictureRefKey)!.variants
    expect(photos[0].content).toContain(assets[1].data)
    expect(photos[1]).toMatchObject({ name:'B', type:'B', representationType:'11',
      description:'Document 2: $(MD_DOCUMENTS)\\Catalog\\pins.jpg' })
    expect(photos[1].content).toContain(assets[0].data)
    const plain = new AdsMapper({ emitExtensionRemark:false }).mapToAds(input)
    expect(plain.resources.pictures).toEqual(ads.resources.pictures)
    photos[1].type = 'A'
    expect(validateAds(ads).valid).toBe(false)
    p.eplan_source!.manifest_items[0].locator = 'Different/pins.jpg'
    const skipped = new AdsMapper().mapToAds(input).resources.pictures
    expect(skipped).toHaveLength(1)
    expect(skipped[0].variants).toHaveLength(1)
  })

  it('orders verified image documents numerically and never wraps back to the primary photo', () => {
    const p = variant('A', '24 V')
    const numbers = Array.from({length:27}, (_, i) => String(27-i))
    const keys = ['main', ...numbers]
    p.eplan_source!.manifest_items = keys.map(n => ({
      kind:n === 'main' ? 'picture' : 'document', role:n === 'main' ? 'picturefile' : 'externalDocument'+n,
      locator:'Catalog/'+n+'.jpg', resolved:true,
    }))
    for (const n of numbers) p.eplan_source!.part.attributes.push(
      ['P_ARTICLE_EXTERNAL_DOCUMENT_'+n, '$(MD_DOCUMENTS)/Catalog/'+n+'.jpg'])
    p.image_asset_ids = keys
    p.picture_files = keys.map(n => [n+'.jpg',n])
    const input = pkg({ parts:[p], assets:keys.map(id => ({ id, asset_type:'image', metadata:{role:'picture'},
      filename:id+'.jpg', mime_type:'image/jpeg', data:'/9j/AQ==' })) })
    const mapper = new AdsMapper({emitExtensionRemark:false})
    const { materials, resources } = mapper.mapToAds(input)
    const photos = resources.pictures.find(r => r.refKey === materials[0].pictureRefKey)!.variants
    expect(photos.map(v => v.type)).toEqual([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'AA', 'AB'])
    expect(photos[2].description).toBe('Document 2: $(MD_DOCUMENTS)/Catalog/2.jpg')
    expect(mapper.getReport()!.parts[0].facts.documentPictureVariantCount).toBe(27)
    p.image_asset_ids = numbers
    expect(mapper.mapToAds(input).materials[0].pictureRefKey).toBeUndefined()
  })

  it('子件按位置保留数量和变体，无法唯一匹配时不指定本地目标', () => {
    const host = part({ id: 'host', part_number: 'host' })
    const records = [['SIE.X', '2', '1,50'], ['SIE.X', '1', '0'], ['SIE.X', '', '2'], ['EXT', '1', '']]
    host.relationships = records.map(([no, v, q], i) => ({
      relationship_type: 'component', target_part_id: 'part::' + no, resolved: false,
      properties: { partNumber: no, source: 'assemblyposition', scope: 'part', sourceIndex: String(i),
        ...(v && { variant: v }), ...(q && { quantity: q }) },
    }))
    host.eplan_source = { part: { attributes: [], function_templates: [],
      component_positions: records.map(([no, v, q]) => ({ kind: 'assemblyposition',
        attributes: [['partnr', no], ['variant', v], ['quantity', q]] })) } }
    const input = pkg({ parts: [host, variant('1', '24 V'), variant('2', '230 V')] })
    const mapper = new AdsMapper()
    const ads = unpackAds(packAds(mapper.mapToAds(input)))
    expect(validateAds(ads).errors).toEqual([])
    const [material, one, two] = ads.materials
    const other = JSON.parse(material.otherAttributes!)
    expect(material.componentGroup).toBe(true)
    expect(one.componentGroup).toBeUndefined()
    expect(other.componentGroupItems).toEqual(['X', 'X', 'SIE.X', 'EXT'].map((materialNo, i) =>
      ({ materialNo, clientId: 'component' + (i + 1) })))
    expect(other.edzImport.componentRows).toEqual(records.map(([partNumber, v, q], i) => ({
      clientId: 'component' + (i + 1), scope: 'part', sourceIndex: i, resolved: i < 2,
      partNumber, ...(v && { variant: v }), ...(q && { quantity: q }),
      ...(i < 2 && { targetRefKey: i === 0 ? two.refKey : one.refKey }),
    })))
    expect(mapper.getReport()!.summary.coverage).toMatchObject({
      components: 4, componentQuantities: 3, unresolvedComponents: 2,
    })
    const plain = new AdsMapper({ emitExtensionRemark: false }).mapToAds(input).materials[0]
    expect(JSON.parse(plain.otherAttributes!).componentGroupItems).toEqual(other.componentGroupItems)
    expect(plain.specification).toBe('Component SIE.X [variant 2] × 1,50 · Component SIE.X [variant 1] × 0 · Component SIE.X × 2 · Component EXT [variant 1]')
  })

  it('同位置属性及多语言条目不合并，名称优先用变体，空值不冒充零', () => {
    const p = variant('1', '24 V')
    const src = p.eplan_source!
    src.part.localized = [
      { field: 'P_ARTICLE_DESCR2', entries: [['zh_CN', '通用']], preferred: '通用' },
      { field: 'P_ARTICLE_DESCR3', entries: [], preferred: 'Series' },
    ]
    src.variant!.localized = [{ field: 'P_ARTICLE_DESCR2', entries: [['en_US', 'Motor'], ['de_DE', 'Motor']], preferred: 'Motor' }]
    src.part.properties = [{ kind: 'userproperty', attributes: [
      ['pos', '1'], ['P_ARTICLE_FREE_DATA_IDENTNAME', 'EDS.Drill'], ['P_ARTICLE_FREE_DATA_NEWVALUE', '??_??@0;'],
    ], localized: [{ field: 'P_ARTICLE_FREE_DATA_NEWVALUE', entries: [['??_??', '0']], preferred: '0' }],
    definition: { attributes: [['identname', 'EDS.Drill']], localized: [
      { field: 'P_DMUSERPROPDEFTABLEENTRY_DISPLAYNAME', entries: [['en_US', 'Drill']], preferred: 'Drill' },
    ] } }]
    src.variant!.properties = [
      { kind: 'freeproperty', attributes: [['pos', '1'], ['P_ARTICLE_FREE_DATA_DESCRIPTION', 'eCl@@ss'],
        ['P_ARTICLE_FREE_DATA_VALUE', '27210901'], ['P_ARTICLE_FREE_DATA_UNIT', '9.0']] },
      { kind: 'freeproperty', attributes: [['pos', '2'], ['P_ARTICLE_FREE_DATA_VALUE', '300']] },
      { kind: 'freeproperty', attributes: [['pos', '3'], ['P_ARTICLE_FREE_DATA_VALUE', '']] },
    ]
    const input = pkg({ parts: [p] })
    const mapper = new AdsMapper()
    const m = unpackAds(packAds(mapper.mapToAds(input))).materials[0]
    expect(m).toMatchObject({ name2: 'Motor', name3: 'Series' })
    expect(m.specification).toContain('Drill [EDS.Drill]: 0 · eCl@@ss (9.0): 27210901 · Free property 2: 300')
    expect(m.specification).not.toContain('Free property 3')
    expect(JSON.parse(m.otherAttributes!).edzImport.eplanSource).toEqual(src)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({
      nestedProperties: 4, propertyLabels: 3, descriptionEntries: 3,
    })
    const plain = new AdsMapper({ emitExtensionRemark: false }).mapToAds(input).materials[0]
    expect(plain).toMatchObject({ name2: 'Motor', name3: 'Series', specification: m.specification })
  })

  it('同一附件多个位置不合并，包内解析到指定变体，缺失的变体和包外目标保留原号', () => {
    const host = part({ id: 'host', part_number: 'host', features: [] })
    const records = [['SIE.X', '2'], ['SIE.X', '3'], ['SIE.Y', '1'], ['SIE.Y', '1']]
    host.eplan_source = { part: { attributes: [], function_templates: [],
      accessory_positions: records.map(([no, v], i) => [
        ['partnr', no], ['variant', v], ['pos', String(i + 1)], ['necessary', String(i % 2)],
      ]) } }
    host.relationships = records.map(([no, v], i) => ({
      relationship_type: 'accessory', target_part_id: 'part::' + no, resolved: i === 0,
      properties: { partNumber: no, source: 'accessoryposition', scope: 'part', variant: v, sourceIndex: String(i) },
    }))
    const input = pkg({ parts: [host, variant('1', '24 V'), variant('2', '230 V')] })
    const mapper = new AdsMapper()
    const ads = unpackAds(packAds(mapper.mapToAds(input)))
    expect(validateAds(ads).errors).toEqual([])
    expect(ads.materials).toHaveLength(3)
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other.accessoryItems).toEqual(['X', 'SIE.X', 'SIE.Y', 'SIE.Y'].map((materialNo, i) =>
      ({ materialNo, clientId: 'accessory' + (i + 1) })))
    expect(other.edzImport.accessoryRows).toEqual(records.map((_, i) => ({
      scope: 'part', sourceIndex: i, clientId: 'accessory' + (i + 1), resolved: i === 0,
      ...(i === 0 && { targetRefKey: ads.materials[2].refKey }),
    })))
    expect(other.edzImport.eplanSource).toEqual(host.eplan_source)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ accessoryPositions: 4, externalAccessories: 3 })
    const plain = new AdsMapper({ emitExtensionRemark: false }).mapToAds(input)
    expect(JSON.parse(plain.materials[0].otherAttributes!).accessoryItems).toEqual(other.accessoryItems)
    expect(plain.materials[0].specification).toContain('Accessory 1 variant: 2')
    expect(plain.materials[0].specification).toContain('Required accessory 4: SIE.Y')
    expect(plain.materials[0].specification).not.toContain('variant (all)')
  })
})

describe('资产字节', () => {
  it('按唯一清单恢复原图，未解析、超预算或重名时保留缩略图', () => {
    const photo = { kind: 'picture', role: 'picturefile', locator: 'ABB\\part.jpg', resolved: true }
    const src = { part: { attributes: [], function_templates: [] }, manifest_items: [photo] }
    const a = { id: 'p', asset_type: 'image' as const, filename: 'part.jpg',
      mime_type: 'image/jpeg', data: '/9j/AA==', metadata: { role: 'picture' } }
    const thumb = { ...a, id: 't', data: '/9j/AQ==', metadata: { role: 'thumbnail' } }
    const image = (assets = [thumb, a]) => {
      const p = part({ eplan_source: src, image_asset_ids: assets.map(x => x.id), thumbnail_asset_id: 't' })
      const ads = new AdsMapper({ emitExtensionRemark: false }).mapToAds(pkg({ parts: [p], assets }))
      expect(JSON.parse(ads.materials[0].otherAttributes!).edzImport).toBeUndefined()
      return JSON.parse(ads.resources.pictures[0].variants[0].content!).symbol
    }
    expect(image()).toContain(a.data)
    expect(image([thumb, { ...a, data: '' }])).toContain(thumb.data)
    expect(image([thumb, a, { ...a, id: 'other' }])).toContain(thumb.data)
    photo.resolved = false
    expect(image()).toContain(thumb.data)
  })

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

describe('EDZ 原始模板留存', () => {
  const source: NonNullable<Part['eplan_source']> = {
    part: { attributes: [['vendor', '原值']], function_templates: [[['pos', '1']]] },
    variant: {
      attributes: [['P_ARTICLE_VARIANT', '2']],
      function_templates: [[['pos', '2']], [['connectionDesignation', 'FE'], ['custom', 'x']]],
    },
  }
  const input = pkg({ parts: [part({ eplan_source: source, name: 'TEST', description: 'TEST',
    part_number: 'TEST', features: [] })] })

  it('保留无代号和未知模板，不据此虚构系统功能行', () => {
    const mapper = new AdsMapper()
    const ads = mapper.mapToAds(input)
    const report = mapper.getReport()!
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other.edzImport.eplanSource).toEqual(source)
    expect(other.features).toHaveLength(0)
    expect(report.parts[0].facts).toMatchObject({
      sourceTemplateCount: 2, parsedTemplateCount: 0, featureRowCount: 0, sourcePreserved: true,
    })
    expect(validateAds(ads).valid).toBe(true)
  })

  it('关闭扩展备注时不写入原始属性，仍报告源数量', () => {
    const mapper = new AdsMapper({ emitExtensionRemark: false })
    const ads = mapper.mapToAds(input)
    const report = mapper.getReport()!
    expect(JSON.parse(ads.materials[0].otherAttributes!).edzImport).toBeUndefined()
    expect(report.parts[0].facts).toMatchObject({ sourceTemplateCount: 2, sourcePreserved: false })
  })
})

describe('EDZ connector groups with terminalNr only', () => {
  function template(pos: number, code: string, pin?: string): [string, string][] {
    const [category, group, id] = code.split('/')
    const attrs: [string, string][] = [
      ['pos', String(pos)], ['functiondefcategory', category], ['functiondefgroup', group], ['functiondefid', id],
    ]
    if (pin) attrs.push(['terminalNr', pin])
    return attrs
  }

  function plug(variant: string, templates: [string, string][][]): Part {
    return part({ name: 'Connector 1NO', description: '', part_number: 'C1', order_number: 'C1',
      eplan_source: {
        part: { attributes: [['P_ARTICLE_PARTNR', 'TEST.C1']], function_templates: [] },
        variant: { attributes: [['P_ARTICLE_VARIANT', variant]], function_templates: templates },
      } })
  }

  it.each([
    ['103/1/1', '101/2/1', '101/2/2', '插头定义，公插针和母插针', 'XBS', 'PE公插针和母插针', 3483],
    ['103/1/2', '101/2/4', '101/2/6', '插头定义，公插针', 'XSD', 'PE公插针，2个连接点', 3484],
    ['103/1/3', '101/2/5', '101/2/7', '插头定义，母插针', 'XBD', 'PE母插针，2个连接点', 3481],
  ] as const)('preserves %s and its contact roles in native rows', (main, pin, pe, name, symbol, earth, id) => {
    const input = plug('1', [template(1, main), template(2, pin, '01'), template(3, pe, 'PE')])
    input.eplan_source!.variant!.function_templates[1].push(['description', 'BN'])
    for (const emitExtensionRemark of [true, false]) {
      const mapper = new AdsMapper({ emitMacros: true, nameOverride: 'name-wins', emitExtensionRemark })
      const ads = unpackAds(packAds(mapper.mapToAds(pkg({ parts: [input] }))))
      expect(validateAds(ads)).toMatchObject({ valid: true, warnings: [] })
      expect(ads.materials[0].macroRefKey).toBeUndefined()
      expect(ads.resources.macros).toEqual([])
      const { features, edzImport } = JSON.parse(ads.materials[0].otherAttributes!)
      expect(features).toEqual([
        { id: 1, linkPointIndex: null, isMainFunction: true, featureDefinition: name },
        { id: 2, linkPointIndex: '01', featureDesc: 'BN', isMainFunction: false,
          symbolName: symbol, symbolLibraryName: 'IEC_SYS_Symbol' },
        { id: 3, linkPointIndex: 'PE', isMainFunction: false, featureDefinition: earth },
      ])
      expect(SYMBOL_NUMBER_ENTRIES.filter(s => s.symbolLibraryName === 'IEC_SYS_Symbol' && s.symbolName === symbol))
        .toEqual([expect.objectContaining({ featureId: id })])
      expect(ads.resources.features).toHaveLength(2)
      for (const f of ads.resources.features) {
        expect(catalog.nameOnly.filter(x => x.name === f.name))
          .toEqual([expect.objectContaining({ path: f.featurePath, leaf: true })])
      }
      if (emitExtensionRemark) {
        expect(edzImport.templateRows).toEqual([0, 1, 2].map(templateIndex => ({ templateIndex, rowId: templateIndex + 1 })))
        expect(edzImport.approximateRowIds).toBeUndefined()
      } else expect(edzImport).toBeUndefined()
      expect(mapper.getReport()!.parts[0].facts).toMatchObject({
        sourceTemplateCount: 3, mappedTemplateCount: 3, parsedTemplateCount: 3, featureRowCount: 3,
      })
    }
  })

  it('keeps sibling rows distinct and the explicitly empty variant empty even under a shared name', () => {
    const parts = [
      plug('1', [template(1, '103/1/3'), template(2, '101/2/5', '11')]),
      plug('CS', [template(1, '103/1/1'), template(2, '101/2/1', '11')]), plug('NFD', []),
    ]
    const ads = new AdsMapper().mapToAds(pkg({ parts }))
    const rows = ads.materials.map(m => JSON.parse(m.otherAttributes!).features)
    expect(rows.map(r => r.length)).toEqual([2, 2, 0])
    expect(rows[0][1]).toMatchObject({ symbolName: 'XBD', linkPointIndex: '11' })
    expect(rows[1][1]).toMatchObject({ symbolName: 'XBS', linkPointIndex: '11' })
    expect(new Set(ads.materials.map(m => m.refKey)).size).toBe(3)
  })

  it('rejects mixed, missing and ambiguous contacts without inferring rows from the product name', () => {
    const main = template(1, '103/1/2')
    const pin = template(2, '101/2/4', '1')
    for (const invalid of [
      template(3, '101/2/5', '2'), template(3, '101/2/6', '2'), template(3, '101/2/4', 'PE'),
      template(3, '101/2/4', '1'), template(2, '101/2/4', '2'), template(3, '101/2/4'),
      template(3, '101/2/4', '1¶2'), template(3, '101/2/9', '3'), template(3, '103/1/2'),
    ]) {
      const p = plug('1', [main, pin, invalid])
      const mapper = new AdsMapper()
      const other = JSON.parse(mapper.mapToAds(pkg({ parts: [p] })).materials[0].otherAttributes!)
      expect(other.features).toEqual([])
      expect(other.edzImport.eplanSource.variant.function_templates).toEqual([main, pin, invalid])
      expect(mapper.getDiagnostics().some(d => d.code === 'FEATURE_UNMAPPED')).toBe(true)
    }
  })
})

describe('EPLAN 单设备连接点', () => {
  function drive(): Part {
    const pins = ['U1', 'PE', 'PE', 'X1.10']
    const variant = {
      function_type: 1, variant_id: 0, description: '', symbol: symbol10x20(),
      macro_source: { path: 'ACS550-01-012A-4.ema' },
    }
    return part({
      name: '传动', type_number: 'ACS510-01-012A-4', description: '', part_number: 'A',
      variants: [variant, { ...variant, function_type: 6 }],
      features: pins.map((pin, index) => ({
        feature_type: 'function-template', name: 'Generic function', properties: { kind: 'Generic' },
        pins: [pin], index, is_main: index === 0,
      })),
      eplan_source: {
        part: { attributes: [], function_templates: [[['connectionDesignation', 'unused']]] },
        variant: {
          attributes: [],
          function_templates: [
            [['functiondefcategory', '1303'], ['functiondefgroup', '1'], ['functiondefid', '1']],
            ...pins.map((pin): [string, string][] => [
              ['functiondefcategory', '1302'], ['functiondefgroup', '1'],
              ['functiondefid', pin === 'PE' ? '2' : '1'], ['connectionDesignation', pin],
            ]),
          ],
        },
      },
    })
  }

  it('设备盒计入已解析模板，独立保留面板来源，不虚增功能行', () => {
    const p = drive()
    p.eplan_source!.device_boxes = [{ template_index: 0, position: '1', definition: ['1303', '1', '1'] }]
    p.eplan_source!.note_fields = [['电压', '400 V'], ['防护等级', 'IP21']]
    p.variants![1].ema_view = { reference_point: '20/50', selection_area: '0/50/20/0' }
    const mapper = new AdsMapper()
    const ads = mapper.mapToAds(pkg({ parts: [p] }))
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other.features).toHaveLength(4)
    expect(other.edzImport.sourceViews).toMatchObject([{ functionType: 6, reference_point: '20/50' }])
    expect(mapper.getReport()!.summary.coverage).toMatchObject({
      sourceTemplates: 5, parsedTemplates: 5, deviceBoxTemplates: 1, mappedTemplates: 4, noteFields: 2,
    })
  })

  it('按源顺序保留两条 PE，避免把首个连接点当主功能或用宏覆盖代号', () => {
    const mapper = new AdsMapper({ emitMacros: true })
    const ads = mapper.mapToAds(pkg({ parts: [drive()] }))
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other.features.map((r: {linkPointIndex: string}) => r.linkPointIndex)).toEqual(['U1', 'PE', 'PE', 'X1.10'])
    expect(other.features.map((r: {featureDefinition: string}) => r.featureDefinition))
      .toEqual(['设备连接点，常规', 'PE 设备连接点', 'PE 设备连接点', '设备连接点，常规'])
    for (const row of other.features) {
      expect(row.isMainFunction).toBe(false)
      expect(row.symbolName).toBeUndefined()
      expect(row.featureId).toBeUndefined()
    }
    const leaves = [...catalog.withSymbol, ...catalog.nameOnly]
    expect(ads.resources.features).toHaveLength(2)
    for (const feature of ads.resources.features) {
      expect(leaves.filter(x => x.name === feature.name)).toEqual([
        expect.objectContaining({ path: feature.featurePath, leaf: true }),
      ])
    }
    expect(other.edzImport.macroBlockers).toEqual(['MACRO_DEVICE_POINTS'])
    expect(ads.resources.macros).toHaveLength(0)
    expect(mapper.getReport()!.parts[0].facts).toMatchObject({
      symbolCount: 1, layoutCount: 1, sourceTemplateCount: 5, parsedTemplateCount: 4, featureRowCount: 4,
    })
    expect(validateAds(ads).valid).toBe(true)
  })

  it('同一 EMA 的多个变体仅报告一次系列差异，不改厂商文件名', () => {
    const mapper = new AdsMapper()
    mapper.mapToAds(pkg({ parts: [drive()] }))
    const notes = mapper.getReport()!.parts[0].notes.filter(n => n.code === 'MACRO_SERIES_MISMATCH')
    expect(notes).toHaveLength(1)
    expect(mapper.getDiagnostics().filter(d => d.code === 'MACRO_SERIES_MISMATCH')).toHaveLength(1)
    expect(notes[0].detail?.macroPath).toBe('ACS550-01-012A-4.ema')
  })

  it('不将多连接点、未知编号、错位或不一致的 PE 当成单连接点', () => {
    const p = drive()
    const raw = p.eplan_source!.variant!.function_templates
    raw[1][1][1] = '2'
    raw[2][2][1] = '99'
    raw[3][3][1] = 'X1.2'
    raw[4][2][1] = '2'
    const { pkg: ads, diagnostics } = mapToAdsWithDiagnostics(pkg({ parts: [p] }))
    expect(JSON.parse(ads.materials[0].otherAttributes!).features).toEqual([])
    expect(diagnostics.filter(d => d.code === 'FEATURE_UNMAPPED')).toHaveLength(4)
  })

  it('父级模板的端子前缀与功能索引都要匹配，关闭备注仍映射', () => {
    const p = drive()
    p.eplan_source!.part = p.eplan_source!.variant!
    delete p.eplan_source!.variant
    const attrs = p.eplan_source!.part.function_templates[4]
    attrs[3][1] = '10'
    attrs.push(['terminalNr', 'X1'])
    p.features[0].index = 6
    const { pkg: ads } = mapToAdsWithDiagnostics(pkg({ parts: [p] }), { emitExtensionRemark: false })
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other.edzImport).toBeUndefined()
    expect(other.features.map((r: {linkPointIndex: string}) => r.linkPointIndex)).toEqual(['PE', 'PE', 'X1.10'])
  })
})

describe('EPLAN 源模板与窗口宏', () => {
  function fromTemplates(list: [string, string, string?][]): Part {
    return part({
      name: '驱动器', description: '', type_number: '', part_number: 'D',
      features: list.map(([, pin], index) => ({
        feature_type: 'function-template', name: 'Generic function', properties: { kind: 'Generic' },
        pins: pin.trim().split(/\s+/), index, is_main: index === 0,
      })),
      eplan_source: {
        part: {
          attributes: [], function_templates: list.map(([tuple, pin, desc]) => {
            const [cat, group, id] = tuple.split('/')
            return [
              ['functiondefcategory', cat], ['functiondefgroup', group], ['functiondefid', id],
              ['connectionDesignation', pin], ['connectiondescription', desc ?? ''],
            ]
          }),
        },
      },
    })
  }

  function convert(p: Part, emitMacros = true, emitExtensionRemark = true) {
    const mapper = new AdsMapper({ emitMacros, emitExtensionRemark })
    const ads = mapper.mapToAds(pkg({ parts: [p] }))
    expect(validateAds(ads).errors).toEqual([])
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    return { ads, rows: other.features, ext: other.edzImport, facts: mapper.getReport()!.parts[0].facts,
      diagnostics: mapper.getDiagnostics() }
  }

  function linked(list: [string, string, string?, string?][]) {
    const p = fromTemplates(list.map(([tuple, raw, desc]) => [tuple, raw, desc]))
    p.features = p.features.filter((f, i) => {
      const [tuple, raw, , plug] = list[i]
      const attrs = p.eplan_source!.part.function_templates[i]
      attrs.push(['pos', String(i + 1)])
      if (plug) attrs.push(['terminalNr', plug])
      if (!raw.trim()) return false
      f.pins = ((plug ? plug + '.' : '') + raw.trim()).split(/\s+/)
      Object.assign(f.properties, { sourceTemplateIndex: String(i), sourceDefinition: tuple, sourcePosition: String(i + 1) })
      return true
    })
    p.features.forEach((f, i) => { f.index = i })
    return p
  }

  function multiline(p: Part, variant_id: number, data: [string, string, string, string?, string?, string?][]) {
    const ema_functions: EmaFunction[] = data.map(([code, master, designation, plug = '', description = '', part_reference], i) =>
      ({ object: '17/' + i, definition: code.split('/') as EmaFunction['definition'], special: true, master,
        orientation: '0', plug, designation, description, part_reference }))
    p.variants = [{ variant_id, function_type: 1, description: '', symbol: symbol10x20(), ema_functions }]
    return ema_functions
  }

  it('可变 PLC 点按主视图保留重复槽，卡电源和电源分别保留源 PE 定义和 FE 信号', () => {
    const p = linked([
      ['300/99/0', '6\n6', 'DI_COM\nDI_COM', 'X8'], ['300/99/0', '9', '+24 V OUT', 'X1'],
      ['300/2/4', '3', 'FE', 'X1'], ['300/3/4', '2', 'FE', 'X80'],
    ])
    multiline(p, 8, [['300/2/4', '13', '3', 'X1', 'FE'], ['300/3/4', '13', '2', 'X80', 'FE']])
    const power = p.variants![0]
    const objects = multiline(p, 0, [['300/99/0', '43', '6;6', 'X8', 'DI_COM;DI_COM'],
      ['300/99/0', '13', '9', 'X1', '+24 V OUT']])
    p.variants!.push(power)
    const { rows, ext, ads, facts, diagnostics } = convert(p, false)
    expect(rows).toMatchObject([
      { featureDefinition: 'PLC 连接点，常规，可变', linkPointIndex: 'X8.6 X8.6', plugLocationAuto: 'X8' },
      { featureDefinition: 'PLC 连接点，常规，可变', linkPointDesc: '+24 V OUT' },
      { featureDefinition: 'PLC 连接点, PLC卡电源(PE)', linkPointDesc: 'FE', plugLocationAuto: 'X1' },
      { featureDefinition: 'PLC 连接点, PLC电源(PE)', linkPointDesc: 'FE', plugLocationAuto: 'X80' },
    ])
    expect(ext.approximateRowIds).toBeUndefined()
    expect(ext.signalConflictRowIds).toEqual([3, 4])
    expect(ext.functionDetails).toEqual(['300/2/4', '300/3/4'].map((code, i) => ({
      rowId: 3 + i, templateIndex: 2 + i, code, kind: 'plcPower', declaredRole: 'PE', signal: 'FE',
      reviewRequired: true, multiline: { object: '17/' + i, variantId: 8 },
    })))
    const plain = convert(p, false, false)
    expect(plain.ext).toBeUndefined()
    expect(plain.rows[2].featureDesc).toContain('PE，信号 FE')
    expect(plain.rows[2].linkPointDesc).toBe('FE')
    expect(facts.signalConflictRowCount).toBe(2)
    expect(diagnostics.some(d => d.code === 'FEATURE_SIGNAL_CONFLICT')).toBe(true)
    for (const f of ads.resources.features) {
      expect([...catalog.withSymbol, ...catalog.nameOnly].filter(x => x.name === f.name))
        .toEqual([expect.objectContaining({ path: f.featurePath, leaf: true })])
    }
    objects[0].definition[2] = '1'
    objects[1].plug = 'X2'
    power.ema_functions![0].description = 'PE'
    power.ema_functions!.push({ ...power.ema_functions![1], object: '17/9' })
    const fallback = convert(p, false)
    expect(fallback.ext.approximateRowIds).toEqual([1, 2, 3, 4])
    expect(fallback.ext.signalConflictRowIds).toBeUndefined()
    expect(fallback.ext.functionDetails).toBeUndefined()
  })

  it('断开延时须源索引和触点对一致，核对系统库的符号与叶名', () => {
    const p = linked([['201/1/6', '37\n38'], ['202/1/6', '45\n46'], ['201/1/6', '27\n29'], ['201/1/6', '17\n18']])
    delete p.features[3].properties.sourceTemplateIndex
    const { rows, ext, ads } = convert(p, false)
    expect(rows).toHaveLength(3)
    expect(ext.approximateRowIds).toEqual([3])
    for (const [i, name, id] of [[0, 'SOV', 3536], [1, 'OOV', 3559]] as const) {
      const leaf = catalog.withSymbol.find(x => x.featureId === id)!
      expect(rows[i]).toMatchObject({ featureDefinition: leaf.name, symbolLibraryName: 'IEC_SYS_Symbol', symbolName: name })
      expect(rows[i].featureId).toBeUndefined()
      expect(ads.resources.features.find(f => f.name === leaf.name)?.featurePath).toEqual(leaf.path)
      expect(SYMBOL_NUMBER_ENTRIES.filter(s => s.symbolLibraryName === 'IEC_SYS_Symbol' && s.symbolName === name))
        .toEqual([expect.objectContaining({ featureId: id, featureName: leaf.name, symbolId: leaf.symbols[0].id })])
    }
  })

  it('双端 PE/N/SH 用符号加说明，无号电压源必须属于当前部件，关闭备注仍可读', () => {
    const p = linked([['700/99/1', ''], ['1302/2/2', 'PE\n'], ['1302/2/3', 'N/-'], ['1302/2/4', 'SH1\nSH1']])
    p.source_number = 'P.123'
    const objects = multiline(p, 0, [['700/99/1', '0', '', '', '', 'P.123'], ['1302/2/2', '22', 'PE;'],
      ['1302/2/3', '22', 'N/-;N/-'], ['1302/2/4', '22', 'SH1;SH1']])
    const { rows, ext, facts } = convert(p, false)
    expect(rows).toMatchObject([
      { symbolName: 'DCP2', featureDesc: 'PE 设备连接点,2 个连接点', linkPointIndex: 'PE' },
      { symbolName: 'DCP2', featureDesc: 'N 设备连接点,2 个连接点', linkPointIndex: 'N/-' },
      { symbolName: 'DCP2', featureDesc: 'SH 设备连接点,2 个连接点', linkPointIndex: 'SH1 SH1' },
      { symbolName: 'DC', featureDesc: '电压源,可变', isMainFunction: true, linkPointIndex: null },
    ])
    for (const r of rows) {
      expect(r.symbolLibraryName).toBe('SPECIAL')
      expect(r.featureDefinition).toBeUndefined()
    }
    expect(ext.describedRowIds).toEqual([1, 2, 3, 4])
    expect(ext.functionDetails).toEqual([
      ...['PE', 'N', 'SH'].map((role, i) => ({
        rowId: i + 1, templateIndex: i + 1, code: '1302/2/' + (i + 2), kind: 'devicePoint', role,
        connectionCount: 2, designations: [['PE', null], ['N/-'], ['SH1', 'SH1']][i],
        multiline: { object: '17/' + (i + 1), variantId: 0 },
      })),
      { rowId: 4, templateIndex: 0, code: '700/99/1', kind: 'voltageSource', connectionCount: 'variable',
        designations: [], multiline: { object: '17/0', variantId: 0 } },
    ])
    expect(facts).toMatchObject({ describedRowCount: 4, parsedTemplateCount: 4, mappedTemplateCount: 4 })
    expect(convert(p, false, false).rows).toEqual(rows)
    objects[0].part_reference = 'P.999'
    objects[1].designation = 'PE;PE'
    objects[2].master = '17'
    objects[3].definition[2] = '2'
    const fallback = convert(p, false)
    expect(fallback.rows).toHaveLength(3)
    expect(fallback.ext.approximateRowIds).toEqual([1, 2, 3])
    expect(fallback.ext.describedRowIds).toBeUndefined()
    expect(fallback.ext.functionDetails).toBeUndefined()
  })

  it('keeps the unique role on a material only with both drawn ends on the verified object', () => {
    const detail: EdzFunctionDetail = { rowId: 3, code: '1302/2/2', templateIndex: 2, kind: 'devicePoint',
      role: 'PE', connectionCount: 2, designations: ['PE', null], multiline: { object: '17/12', variantId: 0 } }
    const row: AdsMaterialFeatureItem = { id: 3, symbolLibraryName: 'SPECIAL', symbolName: 'DCP2',
      linkPointIndex: 'PE', featureDesc: 'PE 设备连接点,2 个连接点' }
    const window = (object: string, label: string) => ({ type: 'A', name: 'A', representationType: 'Multi-line' as const,
      content: JSON.stringify({ extra: { edzGraphic: { bindings: [{ object, graphId: 'x' }] } },
        graphs: [{ id: 'x', type: 'symbol', symbolInfo: { symbolLibraryName: 'SPECIAL', symbolName: 'DCP2' },
          attributeRecord: { 3003: label } }] }) })
    const good = window('17/12', 'PE¶')
    for (const views of [[], [good, good], [window('17/13', 'PE¶')], [window('17/12', 'PE¶PE')]]) {
      expect(typedDevicePoint(detail, row, views)).toBeUndefined()
      expect(row.symbolName).toBe('DCP2')
      expect(detail.geometry).toBeUndefined()
    }
    expect(typedDevicePoint(detail, row, [good])?.featureId).toBe(3772)
    expect(row.featureDefinition).toBe('PE 设备连接点')
    expect(row.symbolName).toBeUndefined()
    expect(row.symbolLibraryName).toBeUndefined()
    expect(detail.geometry).toEqual({ graphId: 'x' })
  })

  it('真实插头含空格时保留整行，双端点号与第二个端子分别加插头', () => {
    const p = linked([
      ['1302/1/1', 'DC OK', '', 'OUT DC'], ['1302/1/2', 'PE', '', 'Input DC'],
      ['1302/2/1', '1.\n1', '', 'X3'], ['1302/2/1', '1.\n2', '', 'X3'],
      ['1302/2/1', '2.\n2'], ['1302/1/1', 'DC OK', '', 'X3'],
    ])
    delete p.features[5].properties.sourceTemplateIndex
    const { rows, ext } = convert(p)
    expect(rows).toHaveLength(3)
    expect(rows).toMatchObject([
      { linkPointIndex: 'OUT DC.DC OK', plugLocationAuto: 'OUT DC', featureDefinition: '设备连接点，常规' },
      { linkPointIndex: 'Input DC.PE', plugLocationAuto: 'Input DC', featureDefinition: 'PE 设备连接点' },
      { linkPointIndex: 'X3.1. X3.1', plugLocationAuto: 'X3', symbolName: 'DCP2' },
    ])
    expect(ext.templateRows.map((r: { templateIndex: number }) => r.templateIndex)).toEqual([0, 1, 2])
  })

  it('双端按符号查找，两个槽分别带插头，空尾槽不补号，跨行引用从源索引定位', () => {
    const p = linked([
      ['1303/1/1', ''], ['1302/2/1', 'STO+\nSTO+', '', 'X6'], ['1302/2/1', '13\n'],
      ['1302/2/1', ''], ['1302/2/1', 'L1\nL2'],
    ])
    const { rows, ext, facts } = convert(p)
    expect(rows).toHaveLength(4)
    expect(rows).toMatchObject([
      { symbolName: 'DCP2', plugLocationAuto: 'X6', linkPointIndex: 'X6.STO+ X6.STO+' },
      { symbolName: 'DCP2', linkPointIndex: '13' },
      { symbolName: 'DC', linkPointIndex: null, isMainFunction: true },
      { symbolName: 'DCP2', linkPointIndex: null, isMainFunction: false },
    ])
    for (const row of rows) {
      expect(row.featureDefinition).toBeUndefined()
      expect(row.symbolLibraryName).toEqual('SPECIAL')
    }
    expect(ext.templateRows).toEqual([1, 2, 0, 3].map((templateIndex, i) => ({ templateIndex, rowId: i + 1 })))
    expect(ext.approximateRowIds).toBeUndefined()
    expect(facts).toMatchObject({ sourceTemplateCount: 5, parsedTemplateCount: 5, mappedTemplateCount: 4 })
    for (const [symbolName, featureId] of [['DC', 3413], ['PLCC', 3486], ['DCP2', 3421]]) {
      expect(SYMBOL_NUMBER_ENTRIES.filter(s => s.symbolLibraryName === 'SPECIAL' && s.symbolName === symbolName))
        .toEqual([expect.objectContaining({ featureId })])
    }
  })

  function cable(size = '0,75', colors = ['GNYE', 'BU', 'BN']) {
    const p = linked([['400/1/1', ''], ...colors.map(c => ['4/1/4', c, '', size] as [string, string, string, string])])
    const source = p.eplan_source!
    source.variant = {
      attributes: [['P_ARTICLE_VARIANT', '1'], ['P_ARTICLE_CABLEWIRECOUNT', String(colors.length)],
        ['P_ARTICLE_WIRECROSSSECTION_UNIT', size ? '1' : '0']],
      function_templates: source.part.function_templates,
    }
    source.part.function_templates = []
    if (size) source.variant.attributes.push(['P_ARTICLE_CABLEWIRECROSSSECTION', size],
      ['P_ARTICLE_CABLEDESIGNATION', `??_??@{{PVC ${colors.length}G${size}mm²}};`])
    return p
  }

  it.each(['0,5', '0,75'])('maps %s mm² cores as ordered cable fields without pins or a bound macro', size => {
    const p = cable(size)
    const source = p.eplan_source!.variant!
    source.function_templates[1].push(['characteristics', '3'])
    const { ads, rows, ext, facts } = convert(p)
    expect(rows).toEqual([
      { id: 1, isMainFunction: true, linkPointIndex: null, featureDefinition: '电缆定义',
        symbolLibraryName: 'SPECIAL', symbolName: 'CABDL' },
      ...['GNYE', 'BU', 'BN'].map((cableColor, i) => ({
        id: i + 2, isMainFunction: false, linkPointIndex: null, featureDefinition: '芯线/导线',
        symbolLibraryName: 'SPECIAL', symbolName: 'CDP', cableColor, cabDiameter: size, cabUnit: 'mm²',
      })),
    ])
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(ads.resources.macros).toEqual([])
    expect(ext.templateRows).toEqual([0, 1, 2, 3].map(templateIndex => ({ templateIndex, rowId: templateIndex + 1 })))
    expect(ext.eplanSource.variant.function_templates).toEqual(source.function_templates)
    expect(ext.approximateRowIds).toBeUndefined()
    expect(facts).toMatchObject({ sourceTemplateCount: 4, parsedTemplateCount: 4, mappedTemplateCount: 4 })
    expect(ads.resources.features).toHaveLength(2)
    for (const f of ads.resources.features) {
      const [target] = SYMBOL_NUMBER_ENTRIES.filter(t => t.symbolLibraryName === 'SPECIAL' && t.featureName === f.name)
      expect(target.symbolName).toBe(f.name === '电缆定义' ? 'CABDL' : 'CDP')
      expect([...catalog.nameOnly, ...catalog.withSymbol].filter(t => t.name === f.name))
        .toEqual([expect.objectContaining({ featureId: target.featureId, path: f.featurePath, leaf: true })])
    }
    const plain = convert(p, false, false)
    expect(plain.ext).toBeUndefined()
    expect(JSON.parse(unpackAds(packAds(plain.ads)).materials[0].otherAttributes!).features).toEqual(rows)
  })

  it('keeps an unsized cable unsized and respects the main-function flag', () => {
    const p = cable('', ['BK', 'BU', 'GNYE'])
    p.eplan_source!.variant!.function_templates[0].push(['notallowedasmainfunction', '1'])
    const { rows } = convert(p)
    expect(rows.map((r: { cableColor?: string }) => r.cableColor)).toEqual([undefined, 'BK', 'BU', 'GNYE'])
    for (const row of rows) {
      expect(row.isMainFunction).toBe(false)
      expect(row.linkPointIndex).toBeNull()
      for (const key of ['cabDiameter', 'cabUnit', 'plugLocationAuto', 'potentialType']) expect(row).not.toHaveProperty(key)
    }
  })

  it('rejects incomplete or contradictory cable evidence without inferring contacts from the name', () => {
    for (const fault of ['count', 'size', 'unit', 'label', 'stale', 'position', 'missing', 'header', 'core']) {
      const p = cable()
      p.name = 'Contactor 1NO'
      const v = p.eplan_source!.variant!
      const templates = v.function_templates
      if (fault === 'count') v.attributes[1][1] = '4'
      if (fault === 'size') v.attributes[3][1] = '0,5'
      if (fault === 'unit') v.attributes[2][1] = '2'
      if (fault === 'label') v.attributes[4][1] = 'PVC 3G0,5mm²'
      if (fault === 'stale') p.features[1].properties.sourceTemplateIndex = '1'
      if (fault === 'position') templates[3].find(([key]) => key === 'pos')![1] = '2'
      if (fault === 'missing') p.features.pop()
      if (fault === 'header') templates[0].push(['terminalNr', 'X1'])
      if (fault === 'core') p.features[2].pins = ['0,75.BK']
      const { rows, diagnostics } = convert(p)
      expect(rows, fault).toEqual([])
      expect(diagnostics.some(d => d.code === 'FEATURE_UNMAPPED')).toBe(true)
    }
  })

  it('430/1/1 使用天线符号并保留部件编号，图形中的 1a 不覆盖部件中的 1', () => {
    const p = linked([['430/1/1', '1', 'WLAN 1'], ['430/1/1', '2b', 'WLAN 2.2']])
    multiline(p, 0, [['430/1/1', '1573', '1a;', '', 'WLAN 1.1;']])[0].special = false
    expect(SYMBOL_NUMBER_ENTRIES.filter(s => s.symbolName === 'ANT' && s.symbolLibraryName === 'IEC_SYS_Symbol'))
      .toEqual([expect.objectContaining({ featureId: 3760, featureName: '天线' })])
    const { ads, rows, ext } = convert(p)
    expect(rows).toEqual(['1', '2b'].map((pin, i) => ({ id: i + 1, isMainFunction: false,
      linkPointIndex: pin, linkPointDesc: i ? 'WLAN 2.2' : 'WLAN 1', symbolLibraryName: 'IEC_SYS_Symbol', symbolName: 'ANT' })))
    expect(ext.templateRows).toEqual([{ templateIndex: 0, rowId: 1 }, { templateIndex: 1, rowId: 2 }])
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(convert(p, false, false).rows).toEqual(rows)
    p.features[0].properties.sourceDefinition = '300/4/5'
    p.features[1].pins = ['2a']
    expect(convert(p).rows).toEqual([])
    expect(convert(linked([['430/1/1', '1\n2', 'WLAN 1'], ['430/1/1', '2', 'PE']])).rows).toEqual([])
  })

  it('maps local transfer slots to exported pin IDs after filtering and rejects partial evidence', () => {
    const p = linked([['1302/99/1', '+1\n+2']])
    const [o] = multiline(p, 0, [['1302/99/1', '512', '+1;+2', '', ';']])
    const v = p.variants![0]
    o.library = 'SPECIAL'
    o.logic = { attributes: [], rows: [[['A161','2'],['A163','1']], [['A161','1'],['A163','2']]] }
    v.transfers = [1, 2].map(slot => ({ object: o.object, slot, target: String(3-slot),
      label: '+' + slot, status: 'device transfer behavior not verified' }))
    v.symbol.pins = [
      { pos:{x:0,y:0}, label:'internal', internal:true },
      { pos:{x:1,y:2}, label:'N' },
      { pos:{x:8,y:1}, label:'+2', source_object:o.object, source_slot:2 },
      { pos:{x:4,y:1}, label:'+1', source_object:o.object, source_slot:1 },
    ]
    const { ads, ext } = convert(p)
    // No placed DCP group in this fixture, so the row still needs review.
    expect(ext.describedRowIds).toEqual([1])
    const resource = ads.resources.symbols[0].variants[0]
    const content = JSON.parse(resource.content!)
    expect(content.pins.map((pin: {transfer?: string[]}) => pin.transfer)).toEqual([undefined,['3'],['2']])
    for (const bad of [['1','1'], ['2'], ['4']]) {
      content.pins[1].transfer = bad
      resource.content = JSON.stringify(content)
      expect(validateAds(ads).valid).toBe(false)
    }
    const read = () => JSON.parse(convert(p).ads.resources.symbols[0].variants[0].content!).pins
    for (const ref of ['2', '3', '1,1', 'N']) {
      o.logic.rows[0][1][1] = ref
      expect(read().every((pin: {transfer?: string[]}) => !pin.transfer)).toBe(true)
    }
    o.logic.rows[0][1][1] = '1'
    v.transfers[0].status = 'unmapped endpoint'
    expect(read()[1].transfer).toBeUndefined()
  })

  it('maps only an explicitly identified chassis with both panel owners and all electrical groups', () => {
    const p = fromTemplates([['801/99/1','']])
    p.type_number = 'R1'
    p.source_number = 'TEST.R1'
    p.eplan_source!.part.attributes = [['P_ARTICLE_TYPENR','R1'],['P_ARTICLE_PARTNR','TEST.R1'],
      ['P_ARTICLE_DESCR1','en_US@Housing R1;de_DE@Gehäuse R1;'],['P_ARTICLE_NOTE','en_US@R1 chassis for inserts']]
    multiline(p,0,[['801/99/1','0','']])
    const v = p.variants![0]
    v.macro_source = {path:'r1.ema'}
    const owner: EmaFunction = {...v.ema_functions![0],definition:['8','1','1'],part_reference:p.source_number}
    for (const id of [0,1]) p.variants!.push({...v,function_type:6,variant_id:id,
      ema_view:{layout_objects:[{...owner}]}})
    const frame = {id:'f',type:'symbol',fields:{mainFunction:true,markLetter:'A'},
      symbolInfo:{symbolName:'DC',symbolLibraryName:'SPECIAL'}}
    const pins = Array.from({length:12},(_,i) => ({id:'p'+i,type:'symbol',boxGraph:'f',
      symbolInfo:{symbolName:'DCP',symbolLibraryName:'SPECIAL'}}))
    const groups = ['L','N','PE'].map((id,i) => ({id,type:'group',children:pins.slice(i*4,i*4+4).map(g=>g.id)}))
    const rows: AdsMaterialFeatureItem[] = groups.map(({id},i) => ({id:i+1,isMainFunction:false,
      linkPointIndex:null,linkPointDesc:Array(4).fill(id).join('\n')}))
    const details: EdzFunctionDetail[] = groups.map(({id},i) => ({kind:'variableDevicePoint',code:'1302/99/1',
      rowId:i+1,templateIndex:i+1,connectionCount:4,designations:[],multiline:{variantId:0,object:'17/'+(i+1)},
      geometry:{graphId:id,pins:[1,2,3,4].map(n=>n+i*4)}}))
    const resolve = () => typedVariable({kind:'deviceBox',code:'801/99/1',rowId:4,templateIndex:0,
      connectionCount:'variable',designations:[],multiline:{variantId:0,object:'17/0'}},
      {id:4,isMainFunction:true,symbolName:'DC',symbolLibraryName:'SPECIAL',linkPointIndex:null},
      [{name:'A',type:'A',representationType:'Multi-line',content:JSON.stringify({
        graphs:[frame,...groups,...pins],extra:{edzGraphic:{bindings:[{object:'17/0',graphId:'f',role:'frame'}]}}
      })}],new Map(),{part:p,rows,details,panels:['A','B'].map(type=>({name:type,type}))})
    const target = resolve()!
    expect([...catalog.withSymbol,...catalog.nameOnly].filter(f => f.name === target.featureDefinition))
      .toEqual([expect.objectContaining({featureId:3621,leaf:true,path:target.featurePath})])
    pins[0].boxGraph = 'other'
    expect(resolve()).toBeUndefined()
    pins[0].boxGraph = 'f'
    const b = p.variants![2].ema_view!.layout_objects![0]
    b.part_reference = 'TEST.R2'
    expect(resolve()).toBeUndefined()
    b.part_reference = p.source_number
    p.eplan_source!.part.attributes.pop()
    expect(resolve()).toBeUndefined()
  })

  it('requires the owner frame, mark and a real DC member before selecting the voltage source category', () => {
    const row = { id:1, isMainFunction:true, symbolName:'DC', symbolLibraryName:'SPECIAL',
      featureDesc:'电压源,可变', linkPointIndex:null }
    const detail = { kind:'voltageSource', code:'700/99/1', rowId:1, templateIndex:0,
      connectionCount:'variable', designations:[], multiline:{variantId:0,object:'17/1'} } as const
    const frame = { id:'f', type:'symbol', fields:{mainFunction:true, markLetter:'G'},
      symbolInfo:{symbolName:'DC', symbolLibraryName:'SPECIAL'} }
    const member = { id:'p', type:'symbol', boxGraph:'f', symbolInfo:{symbolName:'DCP',symbolLibraryName:'SPECIAL'} }
    const resolve = () => typedVariable({ ...detail, designations:[] }, row,
      [{ name:'A', type:'A', representationType:'Multi-line', content: JSON.stringify({
        graphs:[frame, member], extra:{ edzGraphic:{ bindings:[{object:'17/1',graphId:'f',role:'frame'}] } },
      }) }], new Map())
    member.boxGraph = 'x'
    expect(resolve()).toBeUndefined()
    member.boxGraph = 'f'
    frame.fields.markLetter = 'A'
    expect(resolve()).toBeUndefined()
    frame.fields.markLetter = 'G'
    const target = resolve()!
    expect([...catalog.withSymbol, ...catalog.nameOnly].filter(f => f.name === target.featureDefinition))
      .toEqual([expect.objectContaining({featureId:3298, leaf:false, path:target.featurePath})])
    expect(row).toMatchObject({ featureDefinition:'电压源', isMainFunction:true })
    expect(row.symbolName).toBeUndefined()
  })

  it('copies FE to the exact measured pin while retaining the conflicting PE declaration', () => {
    const p = linked([['300/2/4','3','FE','X10']])
    const [o] = multiline(p, 1, [['300/2/4','13','3','X10','FE']])
    o.library = 'SPECIAL'
    o.placement = {x:32,y:4}
    const pins = p.variants![0].symbol.pins = [{ label:'X10.3', pos:{x:32,y:0} }]
    const { ads, ext } = convert(p)
    expect(ext.signalConflictRowIds).toEqual([1])
    const resource = ads.resources.symbols[0].variants[0]
    expect(JSON.parse(resource.content!).pins[0].desc).toBe('FE')
    expect(JSON.parse(resource.shapes!).shapes.at(-1)).toMatchObject({index:'X10.3',desc:'FE'})
    pins[0].pos.y = 1
    expect(JSON.parse(convert(p).ads.resources.symbols[0].variants[0].content!).pins[0].desc).toBe('X10.3')
  })

  it('1302/99/1 保留一个功能的两个或四个有序引脚，按主视图核对全部代号和信号', () => {
    const p = linked([
      ['1302/99/1', '+1\n+2'], ['1302/99/1', '1\n1.1', 'L\nL'],
      ['1302/99/1', '3\n3.1\n3.2\n3.3', 'PE\nPE\nPE\nPE'],
    ])
    const obj = multiline(p, 0, [['1302/99/1', '512', '+1;+2', '', ';'],
      ['1302/99/1', '427', '1;1.1', '', 'L;L'], ['1302/99/1', '529', '3;3.1;3.2;3.3', '', 'PE;PE;PE;PE']])
    p.variants!.push({ ...p.variants![0], variant_id: 1 })
    const { rows, ext, ads } = convert(p)
    expect(rows).toHaveLength(3)
    expect(rows[0]).toMatchObject({ symbolName: 'DCP2', symbolLibraryName: 'SPECIAL', linkPointIndex: '+1 +2',
      featureDesc: '设备连接点，可变（2 个连接点）', isMainFunction: false })
    expect(rows[1]).toMatchObject({ symbolName: 'DCP2', linkPointIndex: '1 1.1', linkPointDesc: 'L\nL' })
    expect(rows[2]).toEqual({ id: 3, isMainFunction: false, featureDefinition: '设备连接点，常规',
      featureDesc: '设备连接点，可变（4 个连接点）', linkPointIndex: '3 3.1 3.2 3.3', linkPointDesc: 'PE\nPE\nPE\nPE' })
    expect(ext.describedRowIds).toEqual([1, 2, 3])
    expect(ext.functionDetails[2]).toEqual({ kind: 'variableDevicePoint', templateIndex: 2, rowId: 3, code: '1302/99/1',
      connectionCount: 4, designations: ['3', '3.1', '3.2', '3.3'], multiline: { variantId: 0, object: '17/2' } })
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(convert(p, false, false).rows).toEqual(rows)
    obj.push({ ...obj[0], object: '17/4' })
    obj[1].description = 'L;N'
    obj[2].designation = '3;3.1;3.3;3.2'
    expect(convert(p).rows).toEqual([])
  })

  it('700/99/1 与 801/99/1 核对设备归属，空槽分隔符不能变成引脚', () => {
    for (const code of ['700/99/1', '801/99/1']) {
      const p = linked([[code, '']])
      p.source_number = 'P.1'
      const [box] = multiline(p, 0, [[code, '0', ';;;', '', ';;;', 'P.1']])
      const { rows, ext } = convert(p)
      expect(rows).toEqual([{ id: 1, isMainFunction: true, linkPointIndex: null, symbolLibraryName: 'SPECIAL',
        symbolName: 'DC', featureDesc: code === '700/99/1' ? '电压源,可变' : '设备盒（源定义 801/99/1）' }])
      expect(ext.describedRowIds).toEqual([1])
      box.part_reference = 'P.2'
      expect(convert(p).rows).toEqual([])
      box.part_reference = 'P.1'
      box.designation = ';1;'
      expect(convert(p).rows).toEqual([])
    }
  })

  it('区分空插头、范围、PE 设备端子、PE 卡电源与正极，缺失证据不提升精度', () => {
    const p = linked([
      ['300/99/0', '', '', 'GPS'], ['300/99/0', '1-2', 'OPT_ENET 1', 'X100'],
      ['1302/1/2', '5', 'PE', 'X3'], ['300/2/4', '3', 'PE', 'X1'], ['300/2/5', '1', '24V_P1', 'X1'],
    ])
    multiline(p, 0, [['300/99/0', '385', '', 'GPS'], ['300/99/0', '23', '1-2;', 'X100', 'OPT_ENET 1;'],
      ['1302/1/2', '408', '5', 'X3', 'PE'], ['300/2/4', '34', '3', 'X1', 'PE']])
    const { rows, ext } = convert(p)
    expect(rows).toHaveLength(5)
    expect(rows[0]).toMatchObject({ linkPointIndex: 'X100.1-2', featureDefinition: 'PLC 连接点，常规，可变' })
    expect(rows[1]).toMatchObject({ linkPointIndex: 'X3.5', plugLocationAuto: 'X3', featureDefinition: 'PE 设备连接点' })
    expect(rows[2]).toMatchObject({ linkPointIndex: 'X1.3', plugLocationAuto: 'X1', featureDefinition: 'PLC 连接点, PLC卡电源(PE)' })
    expect(rows[3]).toMatchObject({ linkPointIndex: 'X1.1', linkPointDesc: '24V_P1', featureDefinition: 'PLC 连接点, PLC卡电源(+)' })
    expect(rows[4]).toEqual({ id: 5, isMainFunction: false, featureDefinition: 'PLC 连接点，常规，可变',
      linkPointIndex: null, plugLocationAuto: 'GPS' })
    expect(ext.approximateRowIds).toBeUndefined()
    p.variants = []
    expect(convert(p).ext.approximateRowIds).toEqual([1, 2])
  })

  it('300 电源按卡电源和电源分组，保留回路后缀、未接和继电器信号', () => {
    const p = linked([
      ['300/2/7', '2', '0V'], ['300/2/7', '2-', '0V_P1', 'X1'], ['300/2/7', '1b', '0 V', 'X1'],
      ['300/2/1', '3', 'R1_in', 'X1'], ['300/2/1', '4', 'R1_out', 'X1'],
      ['300/2/1', '2', 'n.c.', 'X2'], ['300/3/7', '4', '0V GND', 'X2'],
      ['300/1/2', '1', 'DI+', 'X3'], ['300/3/7', '2', 'DI-', 'X3'],
    ])
    p.eplan_source!.part.function_templates[3].push(['idx1', 'n.c.'])
    multiline(p, 0, [['300/2/7', '34', '2-', 'X1', '0V_P1']])
    const { ads, rows, ext } = convert(p)
    const card = 'PLC 连接点, PLC卡电源(-)'
    const other = 'PLC 连接点, PLC卡电源(未定义)'
    const supply = 'PLC 连接点, PLC电源(-)'
    for (const [name, featureId] of [[card, 3939], [other, 3492], [supply, 3951]] as const) {
      const path = ads.resources.features.find(f => f.name === name)!.featurePath
      expect([...catalog.withSymbol, ...catalog.nameOnly].filter(f => f.name === name))
        .toEqual([expect.objectContaining({ featureId, path, leaf: true })])
    }
    expect(rows).toEqual([
      [card, '2', '0V'], [card, 'X1.2-', '0V_P1'], [card, 'X1.1b', '0 V'],
      [other, 'X1.3', 'R1_in'], [other, 'X1.4', 'R1_out'], [other, 'X2.2', 'n.c.'],
      [supply, 'X2.4', '0V GND'], ['PLC 连接点, 数字输入', 'X3.1', 'DI+'], [supply, 'X3.2', 'DI-'],
    ].map(([featureDefinition, linkPointIndex, linkPointDesc], i) => ({
      id: i + 1, isMainFunction: false, featureDefinition, linkPointIndex, linkPointDesc,
      plugLocationAuto: featureDefinition !== 'PLC 连接点, 数字输入' && linkPointIndex.includes('.')
        ? linkPointIndex.split('.')[0] : undefined,
    })))
    expect(ext.templateRows).toEqual(rows.map((_: unknown, i: number) => ({ templateIndex: i, rowId: i + 1 })))
    expect(ext.approximateRowIds).toBeUndefined()
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(convert(p, false, false).rows).toEqual(rows)
  })

  it('limits an explicit mode to its verified pair and keeps the source ratings', () => {
    const p = linked([['300/2/7','2','N/-','X2'], ['300/2/5','1','L/+','X2'],
      ['300/2/5','1','L/+','X1'], ['300/2/7','2','N/-','X1']])
    multiline(p, 3, [['300/2/5','34','1','X2','L/+'], ['300/2/7','34','2','X2','N/-'],
      ['300/2/5','34','1','X1','L/+'], ['300/2/7','34','2','X1','N/-']])
    const ac = { materialNo:p.part_number, plug:'X2', mode:'AC' as const }
    const run = (...dualSupplyModes: {materialNo:string; plug:string; mode:'AC'|'DC'}[]) => {
      const mapper = new AdsMapper({dualSupplyModes, emitMacros:false})
      const ads = unpackAds(packAds(mapper.mapToAds(pkg({parts:[p]}))))
      expect(validateAds(ads).errors).toEqual([])
      const other = JSON.parse(ads.materials[0].otherAttributes!)
      const warnings = mapper.getDiagnostics().filter(d => d.code === 'FEATURE_APPROX')
      expect(warnings).toHaveLength(other.edzImport.approximateRowIds?.length ?? 0)
      return other
    }
    const one = run(ac)
    expect(one.edzImport.approximateRowIds).toEqual([3,4])
    expect(one.edzImport.supplyPairs.find((r:{plug:string}) => r.plug === 'X2').selectedMode).toBe('AC')
    const both = run(ac, {...ac, plug:'X1', mode:'DC'})
    expect(both.edzImport.approximateRowIds).toBeUndefined()
    expect(both.features.map((r:AdsMaterialFeatureItem) => r.linkPointDesc)).toEqual(['N/-','L/+','L/+','N/-'])
    expect(both.features.map((r:AdsMaterialFeatureItem) => r.featureDefinition))
      .toEqual(['N','L','+','-'].map(s => `PLC 连接点, PLC卡电源(${s})`))
    expect(() => run(ac, {...ac,mode:'DC'})).toThrow(/ambiguous/)
    expect(() => run({...ac,materialNo:'other'})).toThrow(/ambiguous/)
    expect(() => run({...ac,plug:'X3'})).toThrow(/No verified/)
    p.variants![0].ema_functions!.shift()
    expect(() => run(ac)).toThrow(/No verified/)
  })

  it('rejects ambiguous, mismatched or already annotated power placements', () => {
    const graph = {id:'p', type:'symbol', symbolInfo:{symbolName:'PLCCP', symbolLibraryName:'SPECIAL'},
      param:{plugLocationAuto:'X2'}, attributeRecord:{3003:'1',3004:'FE',3301:'X2',3316:'X2'}}
    const row = {id:1,isMainFunction:false, linkPointIndex:'X2.1',linkPointDesc:'FE',plugLocationAuto:'X2',
      featureDefinition:'PLC 连接点, PLC卡电源(PE)',featureDesc:'PE / FE'}
    const view = {name:'C',type:'C',representationType:'Multi-line' as const,content:''}
    const check = () => markPowerContact([view], row, 2, '17/1')
    view.content = JSON.stringify({graphs:[graph,{...graph,id:'q'}]})
    expect(check()).toBeUndefined()
    view.content = JSON.stringify({graphs:[graph]})
    expect(markPowerContact([view], {...row,linkPointIndex:'X2.2'}, 2, '17/1')).toBeUndefined()
    expect(check()).toBe('p')
    expect(JSON.parse(view.content).graphs[0]).toMatchObject({attributeRecord:{3007:'PE / FE',3004:'FE'}})
    expect(check()).toBeUndefined()
  })

  it('pairs dual-rated supplies by plug and variant even in reverse source order', () => {
    const p = linked([['300/2/7', '2', 'N/-', 'X2'], ['300/2/5', '1', 'L/+', 'X2']])
    const objects = multiline(p, 3, [['300/2/5','34','1','X2','L/+'], ['300/2/7','34','2','X2','N/-']])
    const { rows, ext } = convert(p, false)
    expect(ext.supplyPairs).toEqual([{ plug: 'X2', variantId: 3, points: [
      { object: '17/0', rowId: 2, templateIndex: 1, ac: 'L', dc: '+' },
      { object: '17/1', rowId: 1, templateIndex: 0, ac: 'N', dc: '-' },
    ] }])
    expect(ext.approximateRowIds).toEqual([1, 2])
    for (const row of rows) expect(row.featureDesc).toContain('X2.1 / X2.2（AC L/N，DC +/-）')
    expect(convert(p, false, false).rows).toEqual(rows)
    p.variants!.push({ ...p.variants![0], variant_id: 2, ema_functions: [objects.pop()!] })
    expect(convert(p, false).ext.supplyPairs).toBeUndefined()
  })

  it('同插头 L/N 可以确认中性线，L/+ 和 N/- 用未定义卡电源并保留复核提示', () => {
    const p = linked([
      ['300/2/5', '1', 'L', 'X1'], ['300/2/7', '2', 'N', 'X1'],
      ['300/2/5', '1', 'L/+', 'X2'], ['300/2/7', '2', 'N/-', 'X2'],
    ])
    const { rows, ext } = convert(p)
    expect(rows[1]).toMatchObject({ featureDefinition: 'PLC 连接点, PLC卡电源(N)', linkPointDesc: 'N' })
    expect(rows[2]).toMatchObject({ linkPointIndex: 'X2.1', linkPointDesc: 'L/+', plugLocationAuto: 'X2',
      featureDefinition: 'PLC 连接点, PLC卡电源(未定义)', featureDesc: '源信号 L/+，请核对相线或正极' })
    expect(rows[3]).toEqual({ id: 4, isMainFunction: false, plugLocationAuto: 'X2', linkPointIndex: 'X2.2',
      linkPointDesc: 'N/-', featureDefinition: 'PLC 连接点, PLC卡电源(未定义)', featureDesc: '源信号 N/-，请核对中性线或负极' })
    expect(ext.approximateRowIds).toEqual([3, 4])
    expect(convert(p, false, false).rows).toEqual(rows)
  })

  it('电源不跨插头配对，不猜测未知信号、重复引脚、多槽或源索引失配的模板', () => {
    const p = linked([
      ['300/2/5', '1', 'L', 'X1'], ['300/2/7', '2', 'N', 'X2'], ['300/3/7', '2', 'DI-', 'X1'],
      ['300/2/7', '3', 'PE'], ['300/2/1', '4', '24V'], ['300/2/7', '5\n6', '0V'],
      ['300/2/7', '7', '0V'], ['300/2/1', '7', 'n.c.'], ['300/2/7', '8', '0V'],
      ['300/3/7', '9', '0V GND'], ['300/2/1', '.', 'n.c.'], ['300/2/7', '10', '0V'],
    ])
    p.features[8].properties.sourceTemplateIndex = '7'
    p.features[9].properties.sourceDefinition = '300/2/7'
    p.features[11].pins = ['12']
    const { rows, diagnostics } = convert(p)
    expect(rows).toHaveLength(1)
    expect(rows[0].linkPointIndex).toBe('X1.1')
    expect(diagnostics.filter(d => d.code === 'FEATURE_UNMAPPED')).toHaveLength(11)
  })

  it('300/4/5 保留原始端口顺序，范围和串口信号不拆分，空代号不从图形补号', () => {
    const p = linked([
      ['301/1/1', ''], ['300/4/5', '1-8', 'Ethernet 1', 'X101'],
      ['300/4/5', '', 'USB', 'X4'], ['300/4/5', 'CTS/RTS/GND/RXD/TXD', 'RS232', 'X5'],
      ['300/4/5', '1-9', 'CH1', 'X6'], ['300/4/5', '', 'OPT_ENET 2', 'X102'],
    ])
    multiline(p, 0, [['300/4/5', '36', '1', 'X4', 'USB'], ['300/4/5', '36', '1-8', 'X101', 'Other']])
    const { ads, rows, ext, facts } = convert(p)
    const name = '网络电缆连接点/总线电缆连接点, 开关连接点'
    const leaf = ads.resources.features.find(f => f.name === name)!
    expect([...catalog.withSymbol, ...catalog.nameOnly].filter(f => f.name === name))
      .toEqual([expect.objectContaining({ featureId: 3956, path: leaf.featurePath, leaf: true })])
    expect(rows.slice(0, 5)).toEqual([
      ['X101', 'X101.1-8', 'Ethernet 1'], ['X4', null, 'USB'], ['X5', 'X5.CTS/RTS/GND/RXD/TXD', 'RS232'],
      ['X6', 'X6.1-9', 'CH1'], ['X102', null, 'OPT_ENET 2'],
    ].map(([plugLocationAuto, linkPointIndex, linkPointDesc], i) => ({
      id: i + 1, isMainFunction: false, featureDefinition: name, plugLocationAuto, linkPointIndex, linkPointDesc,
    })))
    expect(ext.templateRows).toEqual([1, 2, 3, 4, 5, 0].map((templateIndex, i) => ({ templateIndex, rowId: i + 1 })))
    expect(ext.approximateRowIds).toBeUndefined()
    expect(facts).toMatchObject({ sourceTemplateCount: 6, parsedTemplateCount: 6, mappedTemplateCount: 6 })
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    const plain = convert(p, false, false)
    expect(plain.ext).toBeUndefined()
    expect(plain.rows).toEqual(rows)
  })

  it('300/4/5 与常规网络点分开，只有插头的模板也能单独输出', () => {
    const p = linked([['300/4/5', '', 'USB', 'X4']])
    const { rows, facts } = convert(p)
    expect(rows).toEqual([{ id: 1, linkPointIndex: null, linkPointDesc: 'USB', plugLocationAuto: 'X4',
      featureDefinition: '网络电缆连接点/总线电缆连接点, 开关连接点', isMainFunction: false }])
    expect(facts).toMatchObject({ parsedTemplateCount: 1, mappedTemplateCount: 1 })
    const pair = linked([['300/4/5', '1', 'USB', 'X4'], ['300/4/1', '1', 'RxD', 'X2']])
    const mixed = convert(pair)
    expect(mixed.rows[0]).toEqual({ ...rows[0], linkPointIndex: 'X4.1' })
    expect(mixed.rows[1].featureDefinition).toBe('网络电缆连接点/总线电缆连接点, 常规')
    expect(mixed.ext.approximateRowIds).toEqual([2])
    expect(mixed.ads.materials[0].macroRefKey).toBeUndefined()
  })

  it('keeps the bus code on the correct row when a plug lacks a number', () => {
    const p = linked([['300/4/5', '', 'USB', 'X4'], ['300/4/1', '1', 'RxD', 'X2']])
    const t = p.eplan_source!.part.function_templates
    t[0].push(['plcbussystem', '4'])
    t[1].push(['plcbussystem', '0'], ['plcbusinterface', 'X1'])
    const { rows } = convert(p, false, false)
    expect(rows).toMatchObject([
      { plugLocationAuto: 'X4', linkPointIndex: null, linkPointDesc: 'USB', featureDesc: 'EPLAN bus system: 4' },
      { plugLocationAuto: 'X2', linkPointIndex: 'X2.1', linkPointDesc: 'RxD', featureDesc: 'Bus interface: X1' },
    ])
  })

  it('300/4/5 缺失插头、源索引不符、位置冲突或多槽时不推断开关连接点', () => {
    const p = linked([
      ['300/4/5', '1'], ['300/4/5', '1', 'USB', 'X4'], ['300/4/5', '1\n2', '', 'X5'],
      ['300/4/5', '1-8', '', 'X6'], ['300/4/5', '', 'CH2', 'X7'], ['300/4/5', '.', '', 'X8'],
    ])
    p.features[1].properties.sourceDefinition = '300/4/1'
    const duplicate = p.eplan_source!.part.function_templates[4].find(([k]) => k === 'pos')!
    duplicate[1] = '4'
    const { rows, diagnostics } = convert(p)
    expect(rows).toEqual([])
    expect(diagnostics.some(d => d.code === 'FEATURE_UNMAPPED')).toBe(true)
  })

  it('仅有插头或点号时不造端子号，禁用备注和宏也保留原生材料行', () => {
    const p = linked([
      ['301/1/1', ''], ['300/4/1', '', 'Ethernet', 'X150 P1'], ['300/4/1', '.', '', 'X2'],
      ['1302/1/1', '.', 'chassis', 'X3'], ['1302/2/1', '.', '', 'X4'], ['1302/1/1', '.'],
    ])
    const { rows, facts } = convert(p, false)
    expect(rows).toHaveLength(5)
    expect(rows).toMatchObject([
      { symbolName: 'PLCC', isMainFunction: true },
      { featureDefinition: '网络电缆连接点/总线电缆连接点, 常规', plugLocationAuto: 'X150 P1', linkPointDesc: 'Ethernet' },
      { featureDefinition: '网络电缆连接点/总线电缆连接点, 常规', plugLocationAuto: 'X2' },
      { featureDefinition: '设备连接点，常规', plugLocationAuto: 'X3', linkPointDesc: 'chassis' },
      { symbolName: 'DCP2', plugLocationAuto: 'X4' },
    ])
    for (const row of rows) expect(row.linkPointIndex).toBeNull()
    expect(facts.parsedTemplateCount).toBe(6)
    const { pkg: ads } = mapToAdsWithDiagnostics(pkg({ parts: [p] }), { emitExtensionRemark: false, emitMacros: false })
    const other = JSON.parse(unpackAds(packAds(ads)).materials[0].otherAttributes!)
    expect(other.edzImport).toBeUndefined()
    expect(other.features).toEqual(rows)
  })

  it('核对物理总线端子和电源描述，FE 不猜 PE，双端保护类型及未知 PLC 子型保留近似标记', () => {
    const p = linked([
      ['300/4/1', '1', 'RxD', 'X1'], ['300/4/1', '2', 'TxD', 'X1'],
      ['300/2/2', '3', 'L1'], ['300/2/3', '4', 'N'], ['300/3/2', '5', '1L'],
      ['300/3/4', '6', 'FE'], ['300/2/3', '7', 'PE'], ['300/99/0', '6\n6', 'DI_COM\nDI_COM', 'X8'],
      ['1302/2/4', 'SH1\nSH1'], ['1302/2/2', 'PE´'], ['1302/2/3', 'N/-'], ['1302/2/2', 'FE'],
    ])
    p.connection_points = [{ pin: 'X1.1', pos: [0, 0, 0], exit: 'up' }]
    const { ads, rows, ext } = convert(p)
    expect(rows).toHaveLength(11)
    expect(rows[0]).toMatchObject({ linkPointIndex: 'X1.1', plugLocationAuto: 'X1' })
    expect(rows.slice(2, 8)).toMatchObject([
      { featureDefinition: 'PLC 连接点, PLC卡电源(L)' }, { featureDefinition: 'PLC 连接点, PLC卡电源(N)' },
      { featureDefinition: 'PLC 连接点, PLC电源(L)' }, { featureDefinition: 'PLC 连接点, PLC电源(未定义)', linkPointDesc: 'FE' },
      { featureDefinition: 'PLC 连接点, PLC卡电源(未定义)' },
      { featureDefinition: 'PLC 连接点，常规，2个连接点', linkPointIndex: 'X8.6 X8.6', linkPointDesc: 'DI_COM\nDI_COM' },
    ])
    expect(ext.approximateRowIds).toEqual([2, 6, 7, 8, 9, 10, 11])
    const leaves = [...catalog.withSymbol, ...catalog.nameOnly]
    for (const feature of ads.resources.features) {
      expect(leaves.filter(x => x.name === feature.name)).toEqual([
        expect.objectContaining({ path: feature.featurePath, leaf: true }),
      ])
    }
  })

  it('优先变体，拒绝重复位置、过期索引和未知的无号定义', () => {
    const p = linked([['301/1/1', ''], ['300/4/1', '', '', 'P1'], ['1302/2/1', '13\n13'], ['300/99/0', '']])
    const src = p.eplan_source!
    src.variant = src.part
    src.part = linked([['1303/1/1', '']]).eplan_source!.part
    src.variant.function_templates[0].push(['notallowedasmainfunction', '1'])
    expect(convert(p).rows[1]).toMatchObject({ symbolName: 'PLCC', isMainFunction: false })
    src.variant.function_templates[1].find(a => a[0] === 'pos')![1] = '1'
    p.features[0].properties.sourceTemplateIndex = '1'
    const { rows, ext } = convert(p)
    expect(rows).toHaveLength(1)
    expect(rows[0].symbolName).toBeUndefined()
    expect(ext.approximateRowIds).toEqual([1])
    expect(ext.templateRows).toBeUndefined()
  })

  it('PLC 输入输出、电源、总线、特殊触点使用全树唯一的叶子，保留信号并标注近似行', () => {
    const p = fromTemplates([
      ['300/1/1', '1'], ['300/1/2', '2', 'DI 2'], ['300/1/3', '3'], ['300/1/4', '4'],
      ['300/1/5', '5'], ['300/1/6', '6'], ['300/2/4', '7', 'FE'], ['300/2/5', '8', 'L+'],
      ['300/2/6', '9', 'M'], ['300/3/5', '10', '1L+'], ['300/3/6', '11', '2M'],
      ['300/4/1', '12', 'RxD'], ['300/99/0', '13', 'GND'], ['201/1/6', '37\n38'],
      ['202/1/6', '45\n46'], ['1302/1/3', 'N'],
    ])
    const { ads, rows, ext } = convert(p)
    const leaves = [...catalog.withSymbol, ...catalog.nameOnly]
    expect(ads.resources.features).toHaveLength(15)
    for (const feature of ads.resources.features) {
      expect(leaves.filter(x => x.name === feature.name)).toEqual([
        expect.objectContaining({ path: feature.featurePath, leaf: true }),
      ])
    }
    expect(rows[1]).toMatchObject({ linkPointDesc: 'DI 2', featureDefinition: 'PLC 连接点, 数字输入' })
    expect(rows[6].featureDefinition).not.toContain('PE')
    expect(rows[11].linkPointDesc).toBe('RxD')
    expect(ext.approximateRowIds).toEqual([7, 12, 13, 14, 15])
    expect(ads.materials[0].macroRefKey).toBeUndefined()
  })

  it('双连接点仅接受明确槽位或物理端子佐证，空槽和占位符不造号', () => {
    const p = fromTemplates([
      ['1302/2/1', '+\n+'], ['1302/2/2', 'PE\n'], ['1302/2/1', '13'], ['1302/2/1', '14'],
      ['1302/2/1', 'L1\nL2'], ['1302/1/1', '.'], ['1302/2/1', '0V (1)\n', 'GND\n'],
    ])
    p.connection_points = [{ pin: '13', pos: [0, 0, 0], exit: 'up' }]
    const { rows, ext } = convert(p)
    expect(rows.map((r: {linkPointIndex: string}) => r.linkPointIndex)).toEqual(['+ +', 'PE', '13', '0V (1)'])
    expect(rows[3].linkPointDesc).toBe('GND')
    expect(ext.approximateRowIds).toEqual([1, 2, 3, 4])
    expect(ext.eplanSource).toEqual(p.eplan_source)
  })

  it('段落标记分隔的接触器代号优先于部件名称中的线圈关键字', () => {
    const p = fromTemplates([['//', 'A1¶A2'], ['//', '1¶2'], ['//', '13¶14']])
    p.name = 'Contactor AC-3 DC coil'
    const { rows, ads } = convert(p)
    expect(rows.map((r: {featureDefinition: string}) => r.featureDefinition))
      .toEqual(['线圈,常规', '常开触点,主触点', '常开触点,辅助触点'])
    expect(ads.materials[0].macroRefKey).toBeUndefined()
  })

  function dualBox() {
    const p = fromTemplates([['1302/2/1', '13\n'], ['1302/2/1', '14\n']])
    const symbol = symbol10x20()
    symbol.prims = [{ Poly: { closed: true, fill: false, pts: [
      { x: -4, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 40 }, { x: -4, y: 40 },
    ] } }]
    const labels = ['13', '14']
    for (const [i, label] of labels.entries()) {
      const at = (mm: number) => ({ x: 4, y: i ? 40 - mm : mm })
      symbol.pins.push({ label, pos: at(0) }, { label, pos: at(6) })
      symbol.prims.push({ Circle: { c: at(4), r: 1, color: [255, 0, 255], fill: false } })
      for (const [a, b] of [[3,0],[5,6]]) {
        symbol.prims.push({ Path: { pts: [at(a), at(b)], closed: false, fill: false,
          dashed: false, width: 0.25, color: [255, 0, 255] } })
      }
    }
    p.variants = [{
      function_type: 1, variant_id: 0, symbol, description: '', macro_source: { path: 'dual.ema' },
      ema_functions: [...labels, ''].map((label, i) => ({
        object: '17/' + i, special: true, plug: '', master: label ? '22' : '0',
        orientation: i === 1 ? '2' : '0', description: '', designation: label && label + ';',
        definition: label ? ['1302', '2', '1'] : ['1303', '1', '1'],
      })),
      topology: {
        ports: symbol.pins.map((_, i) => ({
          object: '17/' + (i >> 1), slot: i % 2 + 1, direction: i === 0 || i === 3 ? 'Up' : 'Down',
        })),
        transfer_pins: [], junction_links: [], candidates: [[{ pin: 3 }, { pin: 1 }]], blocked: [],
        routes: [{ from: 1, to: 3, segments: [0] }],
      },
    }]
    return p
  }

  const pinModel = (name: string, down = 91, up = 81) => ({ name, symbolId: 161, content: { pins: [
    { id: down, direction: 'down', offset: [0, 5] }, { id: up, direction: 'up', offset: [0, -10] },
  ] } })
  const models = [pinModel('A'), { ...pinModel('C'), content: JSON.stringify(pinModel('C', 71, 61).content) }]

  function dualResult(p = dualBox(), wireModels: unknown[] = []) {
    const mapper = new AdsMapper({ emitMacros: true, wireModels })
    const ads = unpackAds(packAds(mapper.mapToAds(pkg({ parts: [p] }))))
    expect(validateAds(ads).errors).toEqual([])
    const { features, edzImport } = JSON.parse(ads.materials[0].otherAttributes!)
    const content = JSON.parse(ads.resources.macros[0].variants[0].content!)
    return { ads, content, features, view: edzImport.emaConnections[0], summary: mapper.getReport()!.summary }
  }

  it('双端 A/C 在轮廓坐标系内独立放置，内外端共用图元且路径仍独立计数', () => {
    const { ads, content, summary, features, view } = dualResult()
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(features).toHaveLength(2)
    expect(summary).toMatchObject({ dualPoints: 2, foldedPoints: 0, nativeWires: 0, windowPins: 4,
      windowPinsWithUniqueRow: 4, routePinsWithUniqueRow: 2, candidateRoutes: 1 })
    expect(view.windowPins.map((p: {graphId: string}) => p.graphId)).toEqual(['Ap0','Ap0','Ap2','Ap2'])
    expect(view.windowOriginShift).toEqual([4,0])
    expect(content.wires).toEqual([])
    const symbols = content.graphs.filter((g: {type: string}) => g.type === 'symbol')
    expect(symbols).toMatchObject([
      { position: [8,4], symbolInfo: { symbolName: 'DCP2', variant: 'A' }, attributeRecord: { 3003: '13¶' } },
      { position: [8,36], symbolInfo: { symbolName: 'DCP2', variant: 'C' } },
    ])
    expect(symbols[0].param).toBeUndefined()
    expect(content.graphs).toHaveLength(5)
    expect(convert(dualBox(), false).ads.resources.macros).toHaveLength(0)
  })

  it('实测双端布局保留两侧不同代号和库插入位置，拒绝偏移冲突', () => {
    const p = dualBox(), v = p.variants![0]
    const top = v.ema_functions![0]
    top.designation = '13;13i'
    const [outer, inner] = v.symbol.pins
    outer.pos.y = 1
    inner.pos.y = 5
    inner.label = '13i'
    v.library_anchors = [{ name: 'DCP2', applied: true, slots: [[0,3,1],[0,-1,4]], source: {
      record: 'O17', object: top.object, master: 'SPECIAL/22/0', placement: { x: 4, y: 4 },
      designations: ['13','13i'], descriptions: ['',''], plug: '', reason: 'two-sided',
    } }]
    v.symbol.prims.splice(1, 3, { Line: { a: outer.pos, b: inner.pos, dashed: false } })
    const { view, content } = dualResult(p, models)
    expect(view.windowPins[0].featureRowId).toBeUndefined()
    expect(content.graphs[1]).toMatchObject({ position: [8,4], attributeRecord: { 3003: '13¶13i' } })
    expect(content.graphs[3].svg).toContain('>13i</text>')
    v.library_anchors[0].slots[0][1] = 4
    expect(convert(p).ads.resources.macros).toHaveLength(0)
  })

  it.each([['1','201','S',396], ['2','202','O',419]] as const)(
    '匿名 IEC 触点 %s 独立放置，两侧导线使用不同引脚且不跨触点短接', (master, category, name, symbolId) => {
      const p = dualBox(), v = p.variants![0]
      const object = '17/3', graph = v.topology!
      v.ema_functions!.push({ master, special: false, object, designation: ';', description: ';', plug: '',
        definition: [category,'1','2'], orientation: '0' })
      v.library_anchors = [{ name, applied: true, slots: [[0,4,1],[0,-4,4]], source: {
        record: 'O17', object, master: 'IEC_symbol/' + master + '/0', placement: { x: 4, y: 20 },
        designations: ['',''], descriptions: ['',''], plug: '', reason: 'library',
      } }]
      for (const slot of [1,2]) {
        v.symbol.pins.push({ source_object: object, source_slot: slot, label: '', unnamed: true, pos: { x: 4, y: slot === 1 ? 16 : 24 } })
        graph.ports.push({ object, slot, direction: slot === 1 ? 'Up' : 'Down' })
      }
      graph.candidates = [[{ pin: 1 }, { pin: 4 }], [{ pin: 3 }, { pin: 5 }]]
      graph.routes = [{ from: 1, to: 4, segments: [0] }, { from: 3, to: 5, segments: [1] }]
      const { content } = dualResult(p, [...models, { ...pinModel('A', 51, 41), symbolId }])
      expect(content.graphs.at(-1)).toMatchObject({ id: 'Ap4', position: [8,20],
        symbolInfo: { symbolLibraryName: 'IEC_SYS_Symbol', symbolName: name } })
      expect(content.graphs.at(-1).attributeRecord).toBeUndefined()
      expect(content.wires).toMatchObject([
        { fromSymbol: 'Ap0', fromPin: 91, toSymbol: 'Ap4', toPin: 41 },
        { fromSymbol: 'Ap2', fromPin: 61, toSymbol: 'Ap4', toPin: 51 },
      ])
      expect(dualResult(p, models).content.wires).toEqual([])
      v.library_anchors[0].name = 'unknown'
      expect(convert(p).ads.resources.macros).toHaveLength(0)
    },
  )

  it('同轴内侧断点唯一且无连线时折叠，保留另一槽及断点来源', () => {
    const p = dualBox(), v = p.variants![0]
    v.connection_markers = [{ object: '42/5', kind: 'autoconnect break point', position: { x: 4, y: 8 }, properties: {} }]
    expect(convert(p).ads.resources.macros).toHaveLength(0)
    v.topology!.candidates = []
    v.topology!.routes = []
    v.topology!.blocked = [[{ pin: 1 }, { pin: 3 }, [0]]]
    const { view, summary, content } = dualResult(p, models)
    expect(view.foldedPins).toEqual([{ graphId: 'Ap0', pin: 1, marker: '42/5' }])
    expect(summary).toMatchObject({ foldedPoints: 1, dualPoints: 1, nativeWires: 0, windowPins: 3 })
    expect(content.graphs[1]).toMatchObject({ position: [8,0], symbolInfo: { symbolName: 'DCP' } })
    v.connection_markers[0].position.x += 1
    expect(convert(p).ads.resources.macros).toHaveLength(0)
  })

  it('任一对象、槽位、代号、几何或方向不匹配时整幅回退', () => {
    const mutations: ((v: NonNullable<Part['variants']>[number]) => void)[] = [
      v => { v.ema_functions![0].master = '236' }, v => { v.ema_functions![0].designation = '.;.' },
      v => { v.topology!.ports[1].slot = 1 }, v => { v.topology!.ports[3].direction = 'Down' },
      v => { v.symbol.prims.pop() }, v => { v.symbol.prims.push(v.symbol.prims[1]) },
      v => { v.ema_functions![1].object = '17/0' }, v => { v.unresolved = [{}] },
    ]
    for (const change of mutations) {
      const p = dualBox()
      change(p.variants![0])
      const { ads, ext } = convert(p)
      expect(ads.resources.macros).toHaveLength(0)
      expect(ext.emaConnections[0].pins).toHaveLength(4)
      expect(ext.emaConnections[0].windowPins).toBeUndefined()
    }
  })

  it('用方向和目标变体实测 ID 对接直线路径，保留候选路径索引', () => {
    const { content, view, summary } = dualResult(dualBox(), models)
    expect(content.wires).toEqual([{ id: 'Aw0', fromSymbol: 'Ap0', fromPin: 91, toSymbol: 'Ap2', toPin: 61 }])
    expect(summary.nativeWires).toBe(1)
    expect(view.nativeWires).toEqual([{ route: 0, wireId: 'Aw0' }])
    expect(view.windowPins.map((p: {adsPinId?: number}) => p.adsPinId)).toEqual([undefined,91,undefined,61])
  })

  it('拒绝缺失、重复、非法或方向不明的引脚，保留宏且不泄露原模型', () => {
    const bad = pinModel('A')
    bad.content.pins[0].offset[0] = 1
    const invalid = [[], [models[0]], [...models, models[0]], [bad, models[1]],
      [pinModel('A', 0), models[1]], [pinModel('A', 81), models[1]],
      [{ ...pinModel('A'), content: 'invalid' }, models[1]], [{ ...pinModel('A'), symbolId: 22 }, models[1]]]
    for (const rows of invalid) {
      const { content, view, summary } = dualResult(dualBox(), rows)
      expect(content.wires).toEqual([])
      expect(view.windowPins.some((p: {adsPinId?: number}) => p.adsPinId != null)).toBe(false)
      expect(summary.dualPoints).toBe(2)
    }
  })

  it('存在其他未确认的段或候选段与路径冲突时不产生部分导线', () => {
    const p = dualBox(), g = p.variants![0].topology!
    g.untraced = [{ reason: 'open', segments: [0] }]
    expect(dualResult(p, models).content.wires).toEqual([])
    g.untraced = []
    g.candidates[0][0] = { pin: 2 }
    expect(dualResult(p, models).content.wires).toEqual([])
  })

  it('ADS 校验拒绝导线悬空、反向重复、自连和非法引脚', () => {
    const { ads, content } = dualResult(dualBox(), models)
    const wire = content.wires[0]
    for (const extra of [{ fromSymbol: 'At0' }, { fromPin: -1 }, { fromPin: 1.5 }, { id: wire.id },
      { toSymbol: wire.fromSymbol, toPin: wire.fromPin },
      { toSymbol: wire.fromSymbol, toPin: wire.fromPin, fromSymbol: wire.toSymbol, fromPin: wire.toPin }]) {
      content.wires = [wire, { ...wire, id: 'Aw1', ...extra }]
      ads.resources.macros[0].variants[0].content = JSON.stringify(content)
      expect(validateAds(ads).errors.some(s => s.includes('wires[1]'))).toBe(true)
    }
  })

  it('双端和辅助触点的 ADS 库、目标 ID 和变体在系统目录中存在', () => {
    for (const [id, symbolName, symbolLibraryName, variants] of [
      [161, 'DCP2', 'SPECIAL', ['A', 'C']], [160, 'DCP', 'SPECIAL', ['A', 'C']],
      [396, 'S', 'IEC_SYS_Symbol', ['A']], [419, 'O', 'IEC_SYS_Symbol', ['A']],
    ] as const) {
      const symbol = SYMBOL_NUMBER_ENTRIES.find(s => s.symbolId === id)
      expect(symbol).toMatchObject({ symbolName, symbolLibraryName })
      expect(symbol?.variants).toEqual(expect.arrayContaining([...variants]))
    }
  })

  function drive(): Part {
    const p = fromTemplates([['1302/1/1', 'X1.1'], ['1302/1/2', 'PE'], ['1302/1/2', 'PE']])
    const symbol = symbol10x20()
    symbol.prims = [{ Poly: { closed: true, fill: false, pts: [
      { x: 0, y: 20 }, { x: 20, y: 20 }, { x: 20, y: 0 }, { x: 0, y: 0 },
    ] } }]
    const labels = ['X1.1', 'PE', 'PE']
    symbol.pins = labels.map((label, i) => {
      const x = 4 + i * 6, y = i === 2 ? 20 : 0, d = y ? -1 : 1
      symbol.prims.push(
        { Circle: { c: { x, y: y + d * 4 }, r: 1, color: [255, 0, 255], fill: false } },
        { Path: { pts: [{ x, y: y + d * 3 }, { x, y }], closed: false, fill: false,
          dashed: false, width: 0.25, color: [255, 0, 255] } },
      )
      return { label, pos: { x, y } }
    })
    p.variants = [{
      function_type: 1, variant_id: 0, description: '', symbol, macro_source: { path: 'D.ema' },
      ema_functions: [...labels, ''].map((designation, i) => ({
        object: '17/' + i, special: true, plug: '', master: designation ? '17' : '0',
        orientation: i === 2 ? '2' : '0', description: i === 0 ? 'DI 1' : '',
        designation, definition: [designation ? '1302' : '1303', '1', designation === 'PE' ? '2' : '1'],
      })),
    }]
    return p
  }

  function antenna() {
    const p = drive()
    const v = p.variants![0]
    v.macro_source!.attr = 'P_ARTICLE_GROUPSYMBOLMACRO'
    v.symbol = symbol10x20()
    v.ema_functions = [{ object: '17/24', library: 'IEC_symbol', master: '1573', orientation: '0',
      placement: { x: 6, y: 12 }, special: false, definition: ['430','1','1'],
      plug: '', designation: '1a;', description: 'WLAN 1.1;' }]
    v.unresolved = [{ record: 'O17', object: '17/24', master: 'IEC_symbol/1573/0',
      placement: { x: 6, y: 12 }, plug: '', designations: ['1a',''], descriptions: ['WLAN 1.1',''] }]
    return p
  }

  it('places a measured antenna once, retaining the empty logical tail only as evidence', () => {
    const p = antenna()
    const { ads, ext, facts, rows } = convert(p)
    expect(facts).toMatchObject({ placedSymbolCount: 1, graphicOnlyCount: 0, unresolvedReferenceCount: 0 })
    expect(ext.emaConnections[0].resolvedReferences).toEqual(p.variants![0].unresolved)
    expect(rows).toEqual(convert(p, false).rows)
    expect(convert(p, true, false).ads.resources).toEqual(ads.resources)
    const reopened = unpackAds(packAds(ads))
    const variant = reopened.resources.macros[0].variants[0]
    const c = JSON.parse(variant.content!)
    const graph = c.graphs.find((g: {type: string}) => g.type === 'symbol')
    expect(graph).toMatchObject({ position: [6,12], attributeRecord: { 3003:'1a', 3004:'WLAN 1.1' },
      symbolInfo: { symbolName:'ANT', symbolLibraryName:'IEC_SYS_Symbol', variant:'A' } })
    expect(c.wires).toEqual([])
    graph.position[1]++
    variant.content = JSON.stringify(c)
    expect(validateAds(reopened).valid).toBe(false)
  })

  it('rejects conflicting labels, multiple live antenna terminals and repeated source IDs', () => {
    for (const mode of ['label','terminal','duplicate','library','placement']) {
      const p = antenna(), v = p.variants![0], r = v.ema_functions![0]
      if (mode === 'label') r.designation = '2;'
      if (mode === 'terminal') {
        r.designation = '1a;1b'
        Object.assign(v.unresolved![0]!, { designations: ['1a','1b'] })
      }
      if (mode === 'duplicate') v.ema_functions!.push({ ...r })
      if (mode === 'library') r.library = 'SPECIAL'
      if (mode === 'placement') r.placement!.x += 4
      expect(convert(p).facts).toMatchObject({ placedSymbolCount: 0, unresolvedReferenceCount: 1 })
    }
  })

  it('checks the measured network pin before emitting the overview symbol and retains a literal range', () => {
    const p = antenna(), v = p.variants![0]
    v.function_type = 4
    v.variant_id = 2
    v.unresolved = []
    v.ema_functions = [{ object: '17/8', library: 'SPECIAL', master: '36', orientation: '2',
      placement: { x: 2, y: 16 }, special: true, definition: ['300','4','5'],
      plug: 'X101', designation: '1-8', description: 'Ethernet 1' }]
    v.library_anchors = [{ applied: true, name: 'PLCBCPNG', slots: [[0,-4,4]],
      source: { record:'O17', object:'17/8', master:'SPECIAL/36/2', placement:{x:2,y:16},
        plug:'X101', designations:['1-8'], descriptions:['Ethernet 1'], reason:'bus' } }]
    v.symbol.pins = [{ source_object:'17/8', source_slot:1, pos:{x:2,y:20}, label:'X101.1-8' }]
    const variant = convert(p).ads.resources.macros[0].variants[0]
    expect(variant).toMatchObject({ representationType: 'Overview', type: 'C' })
    expect(JSON.parse(variant.content!).graphs.at(-1)).toMatchObject({ type:'symbol', position:[2,20],
      symbolInfo:{symbolName:'NWB1CPPOJIC', variant:'C', representationType:2},
      attributeRecord:{3003:'1-8',3301:'X101',3004:'Ethernet 1'} })
    v.symbol.pins[0].pos.y++
    expect(convert(p).facts.placedSymbolCount).toBe(0)
  })

  it('keeps a reconstructed PLC outline graphical even when a DCP falls inside it', () => {
    const p = antenna(), v = p.variants![0]
    v.function_type = 4
    v.ema_functions = [
      { object:'17/1', special:true, library:'SPECIAL', master:'14', orientation:'0', definition:['301','1','1'],
        designation:'', description:'', plug:'', placement:{x:0,y:0}, plc_envelope:{x:0,y:0,width:10,height:20} },
      { object:'17/2', special:true, library:'SPECIAL', master:'17', orientation:'2', definition:['1302','1','1'],
        designation:'1', description:'', plug:'X1', placement:{x:5,y:4} },
    ]
    v.symbol.pins = [{ label:'X1.1', pos:{x:5,y:8} }]
    v.unresolved = [{ record:'O17', object:'17/1', master:'SPECIAL/14/0', placement:{x:0,y:0},
      plug:'', designations:[], descriptions:[] }]
    const variant = convert(p).ads.resources.macros[0].variants[0]
    const c = JSON.parse(variant.content!)
    expect(c.extra.edzGraphic).toMatchObject({ symbols:1, resolved:['17/1'], unresolved:0 })
    expect(c.graphs).toContainEqual(expect.objectContaining({ type:'polygon', svg:expect.stringContaining('stroke-dasharray="1,1"') }))
    expect(c.graphs.at(-1)).toMatchObject({ type:'symbol', symbolInfo:{ symbolName:'DCP' } })
    expect(c.graphs.at(-1).boxGraph).toBeUndefined()
  })

  it('keeps the source default in both copies and rejects ambiguous or edited tag evidence', () => {
    const p = antenna(), v = p.variants![0]
    v.unresolved = []
    v.ema_view = { reference_point: '10/20/0' }
    v.description = 'Rack layout'
    const pos = { x: -2, y: 0 }
    v.ema_functions = [{ object: '17/1', special: true, library: 'SPECIAL', master: '1', orientation: '0',
      definition: ['301','1','1'], placement: { x: 0, y: 0 }, designation: '', description: '', plug: '',
      plc_frame: { x: 0, y: 0, width: 10, height: 20, mark: 'K' }, tag_default: { mark: 'K', counter: '01', pos } }]
    v.symbol.prims.push({ Poly: { closed: true, fill: false, pts: [{ x: 0,y: 0 },{ x: 10,y: 0 },
      { x: 10,y: 20 },{ x: 0,y: 20 }] } }, { Field: { pos, size: 2, anchor: 'Left', kind: 'Tag' } })
    const { ads } = convert(p, true, false)
    const view = ads.resources.macros[0].variants[0]
    const c = JSON.parse(view.content!)
    expect(view.description).toBe('Rack layout')
    expect(c.extra.designPointPosition).toEqual([10,0])
    expect(c.graphs.at(-1).fields).toEqual({featureCategoryName:'PLC盒子', featureDefinition:'PLC盒子', markLetter:'K'})
    expect(JSON.parse(ads.resources.symbols[0].variants[0].content!).offset).toEqual([-2,0])
    expect(c.extra.edzGraphic).toMatchObject({ omittedFields: 0, tagLabels: [{ object: '17/1', counter: '01' }] })
    const label = c.graphs.find((g: { id: string }) => g.id === c.extra.edzGraphic.tagLabels[0].graphId)
    expect(label).toMatchObject({ type: 'text', text: 'K01', position: [0,0] })
    expect(JSON.parse(ads.resources.symbols[0].variants[0].content!)).toMatchObject({
      markLetter: 'K', featureCategoryName: 'PLC盒子', symbol: expect.stringContaining('K01') })
    label.text = 'K1'
    view.content = JSON.stringify(c)
    expect(validateAds(ads).valid).toBe(false)
    v.ema_functions.push({ ...v.ema_functions[0], object: '17/2' })
    const other = JSON.parse(convert(p).ads.resources.macros[0].variants[0].content!)
    expect(other.extra.edzGraphic.omittedFields).toBe(1)
    expect(other.extra.edzGraphic.tagLabels).toBeUndefined()
  })

  it('keeps pinless overviews selectable without creating a DCP or a material-bound macro', () => {
    const p = antenna(), v = p.variants![0]
    v.function_type = 4
    v.ema_functions = []
    v.unresolved = []
    const { ads, facts } = convert(p)
    expect(facts).toMatchObject({ graphicOnlyCount:1, pinlessSymbolCount:1, pinlessGroupCount:1, placedSymbolCount:0 })
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    const s = ads.resources.symbols[0]
    expect(JSON.parse(s.variants[0].content!).pins).toEqual([])
    const c = JSON.parse(ads.resources.macros[0].variants[0].content!)
    expect(c.extra.edzGraphic.artwork).toEqual({refKey:s.refKey, variant:'A'})
    expect(c.graphs.every((g: { type:string }) => g.type !== 'symbol')).toBe(true)
    expect(c.graphs.at(-1)).toMatchObject({ type:'group', children:['g4A1','g4A2'], wires:[] })
    expect(c.graphs[0]).toMatchObject({ startPoint:[0,0], endPoint:[50,0] })
    expect(c.graphs[1]).toMatchObject({ startPoint:[0,0], endPoint:[0,100] })
    ads.resources.symbols = []
    expect(validateAds(ads).valid).toBe(false)
  })

  it('appends reference drawings after reserved panel letters without changing the mounting default', () => {
    const p = antenna(), [view] = p.variants!
    view.description = 'Unit\nA - Backplane\nB - Basic unit'
    view.ema_view = {reference_point:'0/0/0'}
    view.ema_functions = []
    view.unresolved = []
    const panel = {...view, function_type:6, variant_id:0}
    p.attributes = part().attributes
    p.variants!.push(panel, {...panel, variant_id:2, symbol:{...panel.symbol,prims:[]}})
    const read = () => convert(p,true,false).ads.resources.layouts[0].variants
    const variants = read()
    expect(variants.map(v => v.type)).toEqual(['A','D'])
    expect(variants[1].description).toBe('EDZ reference · Multi-line A · Backplane · Diagram only')
    expect(JSON.parse(variants[1].content!)).toMatchObject({offset:[-5,-10], pins:[]})
    view.description = 'Unit\nA - Power supply\nB - Backplane'
    expect(read()).toEqual([variants[0]])
    view.description = 'Rack layout'
    panel.macro_source = {path:'different.ema'}
    expect(read()).toEqual([variants[0]])
  })

  it('places reference points outside the artwork and includes outlying text in both origins', () => {
    const p = antenna(), v = p.variants![0]
    v.ema_functions = []
    v.unresolved = []
    v.ema_view = { reference_point:'12/50/0', selection_area:'20/60/40/20' }
    v.symbol.prims = [
      { Line:{a:{x:12,y:0},b:{x:24,y:20},dashed:false} },
      { Text:{pos:{x:15,y:-1.7},text:'ID',size:2,angle:90,anchor:'Right'} },
    ]
    const { ads } = convert(p, true, false)
    const window = JSON.parse(ads.resources.macros[0].variants[0].content!)
    const resource = ads.resources.symbols[0].variants[0]
    const data = JSON.parse(resource.content!)
    expect(window.extra).toMatchObject({designPointPosition:[-60,8.5], edzGraphic:{selectionArea:'20/60/40/20'}})
    expect(window.graphs.at(-1).fields).toBeUndefined()
    expect(data.offset).toEqual([12,-1.7])
    expect(data.symbol).toContain('x1="124" y1="80"')
    expect(data.symbol).toContain('rotate(-90 127 78.3)')
    resource.content = JSON.stringify({...data,offset:[0,0]})
    expect(validateAds(ads).valid).toBe(false)
  })

  it('keeps external labels in the group bounds, even with symbols and remarks off', () => {
    const p = antenna(), v = p.variants![0]
    v.ema_functions = []
    v.unresolved = []
    v.function_type = 4
    v.symbol.prims.push({ Text:{ pos:{x:3,y:-1.7}, text:'ID', size:2, angle:90, anchor:'Right' } })
    const mapper = new AdsMapper({emitSymbols:false, emitMacros:true, emitExtensionRemark:false})
    const ads = unpackAds(packAds(mapper.mapToAds(pkg({parts:[p]}))))
    expect(validateAds(ads).errors).toEqual([])
    expect(ads.resources.symbols).toEqual([])
    const window = ads.resources.macros[0].variants[0]
    const c = JSON.parse(window.content!)
    expect(c.graphs[0]).toMatchObject({startPoint:[0,8.5], endPoint:[50,8.5]})
    expect(c.graphs[2]).toMatchObject({position:[15,0], text:'ID', attrs:{fontSize:'15px', textAlign:'right'},
      transform:{rotate:-90, originX:15, originY:0}})
    expect(c.graphs[3].children).toEqual(['g4A1','g4A2','g4A3'])
    expect(c.extra.edzGraphic.artwork).toBeUndefined()
    for (const ids of [['g4A1','g4A1','g4A3'], ['g4A1','g4A2'], ['g4A1','g4A2',c.graphs[3].id]]) {
      c.graphs[3].children = ids
      window.content = JSON.stringify(c)
      expect(validateAds(ads).valid).toBe(false)
    }
  })

  it('EDZ retains A and B panel geometry under a single layout reference without renumbering', () => {
    const p = drive()
    const panel = (variant_id: number) => ({
      function_type: 6, variant_id, symbol: symbol10x20(), description: '',
      macro_source: { path: 'panel.ema', attr: 'P_ARTICLE_GROUPSYMBOLMACRO' },
    })
    const b = panel(1)
    b.symbol.prims.push({ Text: { pos: { x: 0, y: 10 }, text: 'Rear', size: 2, anchor: 'Left' } })
    p.variants = [b, panel(0), panel(26), panel(1)]
    const { ads, facts } = convert(p)
    expect(facts).toMatchObject({ layoutCount: 1, layoutVariantCount: 2 })
    expect(ads.resources.layouts).toHaveLength(1)
    const layout = ads.resources.layouts[0]
    expect(layout.refKey).toBe(ads.materials[0].layoutRefKey)
    expect(layout.variants.map(v => [v.type, v.representationType])).toEqual([['A','10'], ['B','10']])
    expect(layout.variants[0].content).not.toContain('Rear')
    expect(layout.variants[1].content).toContain('Rear')
    expect(layout.variants[1].shapes).toContain('Rear')
    p.variants = [b]
    expect(convert(p, false).ads.resources.layouts[0].variants[0].type).toBe('B')
  })

  it('EDZ fills gaps by representation and letter without replacing a native window or material rows', () => {
    const p = drive()
    const main = p.variants![0]
    main.macro_source!.attr = 'P_ARTICLE_GROUPSYMBOLMACRO'
    const native = convert(p)
    const other = (function_type: number, variant_id: number) => ({
      function_type, variant_id, symbol: symbol10x20(), description: '',
      macro_source: main.macro_source, unresolved: [{ master: 'unknown' }],
    })
    const single = other(2, 0)
    single.symbol.pins = [{ label: '', pos: { x: 3, y: 10 }, unnamed: true, source_object: '17/1', source_slot: 1 }]
    single.symbol.prims.push({ Text: { pos: { x: 2, y: 0 }, text: '', size: 2, anchor: 'Left' } })
    single.symbol.prims.push({ Field: { kind: 'Tag', pos: { x: 1, y: 0 }, size: 2, anchor: 'Left' } })
    single.symbol.prims.push({ Text: { pos: { x: 1, y: 3 }, text: 'L < N', size: 2, anchor: 'Left' } })
    p.variants!.push(other(4, 4), other(10, 0), single)
    const { ads, facts, rows, ext } = convert(p)
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(rows).toEqual(native.rows)
    expect(facts).toMatchObject({ windowMacroVariantCount: 3, graphicOnlyCount: 2, windowPinCount: 3 })
    const macro = ads.resources.macros[0]
    expect(ext.windowMacroRefKey).toBe(macro.refKey)
    expect(macro.variants.map(v => [v.representationType, v.type])).toEqual([
      ['Multi-line','A'], ['Single-line','A'], ['Overview','E'],
    ])
    expect(macro.variants[0]).toEqual(native.ads.resources.macros[0].variants[0])
    const content = JSON.parse(macro.variants[1].content!)
    expect(content.extra.edzGraphic).toMatchObject({ functionType: 2, variantId: 0, omittedFields: 1, unresolved: 1 })
    expect(content.extra.edzGraphic.tagFields).toEqual([{ kind: 'Tag', pos: { x: 1, y: 0 }, size: 2, anchor: 'Left' }])
    expect(content.extra.edzGraphic.anchors).toEqual([
      { object: '17/1', slot: 1, pos: { x: 3, y: 10 }, label: '', unnamed: true },
    ])
    expect(content.graphs.map((g: {type: string}) => g.type)).toEqual(['line', 'line', 'text'])
    expect(content.graphs[2].svg).toContain('L &lt; N')
    expect(content.wires).toEqual([])
    const plain = new AdsMapper({ emitMacros: true, emitExtensionRemark: false }).mapToAds(pkg({ parts: [p] }))
    expect(plain.resources.macros).toEqual(ads.resources.macros)
    expect(convert(p, false).ads.resources.macros).toHaveLength(0)
  })

  it('EDZ drawings need real source artwork and an unambiguous key', () => {
    const p = drive()
    const v = p.variants![0]
    v.macro_source!.attr = 'P_ARTICLE_GROUPSYMBOLMACRO'
    v.symbol.prims = []
    expect(convert(p).ads.resources.macros).toHaveLength(0)
    v.symbol = symbol10x20()
    expect(convert(p).facts.graphicOnlyCount).toBe(1)
    p.variants!.push(structuredClone(v))
    expect(convert(p).ads.resources.macros).toHaveLength(0)
    p.variants![1].variant_id = 2
    p.variants![1].macro_source!.path = 'unrelated.ema'
    expect(convert(p).ads.resources.macros).toHaveLength(0)
  })

  function standalone(p: Part) {
    p.features = []
    p.eplan_source = undefined
    p.name = '1NO + 1NC'
    p.source_data = { version: '2.7', pxfVersion: '1.23', SourceProject: '/private/project' }
    const source = pkg({ parts: [p] })
    source.metadata.source_format = 'eplan-ema'
    source.metadata.source_file = 'test.EMA'
    return source
  }

  it('独立 EMA 按实测位置生成端点，名称不补功能行，选项不污染下一次转换', () => {
    const input = standalone(drive())
    const mapper = new AdsMapper({ nameOverride: 'name-wins' })
    const ads = mapper.mapToAds(input)
    const other = JSON.parse(ads.materials[0].otherAttributes!)
    expect(other.features).toEqual([])
    expect(other.edzImport.standaloneEma).toEqual({
      macroName: '1NO + 1NC', syntheticPartNumber: true, version: '2.7', pxfVersion: '1.23',
    })
    expect(JSON.stringify(ads)).not.toContain('/private/project')
    expect(ads.resources.macros).toHaveLength(1)
    expect(other.edzImport.emaConnections[0].windowPins.every((p: {matchingRowCount: number}) =>
      p.matchingRowCount === 0)).toBe(true)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({
      decodedPins: 3, windowPins: 3, schematicViews: 1, windowViews: 1, sourceTemplates: 0, mappedTemplates: 0,
    })
    expect(mapper.mapToAds(pkg({ parts: [drive()] })).resources.macros).toHaveLength(0)
    expect(new AdsMapper({ emitMacros: false }).mapToAds(input).resources.macros).toHaveLength(0)
    input.parts[0].variants![0].symbol.prims.pop()
    expect(mapper.mapToAds(input).resources.macros).toHaveLength(0)
  })

  it('独立 EMA 面板用原始毫米坐标，图形边界不写入物料尺寸', () => {
    const input = standalone(drive())
    input.parts[0].attributes = []
    input.parts[0].variants = [{
      function_type: 6, variant_id: 0, description: '', symbol: symbol10x20(), macro_source: { path: 'test.ema' },
    }]
    const ads = new AdsMapper().mapToAds(input)
    expect(validateAds(ads).errors).toEqual([])
    expect(ads.resources.macros).toHaveLength(0)
    expect(JSON.parse(ads.resources.layouts[0].variants[0].content!).offset).toEqual([-5, -10])
    expect(JSON.parse(ads.materials[0].otherAttributes!).attributes.width).toBeUndefined()
  })

  it('独立文字和中断标注按表达类型保留，文字转义，不制造电气端点', () => {
    const input = standalone(drive())
    input.parts[0].variants = [1, 2, 4].map(function_type => ({
      function_type, variant_id: 0, description: '', macro_source: { path: 'test.ema' },
      symbol: { ...symbol10x20(), pins: [], prims: [] },
      connections: { interruptions: [{ label: '<S&1>', pos: { x: 1, y: 0 } }] },
    }))
    const mapper = new AdsMapper()
    const ads = mapper.mapToAds(input)
    expect(validateAds(ads).errors).toEqual([])
    const variants = ads.resources.macros[0].variants
    expect(variants.map(v => v.representationType)).toEqual(['Multi-line', 'Single-line', 'Overview'])
    const g = JSON.parse(variants[0].content!).graphs
    expect(g).toHaveLength(1)
    expect(g[0].svg).toContain('&lt;S&amp;1&gt;')
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ graphicOnlyViews: 3, windowPins: 0 })
    input.parts[0].variants![0].unresolved = [{}]
    expect(mapper.mapToAds(input).resources.macros).toHaveLength(0)
  })

  it('原始属性留存、模板、图元和独立窗口端点分开统计', () => {
    const p = drive()
    p.eplan_source!.part.attributes = [['custom','ä']]
    p.eplan_source!.part.function_templates.push([['functiondefcategory','1303']])
    const mapper = new AdsMapper({ emitExtensionRemark: false })
    mapper.mapToAds(pkg({ parts: [p] }))
    expect(mapper.getReport()!.summary.coverage).toMatchObject({
      sourceAttributes: 1, preservedAttributes: 0, sourceTemplates: 4, parsedTemplates: 3,
      mappedTemplates: 3, multilinePrimitives: 7, renderedPrimitives: 7, decodedPins: 3, windowPins: 0,
    })
  })

  it('PLC 插头条仅接受同向、同排的实测端点，翻转后不补针号', () => {
    const input = standalone(drive())
    const p = input.parts[0]
    const v = p.variants![0]
    v.symbol.key = 'user:ema:test.ema:1:0'
    v.symbol.prims = []
    const ids = ['17/1','17/2']
    v.symbol.pins = ids.map((source_object, i) => ({
      source_object, source_slot: 1, pos: { x: i * 8, y: 0 }, label: '', unnamed: true,
    }))
    v.topology = { ports: ids.map(object => ({ object, direction: 'Up', slot: 1 })),
      candidates: [], blocked: [], junction_links: [], transfer_pins: [] }
    v.ema_functions = ids.map((object, i) => ({
      object, master: i ? '351' : '352', definition: ['300','1','1'], description: 'DI', designation: '',
      plug: '', special: false, orientation: '0',
    }))
    v.library_anchors = ids.map((object, i) => ({
      source: { object, record: 'O17', master: i ? 'IEC_symbol/351/0' : 'IEC_symbol/352/0', plug: '',
        placement: { x: i * 8, y: 0 }, descriptions: ['DI'], designations: [''], reason: 'missing master' },
      slots: [[0,0,1]], name: i ? 'PLC_CBOX_CON' : 'PLC_CBOX_LEFT', applied: true,
    }))
    const b = structuredClone(v)
    b.variant_id = 1
    b.topology!.ports[0].direction = 'Down'
    p.variants!.push(b)
    const mapper = new AdsMapper()
    const ads = mapper.mapToAds(input)
    expect(ads.resources.macros[0].variants).toHaveLength(1)
    const graphs = JSON.parse(ads.resources.macros[0].variants[0].content!).graphs
    expect(graphs).toHaveLength(2)
    for (const [i, g] of graphs.entries()) {
      expect(g.position).toEqual([i * 8, 0])
      expect(g.attributeRecord).toEqual({ 3004: 'DI' })
      expect(SYMBOL_NUMBER_ENTRIES.some(s => s.symbolLibraryName === g.symbolInfo.symbolLibraryName &&
        s.symbolName === g.symbolInfo.symbolName && s.variants.includes(g.symbolInfo.variantName))).toBe(true)
    }
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ decodedPins: 4, windowPins: 2, windowViews: 1 })
    // Missing A185 and an explicit empty A185 are both anonymous slots.
    v.library_anchors[0].source.designations = []
    expect(mapper.mapToAds(input).resources.macros[0].variants).toHaveLength(1)
    // A supplied designation needs all three records to agree.
    v.library_anchors[0].source.designations = ['7']
    v.ema_functions[0].designation = '7'
    expect(mapper.mapToAds(input).resources.macros).toHaveLength(0)
    Object.assign(v.symbol.pins[0], { label: '7', unnamed: false })
    const numbered = mapper.mapToAds(input).resources.macros[0].variants[0]
    expect(JSON.parse(numbered.content!).graphs[0].attributeRecord[3003]).toBe('7')
    v.library_anchors[0].source.designations = []
    v.ema_functions[0].designation = ''
    Object.assign(v.symbol.pins[0], { label: '', unnamed: true })
    for (let i = 0; i < ids.length; i++) {
      const r = b.ema_functions![i]
      r.orientation = i ? '2' : '6'
      b.topology!.ports[i].direction = 'Down'
      const anchor = b.library_anchors![i]
      anchor.source.master = ['IEC_symbol', r.master, r.orientation].join('/')
      anchor.slots = [[0, 0, 4]]
    }
    const down = mapper.mapToAds(input).resources.macros[0].variants[1]
    for (const g of JSON.parse(down.content!).graphs) {
      expect(g.symbolInfo.variantName).toBe('C')
      expect(g.attributeRecord).toEqual({ 3004: 'DI' })
    }
    // A rejected primary must not promote a later drawing to A.
    v.library_anchors[0].source.placement.x++
    expect(mapper.mapToAds(input).resources.macros).toHaveLength(0)
  })

  it('DCPM 分列代号必须完整匹配，GND 与 PE 定义冲突时保留位置且不绑定材料行', () => {
    const p = fromTemplates([['1302/1/1', 'X1.A1'], ['1302/1/1', 'X1.GND'], ['1302/1/1', 'X2.A2']])
    const v = drive().variants![0]
    p.variants = [v]
    v.symbol.prims = v.symbol.prims.slice(0, 1)
    v.library_anchors = v.symbol.pins.map((pin, i) => {
      const r = v.ema_functions![i]
      r.master = '391'
      r.definition[2] = i === 1 ? '2' : '1'
      r.designation = pin.label = i === 2 ? 'X2' : 'X1'
      r.description = pin.description = ['A1', 'GND', 'A2'][i]
      pin.source_object = r.object
      pin.source_slot = 1
      const dy = r.orientation === '0' ? 4 : -4
      return { name: 'DCPM', applied: true, slots: [[0, dy, dy > 0 ? 1 : 4]], source: {
        ...r, record: 'O17', master: 'SPECIAL/391/' + r.orientation, reason: 'missing master',
        placement: { x: pin.pos.x, y: pin.pos.y + dy }, designations: [pin.label], descriptions: [r.description],
      } }
    })
    const { ads, ext, facts } = convert(p)
    const { graphs } = JSON.parse(ads.resources.macros[0].variants[0].content!)
    const gnd = graphs.find((g: {id: string}) => g.id === 'Ap1')
    expect(gnd.attributeRecord).toEqual({ 3003: 'X1.GND' })
    expect(gnd.fields.featureDefinition).toBeUndefined()
    expect(facts).toMatchObject({ windowPinCount: 3, uniqueWindowRowCount: 2 })
    expect(ext.emaConnections[0].windowPins[1]).toMatchObject({ definitionConflict: true, matchingRowCount: 0 })
    expect(ext.emaConnections[0].pins[1].label).toBe('X1')
    v.ema_functions![2].description = v.symbol.pins[2].description = 'BAD'
    expect(convert(p).ads.resources.macros).toHaveLength(0)
  })

  function plcFixture() {
    const p = fromTemplates([['300/1/2', 'X1.1', 'DI']])
    const v = drive().variants![0]
    p.variants = [v]
    v.symbol.key = 'user:ema:D.ema:1:0'
    v.symbol.prims.length = 3
    v.symbol.pins.length = 1
    v.topology = { ports: [{ object: '17/2', direction: 'Up', slot: 1 }],
      candidates: [], blocked: [], junction_links: [], transfer_pins: [] }
    v.ema_functions = [
      { object: '17/1', master: '1', definition: ['301','1','1'], description: '', designation: '',
        plug: '', special: true, orientation: '0' },
      { object: '17/2', master: '13', definition: ['300','1','2'], description: 'DI', designation: '1',
        plug: 'X1', special: true, orientation: '0' },
    ]
    return p
  }

  it('PLC 保留源通道零，按物料及完整端子代号导入项目地址，禁用备注也不丢地址', () => {
    const p = plcFixture()
    p.variants![0].ema_functions![1].plc = { channel: '0', dataType: 'BOOL' }
    const { ads, ext } = convert(p)
    expect(ext.emaConnections[0].windowPins[0].plc).toEqual({ kind: 'DI', channel: '0', dataType: 'BOOL' })
    const content = JSON.parse(ads.resources.macros[0].variants[0].content!)
    expect(content.graphs.find((g: {id: string}) => g.id === 'Ap0').attributeRecord[4000]).toBeUndefined()
    const project = new AdsMapper({ plcAddresses: [
      { materialNo: 'D', terminal: 'X1.1', address: '%I4.2' },
      { materialNo: 'OTHER', terminal: 'X1.1', address: '%I5.1' },
    ], emitExtensionRemark: false })
    const doc = project.mapToAds(pkg({ parts: [p] }))
    const mapped = JSON.parse(doc.resources.macros[0].variants[0].content!)
    expect(JSON.parse(doc.materials[0].otherAttributes!).edzImport).toBeUndefined()
    expect(mapped.extra.plcPoints[0]).toMatchObject({ source: 'project', address: '%I4.2', channel: '0', kind: 'DI' })
    expect(mapped.graphs.find((g: {id: string}) => g.id === 'Ap0').attributeRecord)
      .toMatchObject({ 3003: '1', 3004: 'DI', 4000: '%I4.2' })
    expect(project.getReport()!.summary.coverage).toMatchObject({ plcAddresses: 1, plcChannels: 1 })
    expect(project.getDiagnostics().some(d => d.code === 'PLC_MAP_UNUSED')).toBe(true)
    expect(p.variants![0].ema_functions![1].plc.address).toBeUndefined()
  })

  it('仅将目标字典 code 写入 PLC 图元，不覆盖针号、信号或功能文本，可独立重验', () => {
    const p = plcFixture()
    const plcAttributes = [{ name: 'PLC 地址', sourceObjectName: '设备', code: '91001', id: 777, defaultValue: 'PRIVATE' }]
    const mapper = new AdsMapper({ plcAttributes, emitExtensionRemark: false,
      plcAddresses: [{ materialNo: 'D', terminal: 'X1.1', address: '%I12.5' }] })
    const ads = mapper.mapToAds(pkg({ parts: [p] }))
    const variant = ads.resources.macros[0].variants[0]
    const c = JSON.parse(variant.content!)
    const g = c.graphs.find((g: {id: string}) => g.id === 'Ap0')
    expect(g.attributeRecord).toEqual({ 3003: '1', 3004: 'DI', 3301: 'X1', 3316: 'X1', 91001: '%I12.5' })
    expect(c.extra.plcPoints[0]).toMatchObject({ address: '%I12.5', nativeCode: 91001, source: 'project' })
    expect(JSON.stringify(ads)).not.toContain('PRIVATE')
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ plcNativeAddresses: 1, plcAddresses: 1 })
    expect(validateAds(ads).errors).toEqual([])
    delete g.attributeRecord[91001]
    variant.content = JSON.stringify(c)
    expect(validateAds(ads).errors.join()).toContain('原生地址')
  })

  it('源地址写入实测 PLCCP 变体的原生属性，跨表示类型使用同一属性码', () => {
    const p = plcFixture(), v = p.variants![0]
    const other = structuredClone(v)
    other.function_type = 4
    p.variants!.push(other)
    v.ema_functions![1].plc = { address: 'I0.0', channel: '0' }
    const attr = { attributeTextGroups: [{ texts: [{ name: 'PLC address', code: 91002 }] }] }
    const mapper = new AdsMapper({ emitMacros: true,
      wireModels: [{ symbolId: 310, name: 'A', content: JSON.stringify(attr) }] })
    const ads = mapper.mapToAds(pkg({ parts: [p] }))
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ plcNativeAddresses: 2 })
    for (const variant of ads.resources.macros[0].variants) {
      const c = JSON.parse(variant.content!)
      expect(c.extra.plcPoints[0].source).toBe('P20400')
      expect(c.graphs.find((g: {type: string}) => g.type === 'symbol').attributeRecord[91002]).toBe('I0.0')
    }
  })

  it('PLC 盒子只复用已核对的公共端，保留原材料行和来源并可选择原符号模式', () => {
    const p = fromTemplates([['300/2/6', 'X1.1', 'M']])
    const v = plcFixture().variants![0]
    p.variants = [v]
    v.ema_functions![0].plc_frame = { x: 0, y: 0, width: 20, height: 20, mark: 'K' }
    const obj = v.ema_functions![1]
    obj.definition = ['300','2','6']
    obj.description = 'M'
    const { ads, ext, rows, facts } = convert(p)
    expect(facts).toMatchObject({ plcNativeBoxCount: 1, plcAdaptedBaseCount: 1, plcPinCount: 1, plcMappedRowCount: 1 })
    const variant = ads.resources.macros[0].variants[0]
    const c = JSON.parse(variant.content!)
    expect(c.graphs).toHaveLength(2)
    const [box, member] = c.graphs
    expect(member).toMatchObject({ boxGraph: box.id, position: [4,0], symbolInfo: { symbolName: 'DCP', variantName: 'A' },
      attributeRecord: { 3003: '1', 3004: 'M', 3301: 'X1' } })
    expect(ext.emaConnections[0].windowPins[0].featureRowId).toBe(rows[0].id)
    expect(c.extra.plcBasePoints[0]).toMatchObject({ role: 'common', originalSymbol: 'PLCCP',
      originalDefinition: rows[0].featureDefinition, graphId: member.id, object: '17/2' })
    const original = new AdsMapper({ emitMacros: true, keepPlcSymbols: true }).mapToAds(pkg({ parts: [p] }))
    expect(JSON.parse(original.resources.macros[0].variants[0].content!).graphs[0].type).toBe('polygon')
    expect(JSON.parse(original.materials[0].otherAttributes!).features).toEqual(rows)
    c.extra.plcBasePoints[0].boxGraph = 'OTHER'
    variant.content = JSON.stringify(c)
    expect(validateAds(ads).errors.join()).toContain('PLC 基准点')
    obj.plc = { channel: '0' }
    expect(convert(p).facts.plcNativeBoxCount).toBe(0)
    delete obj.plc
    v.topology!.candidates = [[{ pin: 0 }, { pin: 0 }]]
    expect(convert(p).facts.plcNativeBoxCount).toBe(0)
    v.topology!.candidates = []
    obj.definition = ['300','1','2']
    expect(convert(p).facts.plcNativeBoxCount).toBe(0)
  })

  it('PLC 仅跨一致视图同步源地址，拒绝通道冲突、I/O 方向冲突和项目覆盖', () => {
    const p = plcFixture()
    const v = p.variants![0], copy = structuredClone(v)
    copy.function_type = 4
    p.variants!.push(copy)
    const r = v.ema_functions![1]
    r.plc = { address: '%I1.1', channel: '0' }
    const match = convert(p)
    for (const view of match.ext.emaConnections)
      expect(view.windowPins[0].plc).toMatchObject({ address: '%I1.1', source: 'P20400' })
    copy.ema_functions![1].plc = { channel: '1' }
    const conflict = convert(p)
    expect(conflict.facts.plcAddressConflictCount).toBe(2)
    expect(conflict.ext.emaConnections[0].objects[1].plc.address).toBe('%I1.1')
    for (const view of conflict.ext.emaConnections) expect(view.windowPins[0].plc.address).toBeUndefined()
    p.variants!.pop()
    for (const address of ['%I1.0', '%Q1.1', '%IW12']) {
      if (address !== '%I1.0') r.plc = { channel: '0' }
      const mapper = new AdsMapper({ plcAddresses: [{ materialNo: 'D', terminal: 'X1.1', address }] })
      mapper.mapToAds(pkg({ parts: [p] }))
      expect(mapper.getReport()!.summary.coverage).toMatchObject({ plcAddresses: 0, plcAddressConflicts: 1 })
    }
  })

  it('PLC 项目地址表拒绝重复代号、等价地址、非法位及缺少物料号', () => {
    const entry = { materialNo: 'D', terminal: 'X1.1', address: '%I1.0' }
    for (const bad of [[entry, entry], [entry, { ...entry, terminal: 'X1.2', address: 'EX1.0' }],
      [{ ...entry, address: 'I1.8' }], [{ ...entry, materialNo: '' }]]) {
      const mapper = new AdsMapper({ plcAddresses: bad })
      expect(() => mapper.mapToAds(pkg({ parts: [plcFixture()] }))).toThrow(/PLC 地址表/)
    }
  })

  function plcNative() {
    const p = plcFixture(), v = p.variants![0]
    v.ema_functions![0].plc_frame = { x: 0, y: 0, width: 20, height: 20, mark: 'K' }
    const object = '17/3'
    v.ema_functions!.push({ object, special: true, master: '17', orientation: '2', plug: 'X2',
      definition: ['1302','1','1'], designation: '3', description: 'M' })
    v.symbol.prims.push(...drive().variants![0].symbol.prims.slice(-2))
    v.symbol.pins.push({ pos: { x: 16, y: 20 }, label: 'X2.3' })
    v.topology!.ports.push({ slot: 1, direction: 'Down', object })
    return p
  }

  it('PLCC A 精确替换源边框，保留本盒的 DCP 基准点和父图元 ID', () => {
    const { ads, ext, facts } = convert(plcNative())
    expect(facts).toMatchObject({ plcNativeBoxCount: 1, plcBoxCount: 1 })
    const variant = ads.resources.macros[0].variants[0]
    const content = JSON.parse(variant.content!)
    const [box, input, anchor] = content.graphs
    expect(box).toMatchObject({ position: [0,0], width: 20, height: 20, fields: { bpDirection: 'In/Out', markLetter: 'K' },
      symbolInfo: { symbolName: 'PLCC', variantName: 'A' } })
    expect([input.boxGraph, anchor.boxGraph]).toEqual([box.id, box.id])
    expect(anchor.attributeRecord[3003]).toBe('3')
    expect(ext.emaConnections[0].plcFrames[0].members).toEqual([input.id, anchor.id])
    anchor.boxGraph = 'foreign'
    variant.content = JSON.stringify(content)
    expect(validateAds(ads).errors.join()).toContain('基准点')
    anchor.boxGraph = box.id
    box.width = 10
    variant.content = JSON.stringify(content)
    expect(validateAds(ads).errors.join()).toContain('范围之外')
  })

  it('没有本盒 DCP、尺寸不一致或同一边界重复出现时保留轮廓', () => {
    for (const mode of ['no-anchor','size','duplicate']) {
      const p = mode === 'no-anchor' ? plcFixture() : plcNative(), v = p.variants![0]
      v.ema_functions![0].plc_frame = { x: 0, y: 0, width: mode === 'size' ? 21 : 20, height: 20, mark: 'K' }
      if (mode === 'duplicate') v.symbol.prims.push(v.symbol.prims[0])
      const { ads, facts } = convert(p)
      expect(facts.plcNativeBoxCount).toBe(0)
      const { graphs } = JSON.parse(ads.resources.macros[0].variants[0].content!)
      expect(graphs[0].type).toBe('polygon')
      expect(graphs.some((g: {boxGraph?: string}) => g.boxGraph)).toBe(false)
    }
  })

  it('PLC 多线与总览的 A 视图分别保留方向、插头、针号、信号与唯一行', () => {
    const p = plcFixture(), v = p.variants![0]
    for (const [i, direction] of (['Left', 'Right'] as const).entries()) {
      const b = structuredClone(v)
      b.function_type = 4
      b.variant_id = i
      b.ema_functions![1].orientation = i ? '3' : '7'
      b.topology!.ports[0].direction = direction
      const at = (mm: number) => ({ x: i ? 20 - mm : mm, y: 10 })
      b.symbol.pins[0].pos = at(0)
      b.symbol.prims.splice(1, 2,
        { Circle: { c: at(4), r: 1, color: [255, 0, 255], fill: false } },
        { Path: { pts: [at(3), at(0)], closed: false, fill: false, dashed: false,
          width: 0.25, color: [255, 0, 255] } })
      p.variants!.push(b)
    }
    const { ads, ext, rows, facts } = convert(p)
    expect(facts).toMatchObject({ plcViewCount: 3, plcPinCount: 3, plcMappedRowCount: 3 })
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    const variants = ads.resources.macros[0].variants
    expect(variants.map(v => [v.representationType, v.name])).toEqual([
      ['Multi-line', 'A'], ['Overview', 'A'], ['Overview', 'B'],
    ])
    for (const [i, variant] of variants.entries()) {
      const { graphs, wires } = JSON.parse(variant.content!)
      const link = ext.emaConnections[i].windowPins[0]
      expect(link.featureRowId).toBe(rows[0].id)
      const g = graphs.find((g: {id: string}) => g.id === link.graphId)
      expect(g.symbolInfo).toMatchObject({ symbolName: 'PLCCP', variantName: ['A','B','D'][i], representationType: i ? 2 : 1 })
      expect(g.attributeRecord).toEqual({ 3003: '1', 3004: 'DI', 3301: 'X1', 3316: 'X1' })
      expect(g.param).toEqual({ plugLocation: 'X1', plugLocationAuto: 'X1' })
      expect(g.fields.featureDefinition).toBe(rows[0].featureDefinition)
      expect(wires).toEqual([])
    }
    expect(convert(p, false).ads.resources.macros).toHaveLength(0)
  })

  it('PLC 定义、描述或行唯一性冲突时只保留端点，不猜测功能行', () => {
    for (const kind of ['definition', 'description', 'duplicate', 'standalone']) {
      const p = plcFixture(), r = p.variants![0].ema_functions![1]
      if (kind === 'definition') r.definition[2] = '3'
      if (kind === 'description') r.description = 'DI-OTHER'
      if (kind === 'duplicate') {
        const t = fromTemplates([['300/1/2','X1.1','DI'], ['300/1/2','X1.1','DI']])
        p.eplan_source = t.eplan_source
        p.features = t.features
      }
      const input = kind === 'standalone' ? standalone(p) : pkg({ parts: [p] })
      const ads = new AdsMapper({ emitMacros: true }).mapToAds(input)
      const view = JSON.parse(ads.materials[0].otherAttributes!).edzImport.emaConnections[0]
      expect(view.windowPins[0].featureRowId).toBeUndefined()
      const g = JSON.parse(ads.resources.macros[0].variants[0].content!).graphs.find((g: {type: string}) => g.type === 'symbol')
      expect(g.fields.featureDefinition).toBeUndefined()
      expect(g.attributeRecord[3004]).toBe(r.description)
    }
  })

  it('PLC 拒绝错向、重复几何、来源及视图键冲突或未解析的图', () => {
    for (const kind of ['direction', 'geometry', 'source', 'key', 'unknown', 'slot']) {
      const p = plcFixture(), v = p.variants![0]
      if (kind === 'direction') v.topology!.ports[0].direction = 'Left'
      if (kind === 'geometry') v.symbol.prims.push(v.symbol.prims[1])
      if (kind === 'unknown') v.ema_functions![1].master = '999'
      if (kind === 'slot') v.topology!.ports[0].slot = 2
      if (kind === 'source' || kind === 'key') {
        const b = structuredClone(v)
        if (kind === 'source') { b.macro_source!.path = 'other.ema'; b.variant_id = 1 }
        p.variants!.push(b)
      }
      expect(convert(p).ads.resources.macros, kind).toHaveLength(0)
    }
  })

  it('PLC 仅按逐槽实测的网络排针生成独立端点，拒绝重用同一个位置', () => {
    const p = plcFixture(), v = p.variants![0]
    v.symbol.prims.length = 1
    const r = v.ema_functions![1], labels = ['1','3','5','7','9']
    Object.assign(r, { master: '260', orientation: '6', definition: ['300','4','1'],
      designation: labels.join(';'), description: 'B;A' })
    v.symbol.pins = labels.map((label, i) => ({
      label: 'X1.' + label, pos: { x: i * 4, y: 20 }, source_object: r.object,
      source_slot: i + 1, description: ['B', 'A'][i] ?? '',
    }))
    v.topology!.ports = labels.map((_, i) => ({ object: r.object, slot: i + 1, direction: 'Down' }))
    v.library_anchors = [{ name: 'NWB5CPPO', applied: true, slots: labels.map((_, i) => [4 * i, -4, 4]),
      source: { object: r.object, record: 'O17', master: 'SPECIAL/260/6', plug: 'X1',
        placement: { x: 0, y: 16 }, descriptions: ['B','A'], designations: labels, reason: 'missing master' } }]
    const { ads, facts } = convert(p)
    expect(facts).toMatchObject({ plcNetworkPinCount: 5, plcMappedRowCount: 0 })
    const { graphs } = JSON.parse(ads.resources.macros[0].variants[0].content!)
    expect(graphs.filter((g: {type: string}) => g.type === 'symbol').map(
      (g: {attributeRecord: Record<string,string>}) => g.attributeRecord[3003])).toEqual(labels)
    v.library_anchors[0].slots[1][0] = 0
    expect(convert(p).ads.resources.macros).toHaveLength(0)
  })

  it('PLC 隐藏点只保留来源及两侧断点，缺失断点时拒绝导出该视图', () => {
    const p = plcFixture(), v = p.variants![0], object = '17/3'
    const pos = { x: 14, y: 20 }
    v.ema_functions!.push({ object, special: true, master: '38', orientation: '2', plug: 'XMMC',
      definition: ['1302','1','1'], designation: '.', description: 'MMC-CARD' })
    v.symbol.pins.push({ pos, label: '', unnamed: true, source_object: object, source_slot: 1 })
    v.topology!.ports.push({ slot: 1, direction: 'Down', object })
    v.library_anchors = [{ name: 'DCPNG', applied: true, slots: [[0, 0, 4]], source: {
      object, master: 'SPECIAL/38/2', plug: 'XMMC', placement: pos, record: 'O17', reason: 'missing master',
      designations: ['.'], descriptions: ['MMC-CARD'],
    } }]
    v.connection_markers = [16,24].map((y, i) => ({
      object: '42/' + i, kind: 'autoconnect break point', position: { x: pos.x, y }, properties: {},
    }))
    const input = standalone(p), mapper = new AdsMapper()
    const ads = mapper.mapToAds(input)
    const view = JSON.parse(ads.materials[0].otherAttributes!).edzImport.emaConnections[0]
    expect(view.hiddenPlcPin).toBe(1)
    expect(view.windowPins).toHaveLength(1)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({ plcHiddenPins: 1, plcPins: 1, decodedPins: 2 })
    const graphs = JSON.parse(ads.resources.macros[0].variants[0].content!).graphs
    expect(graphs.flatMap((g: {symbolInfo?: {symbolName: string}}) =>
      g.symbolInfo ? [g.symbolInfo.symbolName] : [])).toEqual(['PLCCP', 'ACBP', 'ACBP'])
    v.connection_markers.pop()
    expect(mapper.mapToAds(input).resources.macros).toHaveLength(0)
  })

  it('规格和品牌系列不依赖扩展备注或宏，保留原始单位且不泄露无关备注', () => {
    const p = drive()
    p.eplan_source!.note_fields = [
      ['产品系列', 'D'], ['输入电压', '380...480 volts'], ['额定容量', '5.5 kW, 7.5 hp'],
      ['输出电流', '11.9 amps'], ['相位', '3'], ['防护等级', 'IP21'], ['联系人', 'private'],
    ]
    const second = { ...p, id: 'p2', part_number: 'D2' }
    const third = { ...drive(), id: 'p3', part_number: 'D3' }
    const mapper = new AdsMapper({ emitMacros: false, emitExtensionRemark: false })
    const ads = unpackAds(packAds(mapper.mapToAds(pkg({ parts: [p, second, third] }))))
    expect(validateAds(ads).errors).toEqual([])
    expect(ads.resources.brands[0].series).toEqual([{ name: 'D', refKey: 'series::brand::Siemens::D' }])
    expect(ads.materials[0]).toMatchObject({
      seriesName: 'D', seriesRefKey: 'series::brand::Siemens::D',
      specification: '输入电压: 380...480 volts · 额定容量: 5.5 kW, 7.5 hp · 输出电流: 11.9 amps · 相位: 3 · 防护等级: IP21',
    })
    expect(JSON.parse(ads.materials[0].otherAttributes!).edzImport).toBeUndefined()
    expect(ads.materials[2].seriesRefKey).toBeUndefined()
    expect(ads.materials[2].specification).toBeUndefined()
    expect(mapper.getReport()!.summary.coverage).toMatchObject({
      seriesFromNotes: 2, specificationValues: 10, noteFields: 14, nativeDeviceBoxes: 0,
    })
  })

  it('声明的系列按品牌去重，冲突时不猜，未声明时保留已有系列匹配', () => {
    const p = drive()
    const input = pkg({ parts: [p], series: [{ id: 's1', name: 'D', brand_id: 'b1' }] })
    const mapper = new AdsMapper()
    p.eplan_source!.note_fields = [['Series', 'D'], ['Output current', '8 A']]
    expect(mapper.mapToAds(input).resources.brands[0].series).toHaveLength(1)
    p.eplan_source!.note_fields.push(['产品系列', 'Other'])
    const conflict = mapper.mapToAds(input).materials[0]
    expect(conflict.seriesRefKey).toBeUndefined()
    expect(conflict.specification).toBe('Output current: 8 A')
    p.eplan_source!.note_fields = []
    expect(mapper.mapToAds(input).materials[0].seriesName).toBe('D')
  })

  function framedDrive() {
    const p = drive()
    p.eplan_source!.part.function_templates.unshift([
      ['functiondefcategory', '1303'], ['functiondefgroup', '1'], ['functiondefid', '1'],
    ])
    p.eplan_source!.device_boxes = [{ template_index: 0, position: '1', definition: ['1303', '1', '1'] }]
    p.variants![0].ema_functions![3].device_frame = { x: 0, y: 0, width: 20, height: 20, mark: 'U' }
    return p
  }

  it('在原边框位置写入 SPECIAL/DC 并绑定 DCP，不写重名功能行或额外端子', () => {
    const p = framedDrive()
    const v = p.variants![0]
    v.symbol.prims.push({ Line: { a: { x: -5, y: 0 }, b: { x: 0, y: 0 }, dashed: false } })
    p.variants!.push({ ...v, variant_id: 1 })
    const mapper = new AdsMapper({ emitMacros: true, emitExtensionRemark: false })
    const ads = unpackAds(packAds(mapper.mapToAds(pkg({ parts: [p] }))))
    expect(validateAds(ads).errors).toEqual([])
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(JSON.parse(ads.materials[0].otherAttributes!).features).toHaveLength(3)
    expect(mapper.getReport()!.summary.coverage).toMatchObject({
      nativeDeviceBoxes: 1, nativeDeviceBoxViews: 2, mappedTemplates: 3, windowPins: 6,
    })
    for (const v of ads.resources.macros[0].variants) {
      const { graphs } = JSON.parse(v.content!)
      const box = graphs[0]
      expect(box).toMatchObject({ type: 'symbol', position: [5, 0], width: 20, height: 20,
        symbolInfo: { symbolLibraryName: 'SPECIAL', symbolName: 'DC', variantName: 'A' },
        fields: { mainFunction: true, markLetter: 'U' } })
      expect(SYMBOL_NUMBER_ENTRIES.some(s => s.symbolLibraryName === box.symbolInfo.symbolLibraryName &&
        s.symbolName === box.symbolInfo.symbolName && s.variants.includes(box.symbolInfo.variantName))).toBe(true)
      expect(box.fields.featureDefinition).toBeUndefined()
      expect(graphs.filter((g: { boxGraph?: string }) => g.boxGraph === box.id)).toHaveLength(3)
    }
  })

  it('缺少唯一模板或几何不匹配时保留原轮廓和连接点', () => {
    for (const cause of ['ambiguous', 'width', 'duplicate']) {
      const p = framedDrive(), v = p.variants![0]
      if (cause === 'ambiguous') p.eplan_source!.device_boxes!.push(p.eplan_source!.device_boxes![0])
      if (cause === 'width') v.ema_functions![3].device_frame!.width++
      if (cause === 'duplicate') v.symbol.prims.push(v.symbol.prims[0])
      const { ads, facts } = convert(p)
      const { graphs } = JSON.parse(ads.resources.macros[0].variants[0].content!)
      expect(facts.nativeDeviceBoxCount).toBe(0)
      expect(graphs[0].type).toBe('polygon')
      expect(graphs.some((g: {boxGraph?: string}) => g.boxGraph)).toBe(false)
      expect(facts.windowPinCount).toBe(3)
    }
    expect(convert(framedDrive(), false).facts.nativeDeviceBoxCount).toBe(0)
  })

  it('校验器拒绝损坏的设备盒尺寸、基准点和跨视图引用', () => {
    const { ads } = convert(framedDrive())
    const variant = ads.resources.macros[0].variants[0]
    const c = JSON.parse(variant.content!)
    c.graphs[0].width = 0
    for (const g of c.graphs) if (g.boxGraph) g.boxGraph = 'foreign'
    variant.content = JSON.stringify(c)
    const errors = validateAds(ads).errors.join()
    expect(errors).toContain('宽高')
    expect(errors).toContain('DCP/PCP')
    expect(errors).toContain('boxGraph')
  })

  it('独立窗口宏按源坐标放置，两个 PE 各自保留，不覆盖系统 pins', () => {
    const { ads, rows, ext, facts } = convert(drive())
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    expect(facts).toMatchObject({ macro: false, windowMacroVariantCount: 1, emaDescriptionCount: 1 })
    const macro = ads.resources.macros[0]
    expect(ext.windowMacroRefKey).toBe(macro.refKey)
    expect(macro.category).toBe('WINDOW_MACRO')
    const content = JSON.parse(macro.variants[0].content!)
    const points = content.graphs.filter((g: {type: string}) => g.type === 'symbol')
    expect(points).toHaveLength(3)
    expect(points[0]).toMatchObject({ position: [4, 0], symbolInfo: { symbolName: 'DCP', variant: 'A' },
      attributeRecord: { 3003: 'X1.1', 3004: 'DI 1' } })
    expect(points[2]).toMatchObject({ position: [16, 20], symbolInfo: { variant: 'C' } })
    expect(points[0].param).toBeUndefined()
    expect(rows[0].linkPointDesc).toBe('DI 1')
    expect(convert(drive(), false).ads.resources.macros).toHaveLength(0)
  })

  it('实测 DCPM 按槽位和方向生成独立窗口，材料另外保留继电器触点', () => {
    const p = drive()
    const v = p.variants![0]
    v.symbol.prims = v.symbol.prims.slice(0, 1)
    v.library_anchors = v.symbol.pins.map((pin, i) => {
      const r = v.ema_functions![i]
      r.master = '391'
      pin.source_object = r.object
      pin.source_slot = 1
      const dy = r.orientation === '0' ? 4 : -4
      return { name: 'DCPM', applied: true, slots: [[0, dy, dy > 0 ? 1 : 4]], source: {
        ...r, record: 'O17', master: 'SPECIAL/391/' + r.orientation, reason: 'missing master',
        placement: { x: pin.pos.x, y: pin.pos.y + dy }, designations: [pin.label], descriptions: [r.description],
      } }
    })
    const other = fromTemplates([['201/1/2', '13\n14']])
    p.features.push({ ...other.features[0], index: 3, is_main: false })
    p.eplan_source!.part.function_templates.push(other.eplan_source!.part.function_templates[0])
    const { ads, rows, ext, facts } = convert(p)
    expect(facts).toMatchObject({ recoveredReferenceCount: 3, emaDescriptionCount: 1 })
    expect(rows).toHaveLength(4)
    expect(rows[0].linkPointDesc).toBe('DI 1')
    expect(ext.emaConnections[0].libraryAnchors).toEqual(v.library_anchors)
    expect(ads.materials[0].macroRefKey).toBeUndefined()
    const { graphs } = JSON.parse(ads.resources.macros[0].variants[0].content!)
    expect(graphs.filter((g: {type: string}) => g.type === 'symbol')).toHaveLength(3)
    v.library_anchors[2].source.placement.y += 1
    expect(convert(p).ads.resources.macros).toHaveLength(0)
    expect(convert(p).facts.emaDescriptionCount).toBe(0)
  })

  it('无代号的库端点只进连接记录，不生成编号', () => {
    const p = drive()
    const v = p.variants![0]
    Object.assign(v.symbol.pins[0], { label: '', unnamed: true, source_object: '17/0', source_slot: 1 })
    expect(symbolToEaShapes(v.symbol)!.pins.map(pin => pin.label)).toEqual(['PE', 'PE'])
    const { ads, ext } = convert(p)
    expect(ext.emaConnections[0].pins[0]).toMatchObject({ label: '', unnamed: true, object: '17/0', slot: 1 })
    expect(ads.resources.macros).toHaveLength(0)
  })

  it('按同一 EMA 的多线端口顺序和模板对应单线及总览，冲突时不关联', () => {
    const p = fromTemplates([['300/4/1', 'X1.1'], ['300/4/1', 'X1.3']])
    p.variants = [1, 2, 4].map((type, i) => {
      const master = ['SPECIAL/260/6', 'SPECIAL/236/2', 'SPECIAL/13/7'][i]
      const object = '17/' + i
      const source = { object, record: 'O17', master, placement: { x: 0, y: 0 }, plug: i ? 'X1' : '',
        designations: ['1', '3'], descriptions: ['B', 'A'], reason: 'missing master' }
      return {
        function_type: type, variant_id: 0, description: '', symbol: symbol10x20(), macro_source: { path: 'X.ema' },
        ema_functions: [{ object, master: master.split('/')[1], designation: '1;3', description: '',
          orientation: '', special: true, definition: ['300', '4', '1'], plug: source.plug }],
        library_anchors: [{ name: 'bus', source, applied: !i, slots: i ? [[0, 0, 1]] : [[0, -4, 4], [4, -4, 4]] }],
        unresolved: i ? [source] : [],
      }
    })
    const { facts, ext } = convert(p)
    expect(facts).toMatchObject({ groupedPortCount: 2, unresolvedReferenceCount: 2 })
    expect(ext.emaConnections[1].groupedPorts[0]).toMatchObject({ multilineObject: '17/0', terminals: ['X1.1', 'X1.3'] })
    const group = p.eplan_source!.part.function_templates[0][1]
    group[1] = '1'
    expect(convert(p).facts.groupedPortCount).toBe(0)
    group[1] = '4'
    p.variants[1].library_anchors![0].source.designations.reverse()
    p.variants[2].macro_source!.path = 'other.ema'
    expect(convert(p).facts.groupedPortCount).toBe(0)
  })

  function phaseDrive() {
    // XML lists group 2 first. The drawing places group 1 on top and
    // variant B enumerates all objects in the opposite order.
    const labels = ['U2', 'V2', 'W2', 'PE', 'U1', 'V1', 'W1', 'PE']
    const p = fromTemplates(labels.map(label => [label === 'PE' ? '1302/1/2' : '1302/1/1', label]))
    const src = p.eplan_source!
    const templates = src.part.function_templates
    templates.forEach((t, i) => {
      t.push(['pos', String(11 + i)])
      Object.assign(p.features[i].properties, { sourcePosition: String(11 + i), sourceTemplateIndex: String(i + 1),
        sourceDefinition: labels[i] === 'PE' ? '1302/1/2' : '1302/1/1' })
    })
    templates.unshift([['pos', '10'], ['functiondefcategory', '1303'], ['functiondefgroup', '1'], ['functiondefid', '1']])
    src.device_boxes = [{ template_index: 0, position: '10', definition: ['1303', '1', '1'] }]
    p.variants = [0, 1].map(variant_id => {
      const symbol = symbol10x20()
      symbol.prims = [{ Poly: { closed: true, fill: false, pts: [
        { x: 0, y: 20 }, { x: 28, y: 20 }, { x: 28, y: 0 }, { x: 0, y: 0 },
      ] } }]
      const order = variant_id ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7]
      symbol.pins = order.map(i => {
        const x = 4 + 6 * (i % 4), y = i < 4 ? 20 : 0, d = y ? -1 : 1
        symbol.prims.push(
          { Circle: { c: { x, y: y + 4*d }, r: 1, color: [255, 0, 255], fill: false } },
          { Path: { pts: [{ x, y: y + 3*d }, { x, y }], closed: false, fill: false, dashed: false,
            width: 0.25, color: [255, 0, 255] } },
        )
        return { label: labels[i], pos: { x, y } }
      })
      return { function_type: 1, variant_id, description: '', symbol, macro_source: { path: 'drive.ema' },
        ema_functions: [...order, 8].map(i => ({
          object: '17/' + i, special: true, plug: '', master: i === 8 ? '0' : '17',
          orientation: i < 4 ? '2' : '0', description: '', designation: labels[i] ?? '',
          definition: [i === 8 ? '1303' : '1302', '1', labels[i] === 'PE' ? '2' : '1'],
          ...(i === 8 && { device_frame: { x: 0, y: 0, width: 28, height: 20, mark: 'U' } }),
        })) }
    })
    return p
  }

  it('主视图覆盖全部功能行且各视图能唯一回指时，材料直接引用设备窗口宏', () => {
    const input = pkg({ parts: [phaseDrive()] })
    const map = (linkDeviceMacros?: boolean) => unpackAds(packAds(
      new AdsMapper({ emitMacros: true, emitExtensionRemark: false, linkDeviceMacros }).mapToAds(input)))
    const linked = map(), detached = map(false)
    expect(linked.resources.macros).toHaveLength(1)
    expect(linked.materials[0].macroRefKey).toBe(linked.resources.macros[0].refKey)
    expect(linked.resources.macros[0].category).toBe('WINDOW_MACRO')
    expect(detached.materials[0].macroRefKey).toBeUndefined()
    expect(detached.resources.macros).toEqual(linked.resources.macros)
    expect(detached.materials[0].otherAttributes).toEqual(linked.materials[0].otherAttributes)
    expect(validateAds(linked).errors).toEqual([])
  })

  it('按三相端子组匹配 PE，模板组顺序与图元枚举顺序均不决定归属', () => {
    const p = phaseDrive()
    const { ads, rows, ext, facts } = convert(p)
    expect(facts).toMatchObject({ windowPinCount: 16, uniqueWindowRowCount: 16, peGroupMatchCount: 4 })
    expect(rows.map((r: {linkPointIndex: string}) => r.linkPointIndex)).toEqual(['U2','V2','W2','PE','U1','V1','W1','PE'])
    const [a, b] = ext.emaConnections
    expect(a.windowPins[3]).toMatchObject({ featureRowId: 4, matchingRowCount: 1,
      peGroup: { sourcePosition: '14', phases: ['U2', 'V2', 'W2'] } })
    expect(b.windowPins[0]).toMatchObject({ featureRowId: 8, primaryPin: 7, matchingRowCount: 1,
      peGroup: { sourcePosition: '18', phases: ['U1', 'V1', 'W1'] } })
    expect(b.windowPins[4]).toMatchObject({ featureRowId: 4, primaryPin: 3 })
    const plain = new AdsMapper({ emitMacros: true, emitExtensionRemark: false }).mapToAds(pkg({parts:[p]}))
    expect(plain.resources.macros).toEqual(ads.resources.macros)
    expect(validateAds(plain).errors).toEqual([])
    expect(convert(p, false).ext.emaConnections[0].windowPins).toBeUndefined()
  })

  it('同号变体的 PE 图元分别指向所属材料键', () => {
    const parts = ['1', '2'].map(id => {
      const p = phaseDrive()
      p.eplan_source!.variant = { attributes: [['P_ARTICLE_VARIANT', id]], function_templates: [] }
      return p
    })
    const ads = new AdsMapper({ emitMacros: true }).mapToAds(pkg({ parts }))
    expect(validateAds(ads).errors).toEqual([])
    for (const [i, m] of ads.materials.entries()) {
      expect(m.refKey).toBe('mat::' + m.materialNo + '::variant::' + (i + 1))
      const key = JSON.parse(m.otherAttributes!).edzImport.windowMacroRefKey
      const macro = ads.resources.macros.find(item => item.refKey === key)!
      const links = JSON.parse(macro.variants[0].content!).extra.peRowLinks
      expect(links).toHaveLength(2)
      for (const link of links) expect(link.materialRefKey).toBe(m.refKey)
    }
  })

  it('模板位置重复、缺少佐证视图或三相端子顺序冲突时不分配 PE 行', () => {
    for (const cause of ['position', 'source', 'single', 'phase', 'conflict', 'description']) {
      const p = phaseDrive()
      const views = p.variants!
      if (cause === 'position') p.eplan_source!.part.function_templates[4].at(-1)![1] = '13'
      if (cause === 'source') delete p.features[3].properties.sourcePosition
      if (cause === 'description') views[1].ema_functions![0].description = 'other'
      const pins = views[1].symbol.pins
      if (cause === 'single') views.pop()
      if (cause === 'phase') [pins[1].pos, pins[2].pos] = [pins[2].pos, pins[1].pos]
      if (cause === 'conflict') {
        for (let i = 0; i < 4; i++) {
          const j = i + 4
          ;[pins[i].pos, pins[j].pos] = [pins[j].pos, pins[i].pos]
          views[1].ema_functions![i].orientation = '2'
          views[1].ema_functions![j].orientation = '0'
        }
      }
      const { ads, ext, facts } = convert(p)
      expect(facts.peGroupMatchCount, cause).toBe(0)
      for (const view of ext.emaConnections) {
        const repeated = view.windowPins.filter((l: {matchingRowCount: number}) => l.matchingRowCount === 2)
        expect(repeated, cause).toHaveLength(2)
        for (const link of repeated) expect(link.featureRowId, cause).toBeUndefined()
      }
      for (const v of ads.resources.macros[0].variants) expect(JSON.parse(v.content!).extra?.peRowLinks).toBeUndefined()
    }
  })

  it('ADS 校验拒绝 PE 引用互换、缺失或指向其他材料', () => {
    const { ads } = convert(phaseDrive())
    const v = ads.resources.macros[0].variants[0]
    const original = v.content!
    for (const cause of ['swap', 'missing', 'material', 'graph']) {
      const c = JSON.parse(original)
      const links = c.extra.peRowLinks
      if (cause === 'swap') [links[0].featureRowId, links[1].featureRowId] = [links[1].featureRowId, links[0].featureRowId]
      if (cause === 'missing') links.pop()
      if (cause === 'material') for (const link of links) link.materialRefKey = 'mat::foreign'
      if (cause === 'graph') links[0].graphId = 'foreign'
      v.content = JSON.stringify(c)
      expect(validateAds(ads).errors.join(), cause).toContain('peRowLinks')
    }
  })

  it('窗口宏跨视图按对象方向识别重复 PE，材料中两个 PE 不按出现顺序强行配对', () => {
    const p = drive()
    const b = structuredClone(p.variants![0])
    b.variant_id = 1
    b.symbol.pins.reverse()
    const records = b.ema_functions!
    b.ema_functions = [records[2], records[1], records[0], records[3]]
    p.variants!.push(b)
    const { ext, facts } = convert(p)
    const [a, second] = ext.emaConnections
    expect(facts).toMatchObject({ windowPinCount: 6, uniqueWindowRowCount: 2 })
    expect(a.windowPins[0]).toEqual({ graphId: 'Ap0', pin: 0, primaryPin: 0, featureRowId: 1, matchingRowCount: 1 })
    expect(second.windowPins).toEqual([
      { graphId: 'Bp0', pin: 0, primaryPin: 2, matchingRowCount: 2 },
      { graphId: 'Bp1', pin: 1, primaryPin: 1, matchingRowCount: 2 },
      { graphId: 'Bp2', pin: 2, primaryPin: 0, featureRowId: 1, matchingRowCount: 1 },
    ])
    records[0].description = 'conflicting signal'
    expect(convert(p).ext.emaConnections[1].windowPins[2].primaryPin).toBeUndefined()
    expect(convert(p, false).ext.emaConnections[0].windowPins).toBeUndefined()
  })

  it('端子逻辑和候选连接仅留作核对，状态和阻断点索引原样保留', () => {
    const p = drive()
    const v = p.variants![0]
    v.ema_functions![0].logic = { attributes: [['A1061', '1']], rows: [[['A161', '1'], ['A163', '2']]] }
    v.topology = {
      ports: v.symbol.pins.map((_, i) => ({ object: '17/' + i, slot: 1, direction: i === 2 ? 'Down' : 'Up' })),
      candidates: [[{ pin: 0 }, { junction: 0 }]], blocked: [[{ pin: 1 }, { pin: 2 }, [0]]],
      junction_links: [[['Down', 'Right']]], transfer_pins: [],
    }
    v.connections = { junctions: [{ kind: 'Corner', pos: { x: 4, y: -8 } }] }
    v.connection_markers = [{ kind: 'autoconnect break point', object: '42/1', position: { x: 10, y: -8 }, properties: {} }]
    const { ads, ext, facts } = convert(p)
    expect(facts).toMatchObject({ logicRowCount: 1, candidateSegmentCount: 1, blockedSegmentCount: 1 })
    expect(ext.emaConnections[0]).toMatchObject({
      topology: { candidates: v.topology.candidates, blocked: v.topology.blocked, junctionLinks: v.topology.junction_links },
      objects: v.ema_functions, bridges: [],
    })
    expect(ext.emaConnections[0].pins[2]).toMatchObject({ direction: 'Down', slot: 1, object: '17/2' })
    expect(JSON.parse(ads.resources.macros[0].variants[0].content!).wires).toEqual([])
    const result = new AdsMapper({ emitExtensionRemark: false, emitMacros: true }).mapToAds(pkg({ parts: [p] }))
    expect(JSON.parse(result.materials[0].otherAttributes!).edzImport).toBeUndefined()
  })

  it('沿转向点追踪的路径保留候选段顺序，重复 PE 不分配功能行', () => {
    const p = drive()
    const v = p.variants![0]
    v.topology = {
      ports: v.symbol.pins.map((_, i) => ({ object: '17/' + i, slot: 1, direction: i === 2 ? 'Down' : 'Up' })),
      candidates: [[{ junction: 0 }, { pin: 0 }], [{ junction: 1 }, { pin: 1 }], [{ junction: 0 }, { junction: 1 }]],
      junction_links: [[['Down', 'Right']], [['Down', 'Left']]], transfer_pins: [], blocked: [],
      routes: [{ from: 0, to: 1, segments: [0, 2, 1] }],
    }
    v.connections = { junctions: [{ pos: { x: 4, y: -8 } }, { pos: { x: 10, y: -8 } }] }
    const { ext, facts, ads } = convert(p)
    const [view] = ext.emaConnections
    expect(view.topology.routes).toEqual(v.topology.routes)
    expect(view.pins.map((t: { featureRowId?: number }) => t.featureRowId)).toEqual([1, undefined, undefined])
    expect(facts).toMatchObject({ candidateRouteCount: 1, routePinRowCount: 1, untracedSegmentCount: 0 })
    expect(JSON.parse(ads.resources.macros[0].variants[0].content!).wires).toEqual([])
    expect(convert(p, false).ext.emaConnections[0].topology.routes).toEqual(v.topology.routes)
    v.topology.routes = undefined
    v.topology.candidates.pop()
    v.topology.untraced = [{ reason: 'open', segments: [0] }, { reason: 'open', segments: [1] }]
    const partial = convert(p)
    expect(partial.facts).toMatchObject({ candidateRouteCount: 0, routePinRowCount: 0, untracedSegmentCount: 2 })
    expect(partial.ext.emaConnections[0].topology.untraced).toEqual(v.topology.untraced)
  })

  it('双端子的内部槽位可追溯到含空格代号，定义、槽位名称或模板冲突时不关联', () => {
    const p = fromTemplates([['1302/2/1', 'OUT 1 (1)\n'], ['1302/2/1', 'L1\nL1']])
    const symbol = symbol10x20()
    symbol.pins = ['OUT 1 (1)', 'OUT 1 (1)', 'L1', 'L1'].map((label, i) =>
      ({ label, pos: { x: 4, y: [0, 6, 20, 14][i] } }))
    p.variants = [{
      function_type: 1, variant_id: 0, description: '', symbol, macro_source: { path: 'out.ema' },
      ema_functions: ['OUT 1 (1);', 'L1;L1'].map((designation, i) => ({
        designation, object: '17/' + i, definition: ['1302', '2', '1'], special: true, master: '22',
        description: '', plug: '', orientation: i === 0 ? '0' : '2',
      })),
      topology: {
        ports: symbol.pins.map((_, i) =>
          ({ object: '17/' + Math.floor(i / 2), slot: 1 + i % 2, direction: i === 0 || i === 3 ? 'Up' : 'Down' })),
        candidates: [[{ pin: 1 }, { pin: 3 }]], routes: [{ from: 1, to: 3, segments: [0] }],
        junction_links: [], transfer_pins: [], blocked: [],
      },
    }]
    const { ext, facts } = convert(p)
    expect(facts.routePinRowCount).toBe(2)
    expect(ext.emaConnections[0].pins.map((t: { featureRowId?: number }) => t.featureRowId))
      .toEqual([undefined, 1, undefined, 2])
    p.variants[0].ema_functions![1].designation = 'L1;L2'
    expect(convert(p).facts.routePinRowCount).toBe(1)
    p.variants[0].ema_functions![0].definition[2] = '2'
    expect(convert(p).facts.routePinRowCount).toBe(0)
  })

  it('窗口宏拆分多行标注，保留旋转、锚点和终端图元 ID', () => {
    const p = drive()
    const v = p.variants![0]
    v.symbol.prims.push({ Text: { pos: { x: 5, y: 7 }, text: 'A & B\r\n\n<C>', size: 2, anchor: 'Right', angle: 90 } })
    const { ads, ext } = convert(p)
    const graphs = JSON.parse(ads.resources.macros[0].variants[0].content!).graphs
    expect(graphs[1]).toMatchObject({ id: 'Ag2', type: 'text' })
    expect(graphs[1].svg).toContain('text-anchor="end" transform="rotate(-90 5 7)"')
    expect(graphs[1].svg).toContain('>A &amp; B</text>')
    expect(graphs[2].id).toBe('Ag2_line3')
    expect(graphs[2].svg).toContain('transform="rotate(-90 10 7)"')
    expect(graphs[2].svg).toContain('&lt;C&gt;')
    expect(ext.emaConnections[0].windowPins[0].graphId).toBe('Ap0')
    // An extra line cannot mask a skipped source primitive.
    v.symbol.prims.push({ Field: { pos: { x: 0, y: 0 }, anchor: 'Left', size: 1, kind: 'Label' } })
    expect(convert(p).ads.resources.macros).toHaveLength(0)
  })

  it('虚线只写一次属性，原理图预览的文字旋转中心与编辑坐标一致', () => {
    const v = drive().variants![0]
    v.symbol.prims.push(
      { Line: { a: { x: 1, y: 1 }, b: { x: 3, y: 3 }, dashed: true } },
      { Path: { pts: [{ x: 0, y: 2 }, { x: 2, y: 4 }], width: 0.13, dashed: true, closed: false, fill: false } },
      { Text: { pos: { x: 2, y: 8 }, text: 'X1', anchor: 'Center', size: 1.3, angle: -90 } },
    )
    const { variant } = symbolVariant(v, 'A', '1', 'x')!
    const shapes = JSON.parse(variant.shapes!).shapes.filter((s: { type: string }) => s.type !== 'pin')
    const content = JSON.parse(variant.content!)
    expect(shapes.at(-1).svg).toContain('x="104" y="78"')
    expect(shapes.at(-1).svg).toContain('transform="rotate(90 104 78)"')
    expect(content.symbol).toBe('<g group-type="graph">' + shapes.map((s: { svg: string }) => s.svg).join('') + '</g>')
    for (const shape of shapes.slice(-3, -1)) {
      expect(shape.svg.match(/stroke-dasharray=/g)).toHaveLength(1)
      expect(shape.svg).toContain('stroke-dasharray="1,1"')
    }
  })

  it('ADS 校验识别三个位置的重复 SVG 属性，忽略引号、注释和不同元素间的同名属性', () => {
    const { ads } = convert(drive())
    const macro = ads.resources.macros[0].variants[0]
    const c = JSON.parse(macro.content!)
    const symbol = ads.resources.symbols[0].variants[0]
    const preview = JSON.parse(symbol.content!)
    const shapes = JSON.parse(symbol.shapes!)
    preview.symbol = `<g><!-- <line x="1" x="2"/> --><text x="1" title='x="a" x="b"'>x="3"</text><text x="2">ok</text></g>`
    symbol.content = JSON.stringify(preview)
    expect(validateAds(ads).errors).toEqual([])
    const bad = `<line stroke-dasharray="none" x1="4" stroke-dasharray = '1,1'/>`
    preview.symbol = `<g>${bad}</g>`
    symbol.content = JSON.stringify(preview)
    c.graphs[0].svg = bad
    macro.content = JSON.stringify(c)
    shapes.shapes[0].svg = bad
    symbol.shapes = JSON.stringify(shapes)
    const errors = validateAds(ads).errors
    expect(errors.filter(e => e.includes('重复属性 stroke-dasharray'))).toHaveLength(3)
  })

  it('源代号、接点图形或方向不匹配时放弃整个窗口宏', () => {
    const p = drive()
    const v = p.variants![0]
    v.ema_functions![1].designation = 'X1.1'
    expect(convert(p).facts.emaDescriptionCount).toBe(0)
    v.ema_functions![1].designation = 'PE'
    v.ema_functions![1].orientation = '2'
    expect(convert(p).ads.resources.macros).toHaveLength(0)
    v.ema_functions![1].orientation = '0'
    v.symbol.prims.pop()
    expect(convert(p).ads.resources.macros).toHaveLength(0)
  })

  it('变体冲突时不补说明，模板已有说明优先', () => {
    const p = drive()
    const other = structuredClone(p.variants![0])
    other.variant_id = 2
    other.ema_functions![0].description = 'AI'
    p.variants!.push(other)
    expect(convert(p).rows[0].linkPointDesc).toBe('')
    p.variants!.pop()
    p.eplan_source!.part.function_templates[0][4][1] = 'from part'
    expect(convert(p).rows[0].linkPointDesc).toBe('from part')
  })

  it('电位桥接按索引保留同名端点，拒绝越界和自环，断点不生成导线', () => {
    const p = drive()
    const v = p.variants![0]
    v.symbol.bridges = [[1, 2], [0, 3], [0, 0]]
    v.devices = [{ tag: 'K1', position: { x: 8, y: 12 }, symbol: { ...v.symbol, bridges: [[0, 2]] } }]
    v.connection_markers = [{ kind: 'autoconnect break point', object: '42/1', position: { x: 0, y: -8 }, properties: {} }]
    v.transfers = [{ object: '17/1', slot: 1, label: 'PE', target: '2', status: 'native bridge' }]
    const { ads, ext, facts } = convert(p)
    expect(facts).toMatchObject({ markerCount: 1, transferCount: 1, bridgeCount: 2 })
    expect(ext.emaConnections[0]).toMatchObject({ bridges: [[1, 2]], invalidBridgeCount: 2, transfers: v.transfers })
    expect(JSON.parse(ads.resources.macros[0].variants[0].content!).wires).toEqual([])
  })
})
