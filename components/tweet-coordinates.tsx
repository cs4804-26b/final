"use client"

import { useEffect, useRef, useMemo, useState } from "react"
import { useMap } from "react-leaflet"
import L from "leaflet"
import * as d3 from "d3"
import { DAY } from "@/lib/days"
import { Tooltip, TooltipContent } from "@/components/ui/tooltip"
import { DISTANCE_RINGS, EARTH_RADIUS_MI } from "@/lib/hospitals"

const TWEETS_URL = "/data/disasterloc_tweet_content_fixed.jsonl"

// Example: "Sat Aug 26 16:29:26 +0000 2017"
const parseTime = d3.utcParse("%a %b %d %H:%M:%S %Z %Y")

//defines annotation type
type Annotation = {
    point?: [number, number] //longitude, latitude (LEAFLET WILL EXPECT IT THE OTHER WAY AROUND)
    locationDesc: string
    in_harvey_area: boolean
}

//defines a tweet
type Tweet = {
    tweet_id: string
    created_at: string
    text_raw: string
    message_topic: string | null 
    message_topic_alt: string | null
    annotations?: Annotation[]
}

//defines a point; basically the fields important to us
export type Point = {
    key: string
    id: string
    time: Date
    text: string
    topic: string | null
    topic_alt: string | null
    location: string
    long: number
    lat: number
    dx: number 
    dy: number
}

//parse one line from json data
function parseJson(text: string): Tweet[]{
    return text.split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line) as Tweet)
}

// one entry per tweet per location
function toPoints(tweets: Tweet[]): Point[] {
    const points: Point[] = []
    let temp = 0

    for (const tweet of tweets) {
        const time = parseTime(tweet.created_at)
        if(!time){
            continue
        }

        const annotations = tweet.annotations ?? []

        for (const annotation of annotations) {
            if (!annotation.point || !annotation.in_harvey_area) {
                continue
            }
            const [long, lat] = annotation.point

            const point: Point = {
                key: `${tweet.tweet_id}-${temp++}`,
                id: tweet.tweet_id,
                time,
                text: tweet.text_raw,
                topic: tweet.message_topic,
                topic_alt: tweet.message_topic_alt,
                location: annotation.locationDesc,
                long: annotation.point[0],
                lat: annotation.point[1],
                dx: 0,
                dy: 0
            }
            points.push(point)
        }
    }
    return points
}

// calculates offset using a spiral like pattern
function calculateOffset(index: number) {
    const radius = 9 * Math.sqrt(index)
    const angle = index * (Math.PI * (3 - Math.sqrt(5)))

    return {
        dx: radius * Math.cos(angle),
        dy: radius * Math.sin(angle)
    }
}


// only spreads overlapping points
function spreadPoints(points: Point[]): Point[] {
    const groups = d3.group(points, (point) => `${point.long}, ${point.lat}`)

    const result: Point[] = []

    for (const group of groups.values()) {
        for (let i = 0; i < group.length; i++) {
            const point = group[i]
            const offset = calculateOffset(i)

            result.push({
                ...point,
                ...offset
            })
        }
    }
    return result 
} 

//makes sure tweets arent read more than once at the same time
let pointsPromise: Promise<Point[]> | null = null

function loadPoints() {
    if (!pointsPromise) {
        pointsPromise = d3
            .text(TWEETS_URL)
            .then((text) => spreadPoints(toPoints(parseJson(text))))
            .catch((err) => {
                pointsPromise = null
                throw err
            })
    }
    return pointsPromise
}

type Props = {
    onSelect?: (tweet: Point) => void
    onHover?: (hovered: HoveredTweet | null) => void
    day: number
    start: number | null
    onExtent?: (min: number, max: number) => void
}

const TOOLTIP_LENGTH = 80
const RADIUS = 6
const OUTLINE = { color: "#111827", weight: 1.5 } // dark outline instead of white
const SELECTED_OUTLINE = { color: "#111827", weight: 3 }

const milesToDegrees = (mi: number) => (mi / EARTH_RADIUS_MI) * (180 / Math.PI)

// d3 builds each ring as a GeoJSON polygon; Leaflet handles projection and zoom.
function ringLayer(p: Point): L.LayerGroup {
    const group = L.layerGroup()
    for (const r of DISTANCE_RINGS) {
        const circle = d3.geoCircle()
            .center([p.long, p.lat])
            .radius(milesToDegrees(r.miles))
            .precision(2)()
        L.geoJSON(circle, {
            pane: "tweet-rings",
            interactive: false,
            style: {
                color: r.color,
                weight: 1.5,
                fillColor: r.color,
                fillOpacity: 0.08,
            },
        }).addTo(group)
    }
    return group
}

// Short one-line preview for the hover tooltip.
function shorten(text: string): string {
    const oneLine = text.replace(/\s+/g, " ").trim()
    return oneLine.length > TOOLTIP_LENGTH
        ? oneLine.slice(0, TOOLTIP_LENGTH - 1).trimEnd() + "…"
        : oneLine
}

export type HoveredTweet = { point: Point; element: Element }

