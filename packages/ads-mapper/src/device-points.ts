import type { EdzFunctionDetail, EdzFunctionMeaning, EdzImportExtension } from './report.js'
import type { DualWindow } from './ema-dual.js'
import { macroVariantLetter } from './representation.js'
import type { FeatureTarget } from './feature-map.js'
import type { EplanVariant, Feature, Part } from './types/intermediate.js'
import type { AdsMacroVariant, AdsMacroVariantContent, AdsMaterialFeatureItem, AdsPictureVariant, AdsSymbolPin } from './types/ads.js'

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
  ['4', leaf(3773, device, 'SH 设备连接点')],
])

// The plug definition and its contacts form one group. A combined contact
// describes both sides, but still has only one manufacturer designation.
const plugPath = ['端子和插头', '插头定义', '插头定义']
const contactPath = ['端子和插头', '插针', '插针，2个连接点']
const connectors = new Map([
  ['103/1/1', { main: leaf(3913, plugPath, '插头定义，公插针和母插针'),
    contact: '101/2/1', symbol: 'XBS', earth: '101/2/2', pe: leaf(3861, contactPath, 'PE公插针和母插针') }],
  ['103/1/2', { main: leaf(3912, plugPath, '插头定义，公插针'),
    contact: '101/2/4', symbol: 'XSD', earth: '101/2/6', pe: leaf(3860, contactPath, 'PE公插针，2个连接点') }],
  ['103/1/3', { main: leaf(3914, plugPath, '插头定义，母插针'),
    contact: '101/2/5', symbol: 'XBD', earth: '101/2/7', pe: leaf(3862, contactPath, 'PE母插针，2个连接点') }],
])
const plc = ['PLC/总线', 'PLC连接点']
const io = [...plc, 'PLC连接点，I/O，1连接']
const card = [...plc, 'PLC连接点，卡电源，1个连接']
const supply = [...plc, 'PLC连接点，电源，1个连接']
const regular = leaf(3488, io, 'PLC 连接点, 常规')
const networkPath = [...plc, 'PLC连接点，网络/总线电缆']
const network = leaf(3496, networkPath, '网络电缆连接点/总线电缆连接点, 常规')
export const switchPort = leaf(3956, networkPath, '网络电缆连接点/总线电缆连接点, 开关连接点')
const doublePlc = leaf(3936, [...plc, 'PLC连接点，2个连接点'], 'PLC 连接点，常规，2个连接点')
const variablePlc = leaf(3949, [...plc, 'PLC连接点，可变'], 'PLC 连接点，常规，可变')
const cardPe = leaf(3943, card, 'PLC 连接点, PLC卡电源(PE)')
const supplyPe = leaf(3954, supply, 'PLC 连接点, PLC电源(PE)')
const cardL = leaf(3940, card, 'PLC 连接点, PLC卡电源(L)')
const supplyL = leaf(3952, supply, 'PLC 连接点, PLC电源(L)')
const cardNeutral = leaf(3942, card, 'PLC 连接点, PLC卡电源(N)')
const cardUnspecified = leaf(3492, card, 'PLC 连接点, PLC卡电源(未定义)')
const cardMinus = leaf(3939, card, 'PLC 连接点, PLC卡电源(-)')
const cardPlus = leaf(3938, card, 'PLC 连接点, PLC卡电源(+)')
const supplyMinus = leaf(3951, supply, 'PLC 连接点, PLC电源(-)')
// 天线 occurs at three levels in the ADS tree. Only the symbol pair is portable.
const antenna = { ...leaf(3760, ['电缆/天线', '天线', '天线'], '天线'),
  symbolLibraryName: 'IEC_SYS_Symbol', symbolName: 'ANT', symbolId: 1019 }
const plcTargets = new Map([
  ['1/1', regular],
  ['1/2', leaf(3487, io, 'PLC 连接点, 数字输入')],
  ['1/3', leaf(3489, io, 'PLC 连接点, 数字输出')],
  ['1/4', leaf(3490, io, 'PLC 连接点, 模拟输入')],
  ['1/5', leaf(3491, io, 'PLC 连接点, 模拟输出')],
  ['1/6', leaf(3935, io, 'PLC 连接点, 多功能')],
  ['2/2', cardL],
  ['2/3', cardNeutral],
  ['2/4', cardUnspecified],
  ['2/5', cardL],
  ['2/6', leaf(3941, card, 'PLC 连接点, PLC卡电源(M)')],
  ['3/2', supplyL],
  ['3/4', leaf(3495, supply, 'PLC 连接点, PLC电源(未定义)')],
  ['3/5', supplyL],
  ['3/6', leaf(3953, supply, 'PLC 连接点, PLC电源(M)')],
  ['4/1', network],
  ['99/0', regular],
])
const no = ['线圈，触点和保护电路', '常开触点', '常开触点，2个连接点']
const nc = ['线圈，触点和保护电路', '常闭触点', '常闭触点，2个连接点']
const specialNo = leaf(3534, no, '常开触点,常规')
const specialNc = leaf(3557, nc, '常闭触点,常规')
const mainNo = leaf(3437, no, '常开触点,主触点')
const delayedNo = { ...leaf(3536, no, '常开触点,断开延时'),
  symbolName: 'SOV', symbolId: 402, symbolLibraryName: 'IEC_SYS_Symbol' }
