"use client"

import { useEffect, useState } from "react"
import { GeoJSON, Pane } from "react-leaflet"
import L from "leaflet"
import type { Feature, FeatureCollection, Point as GeoPoint } from "geojson"

const HOSPITALS_URL = "/data/Houston_Hospitals_Approved_Historical_Closures_20261105.geojson"

export type HospitalCollection = FeatureCollection<GeoPoint>

// A hospital counts as open only when YEAR_CLOSED is empty.
// Any value (a year, `true`, a string) means it closed, so it is dropped.
export function isOpenHospital(feature: Feature): boolean {
    const closed = feature.properties?.YEAR_CLOSED
    return closed === null || closed === undefined || closed === ""
}

function filterOpen(data: FeatureCollection): HospitalCollection {
    return {
        ...data,
        features: data.features.filter(
            (f): f is Feature<GeoPoint> =>
                f.geometry?.type === "Point" && isOpenHospital(f)
        ),
    }
}

// Load the file once and share it between components.
let hospitalsPromise: Promise<HospitalCollection> | null = null

export function loadHospitals() {
    if (!hospitalsPromise) {
        hospitalsPromise = fetch(HOSPITALS_URL)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`)
                return res.json() as Promise<FeatureCollection>
            })
            .then(filterOpen)
            .catch((err) => {
                hospitalsPromise = null
                throw err
            })
    }
    return hospitalsPromise
}

function pointToLayer(_: Feature, latlng: L.LatLng) {
    return L.circleMarker(latlng, {
        pane: "hospitals",
        radius: 6,
        color: "#ffffff",
        weight: 1.5,
        fillColor: "#dc2626",
        fillOpacity: 0.9,
    })
}

function onEachFeature(feature: Feature, layer: L.Layer) {
    const p = feature.properties ?? {}
    const div = document.createElement("div")
    const name = document.createElement("strong")
    name.textContent = String(p.NAME ?? "Unknown hospital")
    div.append(name)

    const address = [p.ADDRNO, p.STNAME, p.CITY, p.ZIP]
        .map((v) => (typeof v === "string" ? v.trim() : v))
        .filter(Boolean)
        .join(" ")

    for (const [label, value] of [
        ["Address", address],
        ["Trauma level (2026)", p.TRAUMA_LEVEL_2026],
        ["Year opened", p.YEAR_OPENED],
        ["Beds (2026)", p.BEDS_2026],
    ]) {
        const row = document.createElement("div")
        row.textContent = `${label}: ${value || "n/a"}`
        div.append(row)
    }

    layer.bindPopup(div)
}

export default function HospitalsLayer({
    visible,
    onCount,
}: {
    visible: boolean
    onCount?: (count: number) => void
}) {
    const [data, setData] = useState<HospitalCollection | null>(null)

    useEffect(() => {
        let cancelled = false
        loadHospitals()
            .then((d) => {
                if (cancelled) return
                setData(d)
                onCount?.(d.features.length)
            })
            .catch((err: Error) => console.error("Failed to load hospitals:", err))
        return () => {
            cancelled = true
        }
    }, [onCount])

    if (!data || !visible) return null

    // Pane above the tweets pane (z-index 450) so hospitals stay clickable.
    return (
        <Pane name="hospitals" style={{ zIndex: 460 }}>
            <GeoJSON data={data} pointToLayer={pointToLayer} onEachFeature={onEachFeature} />
        </Pane>
    )
}
