import type { EmaFunction, EplanVariant, UserPin } from './types/intermediate.js'
import type { sourceTemplates } from './device-points.js'

type Template = ReturnType<typeof sourceTemplates>[number]
type PinData = Map<number, { desc?: string; transfer?: string[] }>

// A161 and numeric A163 references are local to the O17, whereas ADS
// addresses pins in the whole exported symbol. Only copy explicit, complete
// reciprocal lists for a single variable device point. Never derive a
// connection from the designation, repeated signal or proximity.
function transfers(v: EplanVariant, o: EmaFunction, pins: UserPin[], data: PinData) {
  const labels = o.designation.split(';')
  const size = labels.length
  const rows = o.logic?.rows
  if (o.plug || !rows || rows.length !== size || !labels.every(Boolean) ||
      new Set(labels).size !== size || new Set(o.description.split(';')).size !== 1 ||
      !((size === 2 && ['427', '512'].includes(o.master)) || (size === 4 && o.master === '529'))) return
  const owned = v.symbol.pins.filter(p => p.source_object === o.object)
  const ids = labels.map((label, i) => {
    const hits = owned.filter(p => p.source_slot === i + 1 && p.label === label)
    return hits.length === 1 ? pins.indexOf(hits[0]) + 1 : 0
  })
  if (owned.length !== size || ids.includes(0) || new Set(ids).size !== size) return
  const parsed = v.transfers?.filter(t => t.object === o.object)
  // OpenECraft does not turn device transfers into static bridges. Keep
  // those records as pin metadata only, and reject resolution failures.
  if (parsed?.length !== size * (size - 1) ||
      parsed.some(t => !['device transfer behavior not verified', 'native bridge'].includes(t.status))) return
  const result = new Map<number, string[]>()
  for (const row of rows) {
    const fields = new Map(row)
    const slot = fields.get('A161') ?? ''
    const refs = fields.get('A163')?.split(',')
    const id = ids[Number(slot) - 1]
    if (fields.size !== row.length || !/^[1-4]$/.test(slot) || !id || result.has(id) ||
        refs?.length !== size - 1 || new Set(refs).size !== size - 1) return
    for (const ref of refs) {
      if (!/^[1-4]$/.test(ref) || ref === slot || !ids[Number(ref) - 1] ||
          !parsed.some(t => t.slot === Number(slot) && t.label === labels[t.slot - 1] && t.target === ref)) return
    }
    result.set(id, refs.map(ref => String(ids[Number(ref) - 1])))
  }
  for (const [id, transfer] of result) data.set(id, { transfer })
}

/** Only EDZ templates with matching multiline evidence can augment library pins. */
export function emaPinData(v: EplanVariant, templates: Template[]): PinData {
  const data: PinData = new Map()
  const objects = v.ema_functions ?? []
  if (!v.symbol?.pins?.length || !objects.length || !templates.length) return data
  const pins = v.symbol.pins.filter(p => !p.internal && !p.unnamed)
  for (const o of objects) {
    const code = o.definition.join('/')
    const variable = code === '1302/99/1'
    const earth = (code === '300/2/4' || code === '300/3/4') && o.description === 'FE' && o.master === '13'
    const dual = o.master === '34' && ((code === '300/2/5' && o.description === 'L/+') ||
      (code === '300/2/7' && o.description === 'N/-'))
    if (!(variable || earth || dual) || !o.object || !o.special || o.library !== 'SPECIAL' ||
        !o.designation || objects.filter(r => r.object === o.object).length !== 1 ||
        objects.filter(r => r.plug === o.plug && r.designation === o.designation).length !== 1) continue
    const hits = templates.filter(t => t.plug === o.plug && t.raw.replace(/\r?\n|¶/g, ';') === o.designation)
    if (hits.length !== 1 || !hits[0].unique || hits[0].definition.join('/') !== code ||
        (hits[0].desc.replace(/\r?\n|¶/g, ';') || ';'.repeat(o.designation.split(';').length - 1)) !== o.description) continue
    if (variable) {
      transfers(v, o, pins, data)
      continue
    }
    // Preserve both halves of a dual rating and the literal FE signal.
    // These symbols have a measured 4 mm vertical insertion offset.
    const label = o.plug ? o.plug + '.' + o.designation : o.designation
    const matches = pins.filter(p => p.label === label)
    const [p] = matches
    if (matches.length !== 1 || !o.placement || !['0', '2'].includes(o.orientation) ||
        (p.source_object && p.source_object !== o.object) || (p.description && p.description !== o.description) ||
        !(Math.abs(p.pos.x - o.placement.x) <= .001 &&
          Math.abs(p.pos.y - o.placement.y - (o.orientation === '0' ? -4 : 4)) <= .001)) continue
    data.set(pins.indexOf(p) + 1, { desc: o.description })
  }
  return data
}