// Shadcn tooltip for the hovered tweet, anchored to its circle element.
export function TweetTooltip({ hovered }: { hovered: HoveredTweet | null }) {
    return (
        <Tooltip open={hovered !== null}>
            <TooltipContent anchor={hovered?.element} side="top" sideOffset={6}>
                {hovered && (
                    <div className="flex flex-col gap-0.5">
                        <span className="font-semibold">{hovered.point.location}</span>
                        <span>{shorten(hovered.point.text)}</span>
                    </div>
                )}
            </TooltipContent>
        </Tooltip>
    )
}

export default function PlotTweets({ onSelect, onHover, day, start, onExtent }: Props) {
    const map = useMap()
    const groupRef = useRef<L.LayerGroup | null>(null)
    const selectedRef = useRef<L.CircleMarker | null>(null)
    const ringsRef = useRef<L.LayerGroup | null>(null)
    const [points, setPoints] = useState<Point[]>([])

    const onSelectRef = useRef(onSelect)
    const onExtentRef = useRef(onExtent)
    const onHoverRef = useRef(onHover)

    useEffect(() => {
        onSelectRef.current = onSelect
        onExtentRef.current = onExtent
        onHoverRef.current = onHover
    }, [onSelect, onExtent, onHover])

    //one color per topic
    const color = useMemo(() => {
        const topics = Array.from(new Set(points.map((p) => p.topic ?? "Unknown")))
        return d3.scaleOrdinal<string, string>(d3.schemeSet1).domain(topics)
    }, [points])

    useEffect(() => {
        const pane = map.getPane("tweets") ?? map.createPane("tweets")
        pane.style.zIndex = "450"

        // rings sit just under the tweet dots and never take clicks
        const ringPane = map.getPane("tweet-rings") ?? map.createPane("tweet-rings")
        ringPane.style.zIndex = "440"
        ringPane.style.pointerEvents = "none"

        const group = L.layerGroup().addTo(map)
        groupRef.current = group

        // dx/dy are pixel offsets, so recompute positions after each zoom
        const update = () => {
            group.eachLayer((layer) => {
                const marker = layer as L.CircleMarker & { tweet?: Point }
                if (marker.tweet) marker.setLatLng(offsetLatLng(map, marker.tweet))
            })
        }
        map.on("zoomend viewreset", update)

        // hide the tooltip while the map moves so it doesn't drift off its circle
        const clearHover = () => onHoverRef.current?.(null)
        map.on("movestart zoomstart", clearHover)

        let cancelled = false 

        loadPoints()
            .then((points) => {
                if (cancelled){
                    return
                }
                setPoints(points)
                const min = d3.min(points, (p) => p.time.getTime())
                const max = d3.max(points, (p) => p.time.getTime())
                if (min !== undefined && max !== undefined) {
                    onExtentRef.current?.(min, max)
                }
            })
            .catch((err: Error) => console.error("Failed to load tweets:", err))

        return () => {
            cancelled = true
            map.off("zoomend viewreset", update)
            map.off("movestart zoomstart", clearHover)
            ringsRef.current?.remove()
            ringsRef.current = null
            group.remove()
            groupRef.current = null
        }

    }, [map])

    // handling when slider moves 
    useEffect(() => {
        const group = groupRef.current
        if(!group || start === null){
            return
        }

        const startDay = start + day * DAY
        const endDay = startDay + DAY
        const dayPoints = points.filter((p) => {
            const t = p.time.getTime()
            return t >= startDay && t < endDay
        })

        group.clearLayers()
        selectedRef.current = null
        ringsRef.current?.remove()
        ringsRef.current = null
        onHoverRef.current?.(null)

        for (const p of dayPoints) {
            const marker = L.circleMarker(offsetLatLng(map, p), {
                pane: "tweets",
                radius: RADIUS,
                ...OUTLINE,
                fillColor: color(p.topic ?? "Unknown"),
                fillOpacity: 1,
                // keep clicks/double-clicks off the map so they don't zoom or pan
                bubblingMouseEvents: false,
            }) as L.CircleMarker & { tweet?: Point }
            marker.tweet = p

            marker
                .on("mouseover", () => {
                    const element = marker.getElement()
                    if (element) onHoverRef.current?.({ point: p, element })
                })
                .on("mouseout", () => onHoverRef.current?.(null))
                .on("click", () => {
                    // outline the clicked tweet, un-outline the previous one
                    selectedRef.current?.setStyle(OUTLINE)
                    marker.setStyle(SELECTED_OUTLINE)
                    marker.bringToFront()
                    selectedRef.current = marker

                    // replace the previous tweet's rings; centre on the real
                    // location, not the spiral-offset dot
                    ringsRef.current?.remove()
                    ringsRef.current = ringLayer(p).addTo(map)

                    onSelectRef.current?.(p)
                })
                .addTo(group)
        }
    }, [points, day, start, color, map])
    return null
}

// Apply the spiral pixel offset at the current zoom level.
function offsetLatLng(map: L.Map, p: Point): L.LatLng {
    const zoom = map.getZoom()
    const pixel = map.project([p.lat, p.long], zoom).add([p.dx, p.dy])
    return map.unproject(pixel, zoom)
}