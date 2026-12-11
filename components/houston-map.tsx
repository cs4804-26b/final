"use client"

import { useCallback, useEffect, useState } from "react"
import { GeoJSON, MapContainer, TileLayer, useMap } from "react-leaflet"
import L from "leaflet"
import type { Feature, FeatureCollection } from "geojson"
import "leaflet/dist/leaflet.css"
import PlotTweets, { TweetTooltip, type HoveredTweet, type Point } from "@/components/tweet-coordinates"
import HospitalsLayer from "@/components/hospitals-layer"
import TopicLegend from "@/components/topic-legend"

const DATA_URL = "/data/houston_data.geojson"

const SERVICE_COLORS: Record<string, string> = {
  LIMITED: "#0d9488",
}
const DEFAULT_COLOR = "#6366f1"

function style(feature?: Feature) {
  const type = feature?.properties?.SERVICE_TY as string | undefined
  const color = (type && SERVICE_COLORS[type]) || DEFAULT_COLOR
  
  return { 
    color,
    weight: 1, 
    fillColor: color, 
    fillOpacity: 0.35 
  }
}

function onEachFeature(feature: Feature, layer: L.Layer) {
  const p = feature.properties ?? {}
  const div = document.createElement("div")
  const name = document.createElement("strong")

  name.textContent = String(p.ENTITY_NAM ?? "Unknown")
  div.append(name)

  for (const [label, value] of [
    ["Service type", p.SERVICE_TY],
    ["Jurisdiction", p.Jurisdiction],
  ]) 
  {
    const row = document.createElement("div")
    row.textContent = `${label}: ${value ?? "n/a"}`
    div.append(row)
  }

  layer.bindPopup(div)
}

// Fit the map view to the loaded data once.
function FitBounds({ data }: { data: FeatureCollection }) {
  const map = useMap()

  useEffect(() => {
    const bounds = L.geoJSON(data).getBounds()
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20] })
  }, [data, map])

  return null
}

// Leaflet doesn't detect container size changes
function AutoResize() {
  const map = useMap()

  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  
  return null
}

export default function HoustonMap({
  onSelect,
  day,
  start,
  onExtent,
}: {
  onSelect?: (p: Point) => void
  day: number 
  start: number | null
  onExtent?: (min: number, max: number) => void
}) {
  const [data, setData] = useState<FeatureCollection | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showHospitals, setShowHospitals] = useState(true)
  const [showAreas, setShowAreas] = useState(false)
  const [hoveredTweet, setHoveredTweet] = useState<HoveredTweet | null>(null)
  const [hospitalCount, setHospitalCount] = useState<number | null>(null)
  const handleHospitalCount = useCallback((n: number) => setHospitalCount(n), [])

  useEffect(() => {
    let cancelled = false
    fetch(DATA_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<FeatureCollection>
      })
      .then((json) => {
        if (!cancelled) setData(json)
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="relative h-full w-full">
    <MapContainer
      center={[29.76, -95.37]}
      zoom={10}
      // isolate keeps Leaflet's pane z-indexes (400-700) below the portaled tooltip
      className="isolate h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <AutoResize />
      {data && (
        <>
          {showAreas && (
            <GeoJSON data={data} style={style} onEachFeature={onEachFeature} />
          )}
          <FitBounds data={data} />
        </>
      )}
      <PlotTweets
        onSelect={onSelect}
        onHover={setHoveredTweet}
        day={day}
        start={start}
        onExtent={onExtent}
      />
      <HospitalsLayer visible={showHospitals} onCount={handleHospitalCount} />
      {error && (
        <div className="absolute top-3 left-1/2 z-[1000] -translate-x-1/2 rounded-md bg-red-100 px-3 py-2 text-sm text-red-700">
          Failed to load map data: {error}
        </div>
      )}
    </MapContainer>

    <TweetTooltip hovered={hoveredTweet} />

    {/* Outside MapContainer so clicks don't pan or zoom the map. */}
    <div className="absolute top-3 left-14 z-[1000] flex gap-2">
    <button
      type="button"
      aria-pressed={showAreas}
      onClick={() => setShowAreas((v) => !v)}
      className="flex items-center gap-2 rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-200"
    >
      <span
        aria-hidden="true"
        className={`inline-block size-3 rounded-sm border border-white ${showAreas ? "bg-indigo-500" : "bg-gray-400"}`}
      />
      {showAreas ? "Hide" : "Show"} service areas
    </button>
    <button
      type="button"
      aria-pressed={showHospitals}
      onClick={() => setShowHospitals((v) => !v)}
      className="flex items-center gap-2 rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-200"
    >
      <span
        aria-hidden="true"
        className={`inline-block size-3 rounded-full border border-white ${showHospitals ? "bg-red-600" : "bg-gray-400"}`}
      />
      {showHospitals ? "Hide" : "Show"} hospitals
      {hospitalCount !== null && ` (${hospitalCount})`}
    </button>

    </div>

    <div className="absolute bottom-3 left-3 z-[1000]">
      <TopicLegend />
    </div>
    </div>
  )
}
