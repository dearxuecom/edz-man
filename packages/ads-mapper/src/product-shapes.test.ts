/**
 * 布局保真专项测试（A'-3）。
 *
 * 覆盖三处历史失真：
 * 1. 厂商线宽/颜色/虚线被丢 → 一律 0.25mm（西门子 0.010mm 细线被加粗 25 倍）
 * 2. 文本丢失（包围盒外 161 个）+ 字号被平台 `KKe`→`tE` 重置 18.75px
 * 3. 短线被源头 `MIN_LINE_MM` 无谓剔除（导入链并不做退化检查）
 */
import { describe, expect, it } from 'vitest'
import { fitSymbol, prim2dBounds } from './geometry.js'
import { prim2dToProductShapes, productShapesToSvgGroup } from './product-shapes.js'
import type { Prim2d, UserSymbol } from './types/intermediate.js'

/** 一条 10×20 的 Path（厂商细线 0.01mm）+ 一个包围盒外的 Center 文本 */
function vendorSymbol(): UserSymbol {
  return {
    name: 'S',
    library: 'EPLAN',
    prims: [
      { Path: { pts: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }, { x: 0, y: 20 }], closed: true, fill: false, width: 0.01, dashed: false } },
      { Path: { pts: [{ x: 0, y: 10 }, { x: 10, y: 10 }], closed: false, fill: false, width: 0.05, dashed: true } },
      // 几何包围盒是 x∈[0,10] y∈[0,20]；此文本 y=-2 在外
      { Text: { pos: { x: 5, y: -2 }, text: '2', size: 2, anchor: 'Center' } },
      { Text: { pos: { x: 1, y: 5 }, text: '1', size: 2, anchor: 'Left' } },
    ],
    pins: [],
  } as unknown as UserSymbol
}

describe('fitSymbol 透传厂商样式', () => {
  it('线宽随拟合同比缩放，不被抹成默认 0.25', () => {
    const fit = fitSymbol(vendorSymbol(), 10, 20)!
    expect(fit.scale).toBeCloseTo(1, 9)
    const polys = fit.prims.filter((p) => p.type === 'polyline')
    expect(polys).toHaveLength(2)
    expect(polys[0].width).toBeCloseTo(0.01, 9)
    expect(polys[1].width).toBeCloseTo(0.05, 9)
    expect(polys[1].dashed).toBe(true)
  })

  it('包围盒外的文本不再被裁掉', () => {
    const fit = fitSymbol(vendorSymbol(), 10, 20)!
    const texts = fit.prims.filter((p) => p.type === 'text')
    expect(texts).toHaveLength(2)
    expect(texts.map((t) => (t as { text: string }).text).sort()).toEqual(['1', '2'])
  })

  it('文本不进包围盒，故保留外部文本不影响居中', () => {
    const fit = fitSymbol(vendorSymbol(), 10, 20)!
    const b = prim2dBounds(fit.prims)!
    expect(b.maxY - b.minY).toBeCloseTo(20, 9)
    expect(b.maxX - b.minX).toBeCloseTo(10, 9)
  })

  it('厂商 anchor 透传', () => {
    const fit = fitSymbol(vendorSymbol(), 10, 20)!
    const texts = fit.prims.filter((p) => p.type === 'text') as Array<{ anchor?: string; text: string }>
    expect(texts.find((t) => t.text === '2')?.anchor).toBe('Center')
    expect(texts.find((t) => t.text === '1')?.anchor).toBe('Left')
  })
})

