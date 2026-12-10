"use client"

import { useEffect, useRef, useMemo, useState, useContext } from "react"
import { useMap } from "react-leaflet"
import L from "leaflet"
import * as d3 from "d3"
import { DAY } from "@/lib/days"
import { SelectTweetContext } from "./map-view"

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
    const radius = 7 * Math.sqrt(index)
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
    day: number
    start: number | null
    onExtent?: (min: number, max: number) => void
}

export default function PlotTweets({ onSelect, day, start, onExtent }: Props) {
    const map = useMap()
    const gRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null)
    const [points, setPoints] = useState<Point[]>([])
    const selectFromContext = useContext(SelectTweetContext)

    const onSelectRef = useRef(onSelect ?? selectFromContext)
    const onExtentRef = useRef(onExtent)

    useEffect(() => {
        onSelectRef.current = onSelect ?? selectFromContext
        onExtentRef.current = onExtent
    }, [onSelect, onExtent])

    //one color per topic
    const color = useMemo(() => {
        const topics = Array.from(new Set(points.map((p) => p.topic ?? "Unknown")))
        return d3.scaleOrdinal<string, string>(d3.schemeObservable10).domain(topics)
    }, [points])

    useEffect(() => {
        const pane = map.getPane("tweets") ?? map.createPane("tweets")
        pane.style.zIndex = "450"

        const renderer = L.svg({pane: "tweets"}).addTo(map)
        const g = d3.select(pane).select("svg").append("g")
        gRef.current = g
        const update = () => {
            g.selectAll<SVGCircleElement, Point>("circle")
                .attr("cx", (p) => map.latLngToLayerPoint([p.lat, p.long]).x + p.dx)
                .attr("cy", (p) => map.latLngToLayerPoint([p.lat, p.long]).y + p.dy)
        }
        map.on("zoomend viewreset", update)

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
            g.remove()
            renderer.remove()
            gRef.current = null
        }

    }, [map])

    // handling when slider moves 
    useEffect(() => {
        const g = gRef.current
        if(!g || start === null){
            return
        }

        const startDay = start + day * DAY
        const endDay = startDay + DAY
        const visible = points.filter((p) => {
            const t = p.time.getTime()
            return t >= startDay && t < endDay
        })

        g.selectAll<SVGCircleElement, Point>("circle")
            .data(visible, (p) => p.key)
            .join(
                (enter) => {
                    const c = enter
                        .append("circle")
                        .attr("class", "leaflet-interactive")
                        .attr("cx", (p) => map.latLngToLayerPoint([p.lat, p.long]).x + p.dx)
                        .attr("cy", (p) => map.latLngToLayerPoint([p.lat, p.long]).y + p.dy)
                        .attr("fill", (p) => color(p.topic ?? "Unknown"))
                        .attr("fill-opacity", 0.8)
                        .attr("r", 0)
                        .style("cursor", "pointer")
                        .on("click", (_, p) => onSelectRef.current?.(p))
                        .style("pointer-events", "auto")

                    c.append("title").text((p) => `${p.location}: ${p.text}`)
                    c.attr("r", 5)
                    return c
                }

            )
    }, [points, day, start, color, map])
    return null
}