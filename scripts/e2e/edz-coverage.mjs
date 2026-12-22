// Batch conversion for the EDZ coverage comparison. Keep the original files local.
// Usage from the repository root: node scripts/e2e/edz-coverage.mjs .scratch/ads a.edz b.edz
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, parse } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { initSync, convert_edz } from '../../crates/edz-worker/pkg/edz_worker.js'
import { convertToAdsResult, unpackAds, validateAds } from '../../packages/ads-mapper/dist/index.js'

// Reconvert without material remarks and compare to the already saved packages.
// Do not rewrite the originals or count optional edzImport data as native.
const compare = process.argv[2] === '--check-without-remarks'
const [dir, ...files] = process.argv.slice(compare ? 3 : 2)
if (!files.length) throw new Error('Expected an output directory and at least one EDZ')
mkdirSync(dir, { recursive: true })
// Reserve stdout for JSON Lines. The WASM worker logs progress via console.log.
console.log = console.error
initSync({ module: readFileSync('crates/edz-worker/pkg/edz_worker_bg.wasm') })
for (const file of files) {
  const status = { file: basename(file) }
  try {
    const input = readFileSync(file)
    status.sha256 = createHash('sha256').update(input).digest('hex')
    const source = JSON.parse(convert_edz(input, status.file))
    const { bytes, report } = convertToAdsResult(source, {
      emitMacros: true, emitExtensionRemark: !compare, nameOverride: 'name-wins',
    })
    const output = join(dir, parse(file).name + '.ads')
    status.ads_sha256 = createHash('sha256').update(bytes).digest('hex')
    const ads = unpackAds(bytes)
    const validation = validateAds(ads)
    Object.assign(status, { validation, summary: report.summary })
    if (!validation.valid) throw new Error('ADS validation failed')
    if (compare) {
      const original = readFileSync(output)
      const baseline = unpackAds(original)
      const materials = pkg => pkg.materials.map(m => {
        const otherAttributes = JSON.parse(m.otherAttributes || '{}')
        if (pkg === ads && 'edzImport' in otherAttributes) throw new Error('Unexpected material extension')
        delete otherAttributes.edzImport
        return { ...m, otherAttributes }
      })
      if (!isDeepStrictEqual(ads.resources, baseline.resources)) throw new Error('Resource mismatch without remarks')
      if (!isDeepStrictEqual(materials(ads), materials(baseline))) throw new Error('Material mismatch without remarks')
      status.compared_to = createHash('sha256').update(original).digest('hex')
    } else {
      writeFileSync(output, bytes, { flag: 'wx' })
    }
  } catch (error) {
    status.failure = String(error)
    process.exitCode = 1
  }
  process.stdout.write(JSON.stringify(status) + '\n')
}
