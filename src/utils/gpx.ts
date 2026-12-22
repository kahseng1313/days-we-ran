export interface ParsedGpxResult {
  points: [number, number][]
  distanceKm: number
  durationSec: number
  runDate?: string
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b[0] - a[0])
  const dLng = toRad(b[1] - a[1])
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h =
    sinLat * sinLat + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * sinLng * sinLng
  return 2 * R * Math.asin(Math.sqrt(h))
}

function simplifyPoints(points: [number, number][], maxPoints = 220): [number, number][] {
  if (points.length <= maxPoints) return points
  const step = Math.ceil(points.length / maxPoints)
  const out: [number, number][] = []
  for (let i = 0; i < points.length; i += step) {
    out.push(points[i])
  }
  const last = points[points.length - 1]
  if (out[out.length - 1] !== last) out.push(last)
  return out
}

export async function parseGpxFile(file: File): Promise<ParsedGpxResult> {
  const text = await file.text()
  const parser = new DOMParser()
  const doc = parser.parseFromString(text, 'application/xml')
  const trkpts = Array.from(doc.getElementsByTagName('trkpt'))

  const rawPoints: [number, number][] = []
  const timestamps: number[] = []

  for (const pt of trkpts) {
    const lat = Number(pt.getAttribute('lat'))
    const lon = Number(pt.getAttribute('lon'))
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      rawPoints.push([lat, lon])
    }
    const timeEl = pt.getElementsByTagName('time')[0]
    if (timeEl?.textContent) {
      const ms = Date.parse(timeEl.textContent)
      if (!Number.isNaN(ms)) timestamps.push(ms)
    }
  }

  let distanceKm = 0
  for (let i = 1; i < rawPoints.length; i++) {
    distanceKm += haversineKm(rawPoints[i - 1], rawPoints[i])
  }

  let durationSec = 0
  let runDate: string | undefined
  if (timestamps.length >= 2) {
    durationSec = Math.max(0, Math.round((timestamps[timestamps.length - 1] - timestamps[0]) / 1000))
    const d = new Date(timestamps[0])
    runDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`
  }

  return {
    points: simplifyPoints(rawPoints),
    distanceKm: Number(distanceKm.toFixed(2)),
    durationSec,
    runDate,
  }
}