const delayedNc = { ...leaf(3559, nc, '常闭触点,断开延时'),
  symbolName: 'OOV', symbolId: 424, symbolLibraryName: 'IEC_SYS_Symbol' }

// Keep an explicit slot count even when the role and geometry can both be exported.
export function dualDescription(id: string) {
  const role = devices.get(id)
  if (role && id !== '1') return role.featureDefinition + ',2 个连接点'
}

export function devicePointName([category, group, id]: string[]): string | undefined {
  if (category === '1302' && group === '1') return devices.get(id)?.featureDefinition
}

export function isDevicePoint(name: string | undefined): boolean {
  return [...devices.values()].some(t => t.featureDefinition === name)
}

export function isConnectorDefinition(name: string | undefined): boolean {
  return !!name && [...connectors.values()].some(c => c.main.featureDefinition === name)
}

export function isSourcePoint(name: string | undefined): boolean {
  return [...plcTargets.values(), switchPort, doublePlc, variablePlc, cardPe, supplyPe, cardPlus, cardMinus, supplyMinus,
    specialNo, specialNc, delayedNo, delayedNc, mainNo].some(t => t.featureDefinition === name)
}

interface TemplateMatch {
  target: FeatureTarget | null
  approximate: boolean
  connection: boolean
  definition: string
  description: string
  symbolOnly?: 'DCP2' | 'ANT'
  featureDesc?: string
  detail?: EdzFunctionMeaning
  labels?: string[]
  plug?: string
  placeholder?: boolean
}

export function sourceTemplates(part: Part) {
  const source = part.eplan_source
  const templates = source?.variant?.function_templates.length ? source.variant.function_templates :
    source?.part.function_templates ?? []
  const records = templates.map(fields)
  const positions = new Set<string>()
  const duplicate = new Set<string>()
  for (const t of records) {
    if (positions.has(t.position)) duplicate.add(t.position)
    positions.add(t.position)
  }
  for (const t of records) if (duplicate.has(t.position)) t.unique = false
  return records
}

function fields(attrs: [string, string][]) {
  const props = new Map(attrs.map(([k, v]) => [k.toLowerCase(), v]))
  const get = (key: string) => props.get(key)?.trim() ?? ''
  const definition = ['category', 'group', 'id'].map(s => get('functiondef' + s))
  return { definition, position: get('pos'), plug: get('terminalnr'),
    raw: props.get('connectiondesignation') ?? '', desc: get('connectiondescription'), description: get('description'),
    unique: props.size === attrs.length && !!get('pos'), forbidMain: get('notallowedasmainfunction') === '1' }
}

/** Recover only complete plug groups omitted by OpenECraft's designation
 * filter. An empty result rejects a malformed group without name inference.
 * Mixed or already normalized sets continue through the normal mapper. */
export function connectorTemplates(part: Part) {
  const source = sourceTemplates(part)
  if (!source.length || source.some(t => !['101', '103'].includes(t.definition[0])) ||
      part.features.some(f => f.feature_type === 'terminal' || f.feature_type === 'function-template')) return
  const group = connectors.get(source[0].definition.join('/'))
  if (!group || source[0].plug || source.length < 2) return []
  const labels = new Set<string>()
  const rows: { row: AdsMaterialFeatureItem; target?: FeatureTarget }[] = []
  for (const [i, t] of source.entries()) {
    if (!t.unique || t.raw.trim()) return []
    const row: AdsMaterialFeatureItem = { id: i + 1, isMainFunction: i === 0 && !t.forbidMain, linkPointIndex: null }
    if (t.description) row.featureDesc = t.description
    if (t.desc) row.linkPointDesc = t.desc
    if (i === 0) {
      row.featureDefinition = group.main.featureDefinition
      rows.push({ row, target: group.main })
      continue
    }
    // In a 101 contact terminalNr identifies the contact itself, unlike
    // the plug prefix attached to a PLC's connectionDesignation.
    const label = t.plug
    if (!label || labels.has(label.toUpperCase())) return []
    labels.add(label.toUpperCase())
    row.linkPointIndex = label
    const code = t.definition.join('/')
    if (code === group.earth && /^PE$/i.test(label)) {
      row.featureDefinition = group.pe.featureDefinition
      rows.push({ row, target: group.pe })
    } else if (code === group.contact && /^\d+$/.test(label)) {
      // Each ordinary contact name occurs twice in the ADS tree.
      // Select the exact system symbol without exporting a duplicate name.
      row.symbolLibraryName = 'IEC_SYS_Symbol'
      row.symbolName = group.symbol
      rows.push({ row })
    } else return []
  }
  return rows
}

// The reader links numbered templates to their exact XML index. A position
// alone cannot distinguish two variants or two repeated terminal labels.
export function verifiedTemplate(f: Feature, index: number, t: ReturnType<typeof fields>) {
  return t.unique && f.properties.sourceTemplateIndex === String(index) &&
    f.properties.sourcePosition === t.position && f.properties.sourceDefinition === t.definition.join('/')
}

// A switch port is one logical socket. "1-8" and "CTS/RTS/GND/RXD/TXD"
// are literal designations. An absent designation leaves only the plug.
function validSwitchPort(t: ReturnType<typeof fields>) {
  return t.unique && !!t.plug && !/[;¶\r\n]/.test(t.plug + t.raw) &&
    !/^\.+$/.test(t.plug) && !/^\.+$/.test(t.raw.trim())
}

