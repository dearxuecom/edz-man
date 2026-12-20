import type { EplanVariant } from './types/intermediate.js'
import type { AdsMacroGraphJson } from './types/ads.js'
import type { PlcWindow, PlcLink } from './ema-plc.js'

const kinds = { '1': 'IO', '2': 'DI', '3': 'DO', '4': 'AI', '5': 'AO', '6': 'IO' } as const
export interface PlcPoint {
  kind: typeof kinds[keyof typeof kinds]
  channel?: string
  dataType?: string
  address?: string
  source?: 'P20400' | 'project'
  nativeCode?: number
  conflict?: boolean
}

type Entry = { materialNo: string; terminal: string; address: string; used: boolean }
const key = (material: string, terminal: string) => JSON.stringify([material, terminal])
export type PlcAddressMap = Map<string, Entry>

// Project addresses must be explicit. Never turn the EPLAN channel number,
// the signal caption or a numeric suffix of the plug into a byte/bit offset.
export function plcAddressMap(rows: unknown[]): PlcAddressMap {
  const result: PlcAddressMap = new Map()
  const addresses = new Set<string>()
  if (!Array.isArray(rows)) throw new Error('PLC 地址表必须是 JSON 数组')
  for (const [i, value] of rows.entries()) {
    const { materialNo, terminal, address } = (value ?? {}) as Partial<Entry>
    const valid = (s: unknown): s is string => typeof s === 'string' && !!s && s.trim() === s &&
      s.length <= 160 && !/[\u0000-\u001f]/.test(s)
    const at = `PLC 地址表第 ${i + 1} 行`
    if (!valid(materialNo) || !valid(terminal) || typeof address !== 'string')
      throw new Error(at + ' 需要 materialNo、terminal 和 address')
    if (!address) continue
    if (!valid(address) || !/^%?[IQEA](?:X?\d+\.[0-7]|[BWD]\d+)$/i.test(address))
      throw new Error(at + ' 的地址格式无效，例如 %I0.0、%Q1.2 或 %IW64')
    const id = key(materialNo, terminal)
    const normalized = key(materialNo, address.toUpperCase().replace(/^%/, '').replace(/^E/, 'I').replace(/^A/, 'Q').replace(/^([IQ])X/, '$1'))
    if (result.has(id) || addresses.has(normalized)) throw new Error(at + ' 的物料端子或地址重复')
    addresses.add(normalized)
    result.set(id, { materialNo, terminal, address, used: false })
  }
  return result
}

function compatible(kind: PlcPoint['kind'], address: string) {
  const m = /^%?([IQEA])([XBWD]?)/i.exec(address)
  if (!m) return false
  if (kind === 'IO') return true
  return (kind.endsWith('I') === /^[IE]$/i.test(m[1])) &&
    (kind.startsWith('A') === /^[BWD]$/i.test(m[2]))
}

export function applyPlcAddresses(material: string, windows: Map<EplanVariant, PlcWindow>, table: PlcAddressMap, addressCode?: number) {
  const groups = new Map<string, PlcLink[]>()
  for (const [v, view] of windows) {
    const records = new Map(v.ema_functions!.map(r => [r.object, r]))
    for (const link of view.links) {
      const obj = records.get(v.topology!.ports[link.pin].object)!
      const [category, group, id] = obj.definition
      if (!link.qualifiedLabel && !obj.plc) continue
      if (category !== '300' || group !== '1' || !Object.hasOwn(kinds, id)) continue
      const kind = kinds[id as keyof typeof kinds]
      const { channel, dataType, address } = obj.plc ?? {}
      link.plc = { kind, channel, dataType, ...(address && { address, source: 'P20400' }) }
      if (!link.qualifiedLabel) continue
      const idKey = key(material, link.qualifiedLabel)
      const groupLinks = groups.get(idKey) ?? []
      groupLinks.push(link)
      groups.set(idKey, groupLinks)
    }
  }
  // A repeated contact across representations is the same physical terminal
  // only if its signal direction, channel and data type are consistent.
  for (const [id, links] of groups) {
    const entry = table.get(id)
    if (entry) entry.used = true
    const values = (k: keyof PlcPoint) => new Set(links.map(l => l.plc![k]).filter(Boolean))
    const source = links.find(l => l.plc!.address)?.plc?.address
    const conflict = values('kind').size > 1 || values('channel').size > 1 ||
      values('dataType').size > 1 || values('address').size > 1 ||
      (entry && (!compatible(links[0].plc!.kind, entry.address) || (source && entry.address !== source)))
    for (const link of links) {
      const point = link.plc!
      if (conflict) {
        point.conflict = true
        delete point.address
        delete point.source
      } else if (source || entry) {
        point.address = source ?? entry!.address
        point.source = source ? 'P20400' : 'project'
      }
    }
  }
  for (const view of windows.values()) {
    const points = view.links.filter(l => l.plc)
    if (!points.length) continue
    const content = JSON.parse(view.variant.content!)
    const byId = new Map<string, AdsMacroGraphJson>(content.graphs.map((g: AdsMacroGraphJson) => [g.id, g]))
    const plcPoints = points.map(({ graphId, qualifiedLabel, plc }) => {
      const g = byId.get(graphId)!
      if (plc!.address && g.attributeRecord) {
        const code = addressCode ?? 4000
        if (g.attributeRecord[code] != null && g.attributeRecord[code] !== plc!.address)
          throw new Error(`PLC 地址与端子 ${qualifiedLabel ?? graphId} 已有属性 ${code} 冲突`)
        g.attributeRecord[code] = plc!.address
        if (addressCode != null) plc!.nativeCode = addressCode
      }
      return { graphId, materialNo: material, terminal: qualifiedLabel, signal: g.attributeRecord?.[3004], ...plc }
    })
    content.extra = { ...content.extra, plcPoints }
    view.variant.content = JSON.stringify(content)
  }
}
