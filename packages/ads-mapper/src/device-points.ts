import type { FeatureTarget } from './feature-map.js'
import type { Feature, Part } from './types/intermediate.js'

// Name-only leaves verified against system-catalog.json in the tests. Numeric
// ids are for offline validation only. Bare 设备连接点 is ambiguous.
function leaf(featureId: number, path: string[], name: string): FeatureTarget {
  return { featureId, featureDefinition: name, featurePath: ['电气工程', ...path, name],
    leaf: true, symbolName: '', symbolLibraryName: '', symbolId: 0 }
}
const device = ['电气工程的特殊功能', '设备连接点', '设备连接点']
const devices = new Map([
  ['1', leaf(4134, device, '设备连接点，常规')],
  ['2', leaf(3772, device, 'PE 设备连接点')],
  ['3', leaf(3771, device, 'N 设备连接点')],
])
const plc = ['PLC/总线', 'PLC连接点']
const io = [...plc, 'PLC连接点，I/O，1连接']
const card = [...plc, 'PLC连接点，卡电源，1个连接']
const supply = [...plc, 'PLC连接点，电源，1个连接']
const regular = leaf(3488, io, 'PLC 连接点, 常规')
const plcTargets = new Map([
  ['1/1', regular],
  ['1/2', leaf(3487, io, 'PLC 连接点, 数字输入')],
  ['1/3', leaf(3489, io, 'PLC 连接点, 数字输出')],
  ['1/4', leaf(3490, io, 'PLC 连接点, 模拟输入')],
  ['1/5', leaf(3491, io, 'PLC 连接点, 模拟输出')],
  ['1/6', leaf(3935, io, 'PLC 连接点, 多功能')],
  ['2/4', leaf(3492, card, 'PLC 连接点, PLC卡电源(未定义)')],
  ['2/5', leaf(3940, card, 'PLC 连接点, PLC卡电源(L)')],
  ['2/6', leaf(3941, card, 'PLC 连接点, PLC卡电源(M)')],
  ['3/5', leaf(3952, supply, 'PLC 连接点, PLC电源(L)')],
  ['3/6', leaf(3953, supply, 'PLC 连接点, PLC电源(M)')],
  ['4/1', leaf(3496, [...plc, 'PLC连接点，网络/总线电缆'], '网络电缆连接点/总线电缆连接点, 常规')],
  ['99/0', regular],
])
const no = ['线圈，触点和保护电路', '常开触点', '常开触点，2个连接点']
const nc = ['线圈，触点和保护电路', '常闭触点', '常闭触点，2个连接点']
const specialNo = leaf(3534, no, '常开触点,常规')
const specialNc = leaf(3557, nc, '常闭触点,常规')
const mainNo = leaf(3437, no, '常开触点,主触点')

export function devicePointName([category, group, id]: string[]): string | undefined {
  if (category === '1302' && group === '1') return devices.get(id)?.featureDefinition
}

export function isDevicePoint(name: string | undefined): boolean {
  return [...devices.values()].some(t => t.featureDefinition === name)
}

export function isSourcePoint(name: string | undefined): boolean {
  return [...plcTargets.values(), specialNo, specialNc, mainNo].some(t => t.featureDefinition === name)
}

interface TemplateMatch {
  target: FeatureTarget | null
  approximate: boolean
  connection: boolean
  definition: string
  description: string
}

/** Match the reader's document order AND designation, including duplicate PE.
 * A null target explicitly vetoes keyword guesses for invalid designations. */
export function templateTargets(part: Part): Map<Feature, TemplateMatch> {
  const matches = new Map<Feature, TemplateMatch>()
  const source = part.eplan_source
  if (!source) return matches
  const scope = source.variant?.function_templates.length ? source.variant : source.part
  const physical = new Set(part.connection_points?.map(c => c.pin))
  let index = 0
  for (const attrs of scope.function_templates) {
    const get = (key: string) => attrs.find(([k]) => k.toLowerCase() === key)?.[1] ?? ''
    const raw = get('connectiondesignation')
    const designation = raw.trim()
    if (!designation) continue
    const f = part.features[index++]
    if (!f || f.index !== index - 1 || f.feature_type !== 'function-template' || !f.pins?.length) continue
    const terminal = get('terminalnr').trim()
    const pin = terminal ? terminal + '.' + designation : designation
    if (pin.split(/\s+/).join(' ') !== f.pins.join(' ')) continue
    const category = get('functiondefcategory').trim()
    const group = get('functiondefgroup').trim()
    const id = get('functiondefid').trim()
    const key = group + '/' + id
    const desc = get('connectiondescription').trim()
    const description = desc.includes('@') ? f.name : desc
    const connection = category === '1302' || category === '300'
    const match = (target: FeatureTarget | null, approximate = false) =>
      matches.set(f, { target, approximate, connection, description, definition: category + '/' + key })
    if (connection && /^\.+$/.test(designation)) {
      match(null)
    } else if (category === '1302' && f.properties.kind === 'Generic') {
      const target = devices.get(id)
      const slots = raw.split(/\r?\n|¶/).map(s => s.trim())
      const first = slots[0]
      if (!target || !first || (id === '2' && first.toUpperCase() !== 'PE') ||
          (id === '3' && first.toUpperCase() !== 'N')) { match(null); continue }
      if (group === '1' && slots.length === 1 && !/\s/.test(pin)) {
        match(target)
      } else if (group === '2' && !terminal && (
        (slots.length === 2 && (!slots[1] || slots[1] === first)) ||
        (slots.length === 1 && physical.has(first))
      )) {
        // The two-ended leaf is ambiguous in ADS. Preserve each supplied
        // designation and leave the unfilled slot in the source evidence.
        match(target, true)
      } else match(null)
    } else if (category === '300' && !/[\s¶]/.test(pin)) {
      const target = plcTargets.get(key)
      if (!target) continue
      const power = group === '2' || group === '3'
      const concordant = id === '5' ? /^\d*L\+?$/i.test(description) : /^\d*M$/i.test(description)
      if (power && (id === '4' || !concordant)) {
        // FE does not establish PE. Do not infer power polarity from an id alone.
        match(group === '2' ? plcTargets.get('2/4')! : regular, true)
      } else match(target, group === '99' || group === '4')
    } else if (key === '1/6' && (category === '201' || category === '202')) {
      // IEC special contacts x7/x8 and x5/x6. The delay mode is unknown.
      const [a, b] = f.pins
      const valid = f.pins.length === 2 && (category === '201' ? /^\d+7$/ : /^\d+5$/).test(a) &&
        String(Number(a) + 1) === b
      match(valid ? (category === '201' ? specialNo : specialNc) : null, true)
    } else if (!category && /^(1¶2|3¶4|5¶6)$/.test(pin) && /\bcontactor\b/i.test(part.name ?? '')) {
      match(mainNo, true)
    }
  }
  return matches
}
