// OpenECraft places the first line and reports a counterclockwise angle
// in degrees. SVG and ADS use clockwise angles in a downward Y system.
// Use separate text objects because plain SVG collapses line breaks.
export function textLines(
  id: string, text: string, [x, y]: [number, number], size: number, angle = 0,
) {
  const rotation = Number.isFinite(angle) ? -angle || 0 : 0
  const radians = rotation * Math.PI / 180
  const advance = 1.25 * size
  return text.split(/\r\n?|\n/).flatMap((raw, i) => {
    const line = raw.trim()
    if (!line) return []
    return [{
      id: i === 0 ? id : `${id}_line${i + 1}`,
      text: line,
      x: x - i * advance * Math.sin(radians),
      y: y + i * advance * Math.cos(radians),
      rotation,
    }]
  })
}

export function rotationAttribute(degrees: number, x: string | number, y: string | number): string {
  const angle = Number(degrees.toFixed(6))
  return angle ? ` transform="rotate(${angle} ${x} ${y})"` : ''
}