describe('prim2dToProductShapes：单位与样式', () => {
  const prims: Prim2d[] = [
    { type: 'line', a: [1, 2], b: [3, 4], width: 0.01 },
    { type: 'polyline', pts: [[0, 0], [2, 0], [2, 2]], width: 0.05, dashed: true, color: [255, 0, 0] },
    { type: 'circle', c: [5, 5], r: 1, width: 0.02 },
    { type: 'rect', min: [0, 0], max: [4, 6] },
    { type: 'text', pos: [7, 8], text: '2', size: 2, anchor: 'Center' },
  ]

  it('坐标 mm → px（×5）', () => {
    const s = prim2dToProductShapes(prims)
    expect(s[0].startPoint).toEqual([5, 10])
    expect(s[0].endPoint).toEqual([15, 20])
    expect(s[2].center).toEqual([25, 25])
    expect(s[2].radius).toBe(5)
    expect(s[3].position).toEqual([0, 0])
    expect(s[3].size).toEqual([20, 30])
  })

  it('描边宽 mm → px（×5），厂商细线不被加粗', () => {
    const s = prim2dToProductShapes(prims)
    expect(s[0].attrs!['stroke-width']).toBeCloseTo(0.05, 9) // 0.01mm × 5
    expect(s[1].attrs!['stroke-width']).toBeCloseTo(0.25, 9) // 0.05mm × 5
    expect(s[2].attrs!['stroke-width']).toBeCloseTo(0.1, 9)
    // 未给 width 时回落平台默认 0.25mm = 1.25px
    expect(s[3].attrs!['stroke-width']).toBeCloseTo(1.25, 9)
  })

  it('颜色与虚线透传', () => {
    const s = prim2dToProductShapes(prims)
    expect(s[1].attrs!.stroke).toBe('#ff0000')
    expect(s[1].attrs!['stroke-dasharray']).not.toBe('none')
    expect(s[0].attrs!['stroke-dasharray']).toBe('none')
  })

  it('每项都带 transform / macroInfo（iu.fromJson 必需）', () => {
    for (const s of prim2dToProductShapes(prims)) {
      expect(s.transform).toBeTypeOf('object')
      expect(s.transform.rotate).toBe(0)
      expect(s.macroInfo).toEqual({})
    }
  })

  it('不含 svg 字段 ⇒ iX 走 r===0 原样透传分支', () => {
    for (const s of prim2dToProductShapes(prims)) expect(s.svg).toBeUndefined()
  })
})

describe('prim2dToProductShapes：文本保真', () => {
  it('字号 mm → px 用 ×7.5（VC），不是 ×5', () => {
    const s = prim2dToProductShapes([{ type: 'text', pos: [0, 0], text: '2', size: 2 }])
    expect(s[0].attrs!.fontSize).toBe('15px') // 2mm × 7.5，而非平台硬写的 18.75px
  })

  it('Center 锚点 → dxfTextAlign.h=center + textAlign=center', () => {
    const s = prim2dToProductShapes([{ type: 'text', pos: [0, 0], text: '2', size: 2, anchor: 'Center' }])
    expect(s[0].dxfTextAlign).toEqual({ h: 'center', v: 'flex-end' })
    expect(s[0].attrs!.textAlign).toBe('center')
  })

  it('Left 锚点 → left', () => {
    const s = prim2dToProductShapes([{ type: 'text', pos: [0, 0], text: '1', size: 2, anchor: 'Left' }])
    expect(s[0].dxfTextAlign!.h).toBe('left')
  })

  it('autoWrap:false + isDxfText:true ⇒ 走 DOM 实测，不硬写 size', () => {
    const s = prim2dToProductShapes([{ type: 'text', pos: [0, 0], text: '2', size: 2 }])
    expect(s[0].autoWrap).toBe(false)
    expect(s[0].isDxfText).toBe(true)
    expect(s[0].size).toBeUndefined()
  })

  it('带齐 ma.fromJson 必需的 wrapperAttrs / borderAttrs', () => {
    const s = prim2dToProductShapes([{ type: 'text', pos: [0, 0], text: '2', size: 2 }])
    expect(s[0].wrapperAttrs).toEqual({
      paddingLeft: '0px', paddingRight: '0px', paddingTop: '0px', paddingBottom: '0px',
    })
    expect(s[0].borderAttrs).toEqual({ stroke: 'none', fill: 'none' })
  })

  it('空文本丢弃', () => {
    expect(prim2dToProductShapes([{ type: 'text', pos: [0, 0], text: '  ', size: 2 }])).toHaveLength(0)
  })
})

