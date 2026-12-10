"use client"

import dynamic from "next/dynamic"
import type { Point } from "@/components/tweet-coordinates"
import { createContext } from "react"

export const SelectTweetContext = createContext<(tweet: Point) => void> (() => {})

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
  onSelect,
}: {
  day: number
  start: number | null
  onExtent: (min: number, max: number) => void
  onSelect: (tweet: Point) => void
}) {
  return <HoustonMap day={day} start={start} onExtent={onExtent} />
}
