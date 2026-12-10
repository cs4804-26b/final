"use client"

import dynamic from "next/dynamic"

// Leaflet reads `window` on import, so skip server rendering.
const HoustonMap = dynamic(() => import("@/components/houston-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-gray-500">
      Loading map…
    </div>
  ),
})

export function MapView({
  day,
  start,
  onExtent,
}: {
  day: number
  start: number | null
  onExtent: (min: number, max: number) => void
}) {
  return <HoustonMap day={day} start={start} onExtent={onExtent} />
}