describe('prim2dToProductShapes：短线策略', () => {
  const short: Prim2d[] = [
    { type: 'line', a: [0, 0], b: [0.05, 0] },  // 0.05mm < 旧守卫 0.1mm
    { type: 'line', a: [1, 1], b: [1, 1] },     // 零长
    { type: 'polyline', pts: [[0, 0], [0.02, 0]] },
  ]

  it('默认保留 <0.1mm 短线（导入链不做退化检查）', () => {
    const s = prim2dToProductShapes(short)
    expect(s).toHaveLength(2) // 短线 + 短折线保留，零长线剔除
    expect(s[0].type).toBe('line')
    expect(s[1].type).toBe('polyline')
  })

  it('零长线始终剔除', () => {
    const s = prim2dToProductShapes([{ type: 'line', a: [2, 2], b: [2, 2] }])
    expect(s).toHaveLength(0)
  })

  it('minLineMm 可显式恢复旧行为', () => {
    const s = prim2dToProductShapes(short, { minLineMm: 0.1 })
    expect(s).toHaveLength(1) // 只剩 polyline（折线不受该守卫约束）
    expect(s[0].type).toBe('polyline')
  })
})

describe('productShapesToSvgGroup：content.symbol 仍写 mm', () => {
  it('px 反算回 mm，字号用 ÷7.5', () => {
    const shapes = prim2dToProductShapes([
      { type: 'line', a: [1, 2], b: [3, 4], width: 0.01 },
      { type: 'text', pos: [7, 8], text: '2', size: 2, anchor: 'Center' },
    ])
    const svg = productShapesToSvgGroup(shapes)
    expect(svg).toContain('x1="1"')
    expect(svg).toContain('y2="4"')
    expect(svg).toContain('stroke-width="0.01"')
    expect(svg).toContain('font-size="2"')
    expect(svg).toContain('text-anchor="middle"')
    expect(svg.startsWith('<g group-type="graph">')).toBe(true)
  })

  it('文本 XML 转义', () => {
    const shapes = prim2dToProductShapes([{ type: 'text', pos: [0, 0], text: 'a<b&c', size: 2 }])
    expect(productShapesToSvgGroup(shapes)).toContain('a&lt;b&amp;c')
  })
})

describe('EMA 面板方向', () => {
  it('EMA 沿用解码器的 Y 轴，普通库符号继续翻转', () => {
    const source = vendorSymbol()
    const point = (key: string) => fitSymbol({ ...source, key }, 10, 20)!.prims[3]
    expect(point('user:ema:example.ema:6:0')).toMatchObject({ pos: [1, 5] })
    expect(point('user:other')).toMatchObject({ pos: [1, 15] })
  })

  it('产品文字以像素锚点旋转，SVG 以毫米锚点旋转，虚线间距同步换算', () => {
    const shapes = prim2dToProductShapes([
      { type: 'text', text: 'A\nB', pos: [10, 2], size: 2, angle: 90 },
      { type: 'line', a: [0, 0], b: [10, 10], dashed: true, width: 0.1 },
    ])
    expect(shapes[0].transform).toMatchObject({ rotate: -90, originX: 50, originY: 10 })
    expect(shapes[1].position).toEqual([62.5, 10])
    const t = shapes[1].transform
    expect(t.a * 62.5 + t.c * 10 + t.e).toBeCloseTo(62.5)
    expect(t.b * 62.5 + t.d * 10 + t.f).toBeCloseTo(10)
    const svg = productShapesToSvgGroup(shapes)
    expect(svg).toContain('rotate(-90 12.5 2)')
    expect(shapes[2].attrs!['stroke-dasharray']).toBe('1.5,1.5')
    expect(svg).toContain('stroke-dasharray="0.3,0.3"')
  })
})