const dcPositive = /^(?:(?:L[12] )?24 ?V(?:_P\d+|\*)?|\+)$/

// A /7 alone cannot select a polarity. Hirschmann uses it for 0V, N
// and dual-rated N/-. Check the companion pin within the same variant.
function powerPoint(t: ReturnType<typeof fields>, source: ReturnType<typeof sourceTemplates>) {
  const { plug, raw, desc, definition: [, group, id] } = t
  const pin = raw.trim()
  if (!pin || /[;¶\s]/.test(plug + raw) || /^\.+$/.test(pin) || /^\.+$/.test(plug)) return
  const at = (designation: string) => source.filter(s => s.plug === plug && s.raw.trim() === designation)
  if (at(pin).length !== 1) return
  if (id === '5') {
    if (dcPositive.test(desc)) return cardPlus
    const returns = at('2')
    if (desc === 'L/+' && plug && pin === '1' && returns.length === 1 && returns[0].unique &&
        returns[0].definition.join('/') === '300/2/7' && returns[0].desc === 'N/-') return cardUnspecified
    return
  }
  if (id === '1') {
    // idx1 can say "n.c." even on R1_in. Preserve connectiondescription.
    if (/^(?:n\.c\.|R\d+_(?:in|out))$/.test(desc)) return cardUnspecified
    return
  }
  if (/^0 ?V(?:_P\d+| GND)?$/.test(desc)) return group === '2' ? cardMinus : supplyMinus
  if (!plug || pin !== '2') return
  const mates = at('1')
  if (mates.length !== 1 || !mates[0].unique) return
  const code = mates[0].definition.join('/')
  const pair = mates[0].desc
  if (group === '3' && code === '300/1/2' && pair === 'DI+' && desc === 'DI-') return supplyMinus
  if (group === '2' && code === '300/2/5') {
    if (pair === 'L' && desc === 'N') return cardNeutral
    if (pair === 'L/+' && desc === 'N/-') return cardUnspecified
  }
}

// Check the owner's multiline O17 objects independently of drawing export.
// Variable device and PLC points use the primary view. A power pin can occur only in
// another representation. Reject ambiguous objects before comparing codes.
function evidence(part: Part, t: ReturnType<typeof fields>, master: string) {
  const slots = t.raw.split(/\r?\n|¶/).map(s => s.trim())
  const [category, group] = t.definition
  const primaryOnly = group === '99' && (category === '300' || category === '1302')
  const objects = (part.variants ?? [])
    .filter(v => v.function_type === 1 && (!primaryOnly || v.variant_id === 0))
    .flatMap(v => (v.ema_functions ?? [])
      .filter(o => o.special && o.master === master && o.plug === t.plug &&
        o.designation.split(';', 1)[0].trim() === slots[0])
      .map(o => ({ o, variantId: v.variant_id })))
  if (objects.length !== 1) return
  const [{ o, variantId }] = objects
  if (!o.object || o.definition.join('/') !== t.definition.join('/')) return
  const match = { variantId, object: o.object }
  if (master === '0') {
    // The empty slots of an enclosing box may be serialized as ";;;;".
    if (/^;*$/.test(o.designation) && /^;*$/.test(o.description) &&
        part.source_number && o.part_reference === part.source_number) return match
    return
  }
  const labels = o.designation.split(';').map(s => s.trim())
  if (master === '23') {
    if (o.designation === t.raw + ';' && o.description === t.desc + ';') return match
  } else if (master === '22') {
    // An omitted designation can refer to a shared label. Keep the original
    // multiplicity even when the drawing labels both physical ends.
    if (labels.length === 2 && labels[1] === (slots[1] ?? slots[0])) return match
  } else if (slots.join(';') === labels.join(';') &&
      (t.desc.replace(/\r?\n|¶/g, ';') === o.description ||
        (!t.desc && group === '99' && o.description === ';'.repeat(slots.length - 1)))) {
    return match
  }
}

