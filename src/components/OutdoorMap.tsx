import { useEffect, useRef } from 'react'
import L from 'leaflet'

interface OutdoorMapProps {
  track: [number, number][]
}

export function OutdoorMap({ track }: OutdoorMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)

  useEffect(() => {
    if (!containerRef.current || track.length < 2) return

    if (mapRef.current) {
      mapRef.current.remove()
      mapRef.current = null
    }

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
    })

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    const polyline = L.polyline(track, {
      color: '#A46148',
      weight: 3,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map)

    const start = track[0]
    const end = track[track.length - 1]
    L.circleMarker(start, {
      radius: 4.5,
      color: '#A46148',
      weight: 2,
      fillColor: '#FCFBF8',
      fillOpacity: 1,
    }).addTo(map)

    L.circleMarker(end, {
      radius: 4.5,
      color: '#3D5242',
      weight: 2,
      fillColor: '#3D5242',
      fillOpacity: 1,
    }).addTo(map)

    map.fitBounds(polyline.getBounds(), { padding: [22, 22] })
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [track])

  return <div ref={containerRef} className="run-map-container" aria-label="户外跑步轨迹地图" />
}
