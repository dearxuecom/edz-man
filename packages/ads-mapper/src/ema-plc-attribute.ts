// A target property code must come from the target dictionary or PLCCP
// text bindings. EPLAN's P20400 and a function-text code are not ADS
// address identifiers. Match exact names, never an attribute's numeric id.
export type PlcAttribute = { code: number; name: string; sourceObjectName: string; categoryName?: string }
type Row = Record<string, unknown>
function row(v: unknown): Row | undefined {
  return v != null && typeof v === 'object' && !Array.isArray(v) ? v as Row : undefined
}
const normalize = (s: unknown) => typeof s === 'string' ? s.replace(/\s+/g, '').toLowerCase() : ''
const names = new Set(['plc地址', 'plc连接点地址', 'plcaddress', 'plcconnectionpointaddress'])
const hosts = new Set(['设备','功能','device','function'])
const otherProperties = new Set([
  3000,3001,3002,3003,3004,3005,3007,3008,3009,3093,3101,3102,3103,3116,
  3201,3202,3203,3205,3206,3301,3316,4000,4001,20400,22001,22002,22003,
])
export function validPlcCode(code: number): boolean {
  return Number.isSafeInteger(code) && code > 0 && !otherProperties.has(code) &&
    (code < 4501 || code > 4514)
}

function attribute(r: Row, binding: boolean): PlcAttribute | undefined {
  const host = binding ? '设备' : r.sourceObjectName
  if (typeof host !== 'string' || !hosts.has(normalize(host)) || typeof r.name !== 'string') return
  const name = normalize(r.name)
  const category = normalize(r.categoryName)
  if (!names.has(name) && !(['地址', 'address'].includes(name) && category === 'plc')) return
  if ([r.readOnly, r.isReadOnly, r.readonly].some(v => v === true || v === 1 || v === '1' || v === 'true')) return
  const code = typeof r.code === 'string' && /^[1-9]\d*$/.test(r.code) ? Number(r.code) : r.code
  if (typeof code !== 'number' || !validPlcCode(code)) throw new Error('PLC 地址属性码无效或与已有 ADS 属性冲突')
  return { code, name: r.name, sourceObjectName: host,
    ...(typeof r.categoryName === 'string' && { categoryName: r.categoryName }) }
}

function bindings(content: unknown): Row[] {
  if (typeof content === 'string') {
    try { content = JSON.parse(content) } catch { return [] }
  }
  const groups = row(content)?.attributeTextGroups
  if (!Array.isArray(groups)) return []
  const result: Row[] = []
  for (const group of groups) {
    const texts = row(group)?.texts
    if (!Array.isArray(texts)) continue
    for (const value of texts) {
      const text = row(value)
      if (text) result.push(text)
    }
  }
  return result
}

/** Only the matching public definition survives. The response, model and any
 * unrelated attributes never enter a document or a conversion diagnostic. */
export function resolvePlcAttribute(input: unknown, models: unknown[] = []): PlcAttribute | undefined {
  const matches = new Map<number, PlcAttribute>()
  const add = (r: Row, binding = false) => {
    const a = attribute(r, binding)
    if (a) matches.set(a.code, a)
  }
  const fromModel = (r: Row) => {
    if (r.symbolId !== 310 || !/^[ABCD]$/.test(String(r.name))) return
    for (const b of bindings(r.content)) add(b, true)
  }
  if (input != null) {
    const envelope = row(input)
    const rows = Array.isArray(input) ? input : envelope?.code === 200 ? envelope.data : null
    if (!Array.isArray(rows)) throw new Error('请选择 Eleace 属性字典或 PLCCP 变体 JSON 数组')
    for (const value of rows) {
      const r = row(value)
      if (!r) continue
      if (r.symbolId != null) fromModel(r)
      else add(r)
    }
    if (!matches.size) throw new Error('属性字典中未找到可写的设备或功能 PLC 地址，请核对目标平台的属性定义')
  }
  for (const model of models) {
    const r = row(model)
    if (r) fromModel(r)
  }
  if (matches.size > 1) throw new Error('PLC 地址属性码不唯一，请核对字典与 PLCCP 变体是否来自同一平台')
  return matches.values().next().value
}