// ZHe resolves a material's symbol before its definition. Keep the symbol
// on the independent drawing and use the unique name on the material only
// if the two physical ends survive outside the optional source remarks.
export function typedDevicePoint(detail: EdzFunctionDetail, row: AdsMaterialFeatureItem,
  windows: AdsMacroVariant[], dual?: DualWindow, library?: { refKey: string; resource: AdsPictureVariant }) {
  if (detail.kind !== 'devicePoint' || row?.id !== detail.rowId ||
      row.symbolLibraryName !== 'SPECIAL' || row.symbolName !== 'DCP2' || row.featureDefinition ||
      row.linkPointIndex !== detail.designations.filter(Boolean).join(' ')) return
  const id = detail.code.split('/')[2]
  const target = devices.get(id)
  if (!target || detail.code !== '1302/2/' + id || target.featureDefinition !== detail.role + ' 设备连接点' ||
      row.featureDesc !== dualDescription(id)) return
  const { variantId, object } = detail.multiline
  const views = windows.filter(v => v.representationType === 'Multi-line' && v.type === macroVariantLetter(variantId))
  if (views.length !== 1 || !views[0].content) return
  const content: AdsMacroVariantContent = JSON.parse(views[0].content)
  const drawing = content.extra?.edzGraphic as { bindings: { object: string; graphId: string }[] } | undefined
  const [first, second = first] = detail.designations
  const placed = (graphId: string, name: string, label: string) => content.graphs.some(g =>
    g.id === graphId && g.type === 'symbol' && g.symbolInfo?.symbolLibraryName === 'SPECIAL' &&
    g.symbolInfo.symbolName === name && g.attributeRecord?.[3003] === label)
  if (drawing) {
    const hits = drawing.bindings.filter(b => b.object === object)
    if (hits.length !== 1 || !placed(hits[0].graphId, 'DCP2', first + '¶' + (second ?? ''))) return
    detail.geometry = { graphId: hits[0].graphId }
  } else {
    // A break marker can deliberately hide the second end in the macro.
    // Require both corresponding pins in the standalone symbol in this case.
    if (!dual || dual.variant !== views[0] || !library?.resource.content) return
    const slots = dual.view.topology?.ports.flatMap((p, i) => p.object === object ? [i] : []) ?? []
    if (slots.length !== 2 || slots[1] !== slots[0] + 1) return
    const folded = dual.foldedPins.find(p => p.pin === slots[1])
    if (!folded || !dual.links.some(l => l.pin === slots[0] && l.graphId === folded.graphId) ||
        !placed(folded.graphId, 'DCP', first)) return
    const pins = JSON.parse(library.resource.content).pins
    if (pins[slots[0]]?.index !== first || pins[slots[1]]?.index !== (second || first) ||
        JSON.stringify(pins[slots[0]].offset) === JSON.stringify(pins[slots[1]].offset)) return
    detail.geometry = { graphId: folded.graphId, symbolRefKey: library.refKey, variant: library.resource.name,
      pins: slots.map(i => i + 1) }
  }
  delete row.symbolName
  delete row.symbolLibraryName
  row.featureDefinition = target.featureDefinition
  return target
}

// qHe resolves the unique category as well as leaves. The fixed two-pin
// voltage source is a different definition. Keep the variable DC frame.
const voltageSource = { ...leaf(3298, ['电压源和发电机'], '电压源'), leaf: false }
const enclosure = { ...leaf(3621, [], '箱柜系统'), featurePath: ['机械', '箱柜系统'] }

// 801/99/1 by itself says nothing about the kind of enclosure. Require an
// explicit housing description, two owned panel views and separate electrical
// groups with verified transfers before mapping just the chassis role.
type HousingEvidence = { part: Part; panels: AdsPictureVariant[]; details: EdzFunctionDetail[]
  rows: AdsMaterialFeatureItem[] }

function housingRole(context: HousingEvidence, variant: number, frame: string, content: AdsMacroVariantContent) {
  const { part, panels, details, rows } = context
  const attrs = new Map(part.eplan_source?.part.attributes)
  const type = attrs.get('P_ARTICLE_TYPENR')?.toLowerCase()
  const names = attrs.get('P_ARTICLE_DESCR1')?.toLowerCase().split(';')
  if (!type || part.type_number?.toLowerCase() !== type || !part.source_number ||
      attrs.get('P_ARTICLE_PARTNR') !== part.source_number ||
      !names?.includes('de_de@gehäuse ' + type) || !names.includes('en_us@housing ' + type) ||
      !attrs.get('P_ARTICLE_NOTE')?.toLowerCase().includes('en_us@' + type + ' chassis for ')) return
  const sources = part.variants ?? []
  const path = sources.find(v => v.function_type === 1 && v.variant_id === variant)?.macro_source?.path
  if (!path || ![0, 1].every(id => {
    const matches = sources.filter(v => v.function_type === 6 && v.variant_id === id)
    const owners = matches[0]?.ema_view?.layout_objects
    return matches.length === 1 && matches[0].macro_source?.path === path &&
      owners?.length === 1 && owners[0].definition.join('/') === '8/1/1' &&
      owners[0].part_reference === part.source_number && panels.some(p => p.type === macroVariantLetter(id))
  })) return
  const groups = details.filter(d => d.kind === 'variableDevicePoint' && d.multiline.variantId === variant)
  const members = content.graphs.filter(g => g.boxGraph === frame && g.symbolInfo?.symbolName === 'DCP')
  if (groups.length !== 3 || members.length !== 12 || !['L', 'N', 'PE'].every(signal =>
    groups.some(d => {
      const group = content.graphs.find(g => g.id === d.geometry?.graphId)
      return d.geometry?.pins?.length === 4 && group?.children?.length === 4 &&
        group.children.every(id => members.some(m => m.id === id)) &&
        rows[d.rowId - 1]?.linkPointDesc === Array(4).fill(signal).join('\n')
    }))) return
  return enclosure
}

