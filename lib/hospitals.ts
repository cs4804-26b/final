// Hospital data loading and distance helpers.
// No Leaflet imports here, so this is safe to use outside the map (e.g. the sidebar).
import * as d3 from "d3"
import type { Feature, FeatureCollection, Point as GeoPoint } from "geojson"

const HOSPITALS_URL = "/data/Houston_Hospitals_Approved_Historical_Closures_20261105.geojson"

export const EARTH_RADIUS_MI = 3958.8

// Rings drawn around a clicked tweet, largest first so smaller ones draw on top.
export const DISTANCE_RINGS = [
    { miles: 20, color: "#f97316" },
    { miles: 10, color: "#facc15" },
    { miles: 5, color: "#16a34a" },
]

// Colour of the smallest ring a distance falls inside (gray if outside all of them).
export function ringColor(miles: number): string {
    const ring = [...DISTANCE_RINGS].reverse().find((r) => miles <= r.miles)
    return ring?.color ?? "#9ca3af"
}

export type HospitalCollection = FeatureCollection<GeoPoint>
export type Hospital = Feature<GeoPoint>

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
            (f): f is Hospital => f.geometry?.type === "Point" && isOpenHospital(f)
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

export type RankedHospital = {
    key: string
    name: string
    address: string
    miles: number
}

function addressOf(p: Record<string, unknown>): string {
    return [p.ADDRNO, p.STNAME, p.CITY, p.ZIP]
        .map((v) => (typeof v === "string" ? v.trim() : v))
        .filter(Boolean)
        .join(" ")
}

// Straight-line (great-circle) distance from [lon, lat] to every hospital,
// sorted closest first. Duplicate records (same name + location) count once.
export function nearestHospitals(
    lonLat: [number, number],
    hospitals: HospitalCollection,
    count = 5
): RankedHospital[] {
    const seen = new Set<string>()
    const ranked: RankedHospital[] = []

    for (const h of hospitals.features) {
        const p = h.properties ?? {}
        const [lon, lat] = h.geometry.coordinates
        const key = `${p.NAME}|${lon},${lat}`
        if (seen.has(key)) continue
        seen.add(key)

        ranked.push({
            key,
            name: String(p.NAME ?? "Unknown hospital"),
            address: addressOf(p),
            miles: d3.geoDistance(lonLat, [lon, lat]) * EARTH_RADIUS_MI,
        })
    }

    return ranked.sort((a, b) => a.miles - b.miles).slice(0, count)
}
