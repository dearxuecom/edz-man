import { describe, expect, it } from 'vitest'
import { resolvePlcAttribute } from './ema-plc-attribute.js'

// Test-only codes. No target attribute number is baked into the mapper.
const entry = { name: 'PLC 地址', code: 91001, sourceObjectName: '设备' }
const model = (code: number) => ({ symbolId: 310, name: 'B',
  content: { attributeTextGroups: [{ texts: [{ code, name: 'PLC Address' }] }] } })

describe('目标 PLC 属性字典', () => {
  it('允许清单或成功响应，按宿主和精确名称匹配', () => {
    expect(resolvePlcAttribute({ code: 200, data: [entry, entry, { ...entry, code: 91002, name: 'PLC 起始地址' }] })).toEqual(entry)
    expect(resolvePlcAttribute([{ ...entry, sourceObjectName: '功能', categoryName: 'PLC', name: '地址' }])?.code).toBe(91001)
    expect(resolvePlcAttribute(undefined, [model(91001)])?.code).toBe(91001)
  })
  it('忽略其他符号和不完整模型，拒绝字典或变体间歧义', () => {
    expect(resolvePlcAttribute(undefined, [{ ...model(91001), symbolId: 160 }, { ...model(91001), content: 'bad' }])).toBeUndefined()
    expect(() => resolvePlcAttribute([entry, { ...entry, code: 91002 }])).toThrow(/不唯一/)
    expect(() => resolvePlcAttribute([entry], [model(91002)])).toThrow(/不唯一/)
  })
  it('拒绝其他宿主、只读属性、其他地址和空响应', () => {
    for (const patch of [{ sourceObjectName: '页' }, { name: 'PLC 符号地址' }, { name: 'PLC 地址概览' },
      { name: '地址' }, { name: '功能文本' }, { readOnly: true }, { isReadOnly: '1' }]) {
      expect(() => resolvePlcAttribute([{ ...entry, ...patch }])).toThrow()
    }
    for (const data of [[], {}, { code: 400, data: [entry] }]) expect(() => resolvePlcAttribute(data)).toThrow()
  })
  it('不接受 EPLAN 属性号、原有 ADS 属性号或数据库 id', () => {
    for (const code of [undefined, '3003', 3004, 3007, 3301, 3316, 4000, 20400, -1, 0, 1.5, '12.3', '1e4']) {
      expect(() => resolvePlcAttribute([{ ...entry, code, id: 91001 }])).toThrow()
    }
  })
})