export function typedVariable(detail: EdzFunctionDetail, row: AdsMaterialFeatureItem, windows: AdsMacroVariant[],
  library: ReadonlyMap<EplanVariant, { refKey: string; resource: AdsPictureVariant }>, context?: HousingEvidence) {
  if ((detail.kind !== 'variableDevicePoint' && detail.kind !== 'voltageSource' && detail.kind !== 'deviceBox') ||
      row?.id !== detail.rowId) return
  const { variantId, object } = detail.multiline
  const views = windows.filter(v => v.representationType === 'Multi-line' && v.type === macroVariantLetter(variantId))
  if (views.length !== 1 || !views[0].content) return
  const content: AdsMacroVariantContent = JSON.parse(views[0].content)
  const graphic = content.extra?.edzGraphic as { bindings: {
    object: string; graphId: string; role: string; slot?: number
  }[] } | undefined
  if (!graphic) return
  const hits = graphic.bindings.filter(b => b.object === object)
  const graphs = content.graphs
  const placed = (id: string, name: string) => graphs.find(g => g.id === id && g.type === 'symbol' &&
    g.symbolInfo?.symbolLibraryName === 'SPECIAL' && g.symbolInfo.symbolName === name)
  let target: FeatureTarget
  if (detail.kind !== 'variableDevicePoint') {
    if (row.symbolLibraryName !== 'SPECIAL' || row.symbolName !== 'DC' || !row.isMainFunction ||
        row.linkPointIndex != null || row.featureDefinition || hits.length !== 1 || hits[0].role !== 'frame') return
    const frame = placed(hits[0].graphId, 'DC')
    if (!frame?.fields?.mainFunction || !graphs.some(g => g.boxGraph === frame.id && placed(g.id, 'DCP'))) return
    if (detail.kind === 'deviceBox' && detail.code === '801/99/1') {
      detail.geometry = { graphId: frame.id }
      const role = frame.fields.markLetter === 'A' && context && housingRole(context, variantId, frame.id, content)
      if (!role) return
      target = role
    } else {
      if (detail.code !== '700/99/1' || frame.fields.markLetter !== 'G' || row.featureDesc !== '电压源,可变') return
      target = voltageSource
      detail.geometry = { graphId: frame.id }
    }
  } else {
    target = devices.get('1')!
    const slots = detail.designations
    if (detail.code !== '1302/99/1' || slots.length !== detail.connectionCount || hits.length !== slots.length ||
        row.isMainFunction || row.linkPointIndex !== slots.join(' ') ||
        (slots.length === 2 ? row.symbolLibraryName !== 'SPECIAL' || row.symbolName !== 'DCP2' || row.featureDefinition :
          row.symbolName || row.symbolLibraryName || row.featureDefinition !== target.featureDefinition) ||
        hits.some((h, i) => h.role !== 'contact' || h.slot !== i + 1 ||
          placed(h.graphId, 'DCP')?.attributeRecord?.[3003] !== slots[i])) return
    const groups = graphs.filter(g => g.type === 'group' && g.children?.length === slots.length &&
      hits.every((h, i) => h.graphId === g.children![i]))
    const entries = [...library].filter(([v]) => v.function_type === 1 && v.variant_id === variantId)
    if (groups.length !== 1 || entries.length !== 1) return
    const { refKey, resource } = entries[0][1]
    if (!resource.content) return
    const pins: AdsSymbolPin[] = JSON.parse(resource.content).pins
    const selected = slots.map(label => pins.filter(p => p.index === label))
    if (selected.some(matches => matches.length !== 1)) return
    const ids = selected.map(([p]) => p.id)
    if (selected.some(([p]) => p.transfer?.length !== ids.length - 1 ||
        !ids.every(id => id === p.id || p.transfer!.includes(String(id))))) return
    detail.geometry = { graphId: groups[0].id, symbolRefKey: refKey, variant: resource.name, pins: ids }
  }
  delete row.symbolLibraryName
  delete row.symbolName
  row.featureDefinition = target.featureDefinition
  return target
}

// Keep the two alternatives paired. Do not choose an AC or DC installation
// from a dual rating, or allow a mate on another plug or variant.
export function supplyPairs(part: Part, rows: AdsMaterialFeatureItem[],
  links: NonNullable<EdzImportExtension['templateRows']>, approximate: number[]) {
  const source = sourceTemplates(part)
  const pairs: NonNullable<EdzImportExtension['supplyPairs']> = []
  const plugs = new Set(source.filter(t => t.desc === 'L/+' && t.plug).map(t => t.plug))
  for (const plug of plugs) {
    const points = ['L/+', 'N/-'].map((signal, i) => {
      const hits = source.flatMap((t, index) => t.plug === plug && t.raw === String(i + 1) ? [index] : [])
      if (hits.length !== 1) return
      const templateIndex = hits[0]
      const t = source[templateIndex]
      const link = links.find(l => l.templateIndex === templateIndex)
      if (!t.unique || t.desc !== signal || t.definition.join('/') !== (i ? '300/2/7' : '300/2/5') ||
          !link || !approximate.includes(link.rowId)) return
      const row = rows.find(r => r.id === link.rowId)
      const proof = evidence(part, t, '34')
      if (!proof || row?.featureDefinition !== cardUnspecified.featureDefinition || !row.featureDesc || row.plugLocationAuto !== plug ||
          row.linkPointDesc !== signal || row.linkPointIndex !== plug + '.' + t.raw) return
      const [ac, dc] = signal.split('/')
      return { proof, row, point: { ...link, object: proof.object, ac, dc } }
    })
    const [a, b] = points
    if (!a || !b || a.proof.variantId !== b.proof.variantId || a.proof.object === b.proof.object) continue
    const note = ` · ${a.row.linkPointIndex} / ${b.row.linkPointIndex}（AC L/N，DC +/-）`
    for (const p of [a, b]) p.row.featureDesc += note
    pairs.push({ plug, variantId: a.proof.variantId, points: [a.point, b.point] })
  }
  return pairs
}

export type SupplySelection = { materialNo: string; plug: string; mode: 'AC' | 'DC' }

// A choice is installation data. Only apply it to an entire proven pair.
// Preserve the manufacturer's literal rating in both copies of the signal.
export function selectSupply(pair: NonNullable<EdzImportExtension['supplyPairs']>[number],
  mode: SupplySelection['mode'], rows: AdsMaterialFeatureItem[], approximate: number[]) {
  if (pair.points.length !== 2 || pair.points.some(p => rows[p.rowId - 1]?.id !== p.rowId || !approximate.includes(p.rowId)) ||
      pair.points[0].rowId === pair.points[1].rowId) throw new Error('Ambiguous supply rows')
  const targets = mode === 'AC' ? [cardL, cardNeutral] : [cardPlus, cardMinus]
  pair.selectedMode = mode
  pair.points.forEach(({ rowId, ac, dc }, i) => {
    const row = rows[rowId - 1]
    row.featureDefinition = targets[i].featureDefinition
    row.featureDesc = `源信号 ${ac}/${dc} · ${pair.plug} 选用 ${mode} ${mode === 'AC' ? ac : dc}`
    approximate.splice(approximate.indexOf(rowId), 1)
  })
  return targets
}

// Native 3007 is function text. Require the exact PLCCP in the identified
// multi-line view and refuse to overwrite any existing manufacturer text.
export function markPowerContact(windows: AdsMacroVariant[], row: AdsMaterialFeatureItem,
  variantId: number, object: string) {
  const plug = row.plugLocationAuto
  if (!row.featureDesc || !row.featureDefinition || !row.linkPointIndex || !row.linkPointDesc) return
  const variants = windows.filter(v => v.representationType === 'Multi-line' && v.type === macroVariantLetter(variantId))
  if (variants.length !== 1 || !variants[0].content) return
  const content: AdsMacroVariantContent = JSON.parse(variants[0].content)
  const hits = content.graphs.filter(g => {
    const a = g.attributeRecord
    return g.type === 'symbol' && g.symbolInfo?.symbolLibraryName === 'SPECIAL' &&
      g.symbolInfo.symbolName === 'PLCCP' && a?.[3004] === row.linkPointDesc &&
      a?.[3301] === plug && a?.[3316] === plug && g.param?.plugLocationAuto === plug &&
      (plug ? plug + '.' : '') + a?.[3003] === row.linkPointIndex
  })
  const g = hits[0]
  if (hits.length !== 1 || !g.attributeRecord || g.attributeRecord[3007] != null ||
      g.fields?.featureDefinition && g.fields.featureDefinition !== row.featureDefinition) return
  const graphic = content.extra?.edzGraphic as { bindings: { object: string; graphId: string; role: string }[] } | undefined
  if (graphic) {
    const bindings = graphic.bindings.filter(b => b.object === object || b.graphId === g.id)
    if (bindings.length !== 1 || bindings[0].graphId !== g.id ||
        bindings[0].object !== object || bindings[0].role !== 'contact') return
  }
  g.fields = { ...g.fields, featureDefinition: row.featureDefinition }
  g.attributeRecord[3007] = row.featureDesc
  variants[0].content = JSON.stringify(content)
  return g.id
}

type Unnumbered = {
  index: number
  row: AdsMaterialFeatureItem
  target?: FeatureTarget
  detail?: EdzFunctionMeaning
  // Already present in the reader's normalized feature or box counts.
  parsed: boolean
}

/** The upstream reader only makes features for nonblank designations.
 * Preserve a plug as a plug and an anonymous function as a symbol, without
 * manufacturing a pin. Box rows are suppressed if a native box is exported. */
export function unnumberedTemplates(part: Part, points: ReturnType<typeof templateTargets>) {
  const pending: Unnumbered[] = []
  const source = sourceTemplates(part)
  const placeholders = new Set([...points].flatMap(([f, m]) =>
    m.placeholder ? [Number(f.properties.sourceTemplateIndex)] : []))
  for (const [index, t] of source.entries()) {
    const definition = t.definition.join('/')
    const dot = placeholders.has(index)
    if (!t.unique || (t.raw.trim() && !dot)) continue
    const row: AdsMaterialFeatureItem = { linkPointIndex: null, isMainFunction: false }
    if (t.desc) row.linkPointDesc = t.desc
    if (t.plug) {
      if (/[\r\n¶]/.test(t.plug) || /^\.+$/.test(t.plug)) continue
      row.plugLocationAuto = t.plug
      const target = definition === '300/4/5' && validSwitchPort(t) ? switchPort :
        definition === '300/4/1' ? network :
        definition === '300/99/0' && !t.raw && evidence(part, t, '385') ? variablePlc :
        definition === '1302/1/1' ? devices.get('1') : undefined
      if (target) row.featureDefinition = target.featureDefinition
      else if (definition === '1302/2/1') Object.assign(row, { symbolLibraryName: 'SPECIAL', symbolName: 'DCP2' })
      else continue
      pending.push({ index, row, target, parsed: dot })
    } else if (definition === '700/99/1' || definition === '801/99/1') {
      if (index !== 0 || t.forbidMain || part.eplan_source?.device_boxes?.length ||
          source.some((s, i) => i > 0 && s.definition.join('/') === definition)) continue
      const multiline = evidence(part, t, '0')
      if (!multiline) continue
      const voltage = definition === '700/99/1'
      pending.push({ index, parsed: false,
        detail: { code: definition, multiline, kind: voltage ? 'voltageSource' : 'deviceBox',
          connectionCount: 'variable', designations: [] },
        row: { ...row, isMainFunction: true,
          symbolLibraryName: 'SPECIAL', symbolName: 'DC', featureDesc: voltage ? '电压源,可变' : '设备盒（源定义 801/99/1）' } })
    } else {
      const symbol = definition === '1303/1/1' ? 'DC' : definition === '301/1/1' ? 'PLCC' :
        definition === '1302/2/1' ? 'DCP2' : undefined
      if (!symbol) continue
      row.symbolLibraryName = 'SPECIAL'
      row.symbolName = symbol
      row.isMainFunction = symbol !== 'DCP2' && index === 0 && !t.forbidMain
      const parsed = part.eplan_source?.device_boxes?.some(b => b.template_index === index) ?? false
      pending.push({ index, row, parsed })
    }
  }
  return pending
}

/** Match the reader's document order AND designation, including duplicate PE.
 * A null target explicitly vetoes keyword guesses for invalid designations. */
export function templateTargets(part: Part, indices?: Map<Feature, number>): Map<Feature, TemplateMatch> {
  const matches = new Map<Feature, TemplateMatch>()
  const source = part.eplan_source
  if (!source) return matches
  const physical = new Set(part.connection_points?.map(c => c.pin))
  let index = 0
  const records = sourceTemplates(part)
  for (const [sourceIndex, t] of records.entries()) {
    const { raw, plug: terminal, desc, definition: [category, group, id] } = t
    const designation = raw.trim()
    if (!designation) continue
    const f = part.features[index++]
    if (!f || f.index !== index - 1 || f.feature_type !== 'function-template' || !f.pins?.length) continue
    const pin = terminal ? terminal + '.' + designation : designation
    const key = group + '/' + id
    const positive = category === '300' && key === '2/5' && (dcPositive.test(desc) || desc === 'L/+')
    const powerTemplate = positive || (category === '300' && (key === '2/7' || key === '2/1' || key === '3/7'))
    const wlan = category === '430' && key === '1/1'
    const variableDevice = category === '1302' && key === '99/1'
    const samePin = pin.split(/\s+/).join(' ') === f.pins.join(' ')
    if (!samePin && !powerTemplate && !wlan && !variableDevice) continue
    const description = desc.includes('@') ? f.name : desc
    const connection = category === '1302' || category === '300' || wlan
    const match = (target: FeatureTarget | null, approximate = false,
      extra?: Pick<TemplateMatch, 'symbolOnly' | 'labels' | 'plug' | 'placeholder' | 'featureDesc' | 'detail'>) =>
      matches.set(f, { target, approximate, connection, description, definition: category + '/' + key, ...extra })
    const linked = samePin && verifiedTemplate(f, sourceIndex, t)
    if (linked) indices?.set(f, sourceIndex)
    const slots = raw.split(/\r?\n|¶/).map(s => s.trim())
    const labels = slots.filter(Boolean).map(s => terminal ? terminal + '.' + s : s)
    if (wlan) {
      // BAT867 uses different labels in the multiline view and overview.
      // Use the material's single literal designation on the native row.
      if (linked && !terminal && /^[0-9]+[a-z]?$/i.test(raw) && /^WLAN \d+(?:\.\d+)?$/.test(desc))
        match(antenna, false, { symbolOnly: 'ANT', labels })
      else match(null)
    } else if (variableDevice) {
      // Require the complete, ordered pin list on one SPECIAL object.
      // DCP2 fits only two slots. For four keep one general material row.
      const count = slots.length
      if (!linked || terminal || (count !== 2 && count !== 4) || new Set(slots).size !== count ||
          slots.some(s => !s || /[\s;]/.test(s) || /^\.+$/.test(s)) ||
          (desc && desc.split(/\r?\n|¶/).length !== count)) { match(null); continue }
      const multiline = count === 4 ? evidence(part, t, '529') : evidence(part, t, '512') || evidence(part, t, '427')
      if (!multiline) { match(null); continue }
      match(devices.get('1')!, false, { labels, symbolOnly: count === 2 ? 'DCP2' : undefined,
        featureDesc: '设备连接点，可变（' + count + ' 个连接点）',
        detail: { code: '1302/99/1', multiline, kind: 'variableDevicePoint', connectionCount: count, designations: slots } })
    } else if (powerTemplate) {
      const target = linked && powerPoint(t, records)
      if (!target) match(null)
      else match(target, desc === 'N/-' || desc === 'L/+', { labels, plug: terminal,
        featureDesc: desc === 'N/-' ? '源信号 N/-，请核对中性线或负极' :
          desc === 'L/+' ? '源信号 L/+，请核对相线或正极' : undefined })
    } else if (category === '300' && key === '4/5') {
      // Keep the part template authoritative even if a drawing uses a
      // different port label. Never substitute the general 4/1 symbol.
      if (linked && validSwitchPort(t)) match(switchPort, false, { labels, plug: terminal })
      else match(null)
    } else if (connection && /^\.+$/.test(designation)) {
      // Keep the source plug, but never make the dot an electrical pin.
      match(null, false, { placeholder: linked && designation === '.' && !!terminal &&
        !/[\r\n¶]/.test(terminal) && !/^\.+$/.test(terminal) &&
        ['1302/1/1', '1302/2/1', '300/4/1'].includes(t.definition.join('/')) })
    } else if (category === '1302' && key === '1/2' && linked && terminal && /^\d+$/.test(raw) &&
        !/[;\s¶]/.test(terminal) && desc === 'PE' && evidence(part, t, '408')) {
      match(devices.get('2')!, false, { labels, plug: terminal })
    } else if (category === '1302' && f.properties.kind === 'Generic') {
      const target = devices.get(id)
      const first = slots[0]
      const dual = linked && group === '2'
      const explicitPlug = linked && !!terminal && !/[\r\n¶]/.test(terminal) && !/^\.+$/.test(terminal)
      // As in upstream OpenECraft, qualify each line with the same plug.
      // M8 couplers use e.g. "1." and "1" on opposite sides. Keep the dot
      // and both distinct labels. Do not infer pairs from unrelated pins.
      const numberedPair = explicitPlug && id === '1' && /^\d+$/.test(slots[1] ?? '') && first === slots[1] + '.'
      if (!target || !first || (id === '2' && !(dual ? /^PE(?:\d+|[´′'])?$/i : /^PE$/i).test(first)) ||
          (id === '3' && !(dual ? /^N(?:\/-)?$/i : /^N$/i).test(first)) ||
          (id === '4' && !/^SH\d*$/i.test(first))) { match(null); continue }
      if (group === '1' && slots.length === 1 && !/\s/.test(pin)) {
        match(target)
      } else if (group === '1' && slots.length === 1 && explicitPlug) {
        // A space inside a plug or designation is not another XML slot.
        match(target, false, { labels, plug: terminal })
      } else if (dual && slots.length <= 2 && (!slots[1] || slots[1] === first || numberedPair)) {
        const role = id === '2' ? 'PE' : id === '3' ? 'N' : id === '4' ? 'SH' : undefined
        const multiline = role && evidence(part, t, '22')
        const detail: EdzFunctionMeaning | undefined = role && multiline ? {
          code: t.definition.join('/'), multiline, kind: 'devicePoint', role, connectionCount: 2,
          designations: slots.length === 1 ? [first] : [first, slots[1] || null],
        } : undefined
        const dualSymbol = id === '1' || !!detail
        match(target, !dualSymbol, { symbolOnly: dualSymbol ? 'DCP2' : undefined, detail,
          featureDesc: detail && dualDescription(id), labels, plug: terminal })
      } else if (group === '2' && !terminal && id !== '4' && (
        (slots.length === 2 && (!slots[1] || slots[1] === first)) ||
        (slots.length === 1 && physical.has(first))
      )) {
        // Older reader output lacks an exact XML link. Keep the fallback
        // approximate and leave the unfilled slot in the source evidence.
        match(target, true)
      } else match(null)
    } else if (category === '300' && linked && key === '99/0' && slots.length === 2 &&
        slots[0] && slots[0] === slots[1]) {
      const confirmed = evidence(part, t, '43')
      match(confirmed ? variablePlc : doublePlc, !confirmed, { labels, plug: terminal })
    } else if (category === '300' && !/[\s¶]/.test(pin)) {
      const target = plcTargets.get(key)
      if (!target) continue
      const power = group === '2' || group === '3'
      const concordant = id === '3' ? /^N$/i.test(description) :
        id === '6' ? /^\d*M$/i.test(description) : /^(?:\d*L\+?|L[123])$/i.test(description)
      const earth = power && id === '4' && /^(PE|FE)$/.test(description)
      const multiline = linked && (earth || key === '99/0') && (evidence(part, t, '13') ||
        (key === '2/4' && description === 'PE' && evidence(part, t, '34')) ||
        (key === '99/0' && terminal && evidence(part, t, '23')))
      if (multiline && key === '99/0') {
        match(variablePlc, false, { plug: terminal })
      } else if (multiline && earth) {
        // Keep the discrepancy visible even when optional remarks are disabled.
        const detail: EdzFunctionMeaning | undefined = description === 'FE' ? {
          code: t.definition.join('/'), multiline, kind: 'plcPower', declaredRole: 'PE', signal: 'FE', reviewRequired: true,
        } : undefined
        match(group === '2' ? cardPe : supplyPe, false, {
          plug: terminal, detail, featureDesc: detail &&
            `源定义 PE，信号 FE，请核对接地用途 · ${pin}（${detail.code}）`,
        })
      } else if (power && (id === '4' || !concordant)) {
        match(plcTargets.get(group + '/4')!, true)
      } else if (group === '4') {
        match(target, !(linked && terminal && physical.has(pin)), { plug: terminal })
      } else match(target, group === '99')
    } else if (key === '1/6' && (category === '201' || category === '202')) {
      // The linked 1/6 code distinguishes delayed opening from 1/5.
      // The terminal pair alone establishes only a special contact.
      const [a, b] = f.pins
      const valid = f.pins.length === 2 && (category === '201' ? /^\d+7$/ : /^\d+5$/).test(a) &&
        String(Number(a) + 1) === b
      if (valid && linked) match(category === '201' ? delayedNo : delayedNc)
      else match(valid ? (category === '201' ? specialNo : specialNc) : null, true)
    } else if (!category && /^(1¶2|3¶4|5¶6)$/.test(pin) && /\bcontactor\b/i.test(part.name ?? '')) {
      match(mainNo, true)
    }
  }
  return matches
}
