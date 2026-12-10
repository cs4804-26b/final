"use client"

import { useEffect, useRef } from "react"
import { useMap } from "react-leaflet"
import L from "leaflet"
import * as d3 from "d3"

const TWEETS_URL = "/data/disasterloc_tweet_content_fixed.jsonl"

//defines annotation type
type Annotation = {
    point?: [number, number] //longitude, latitude (LEAFLET WILL EXPECT IT THE OTHER WAY AROUND)
    locationDesc: string
    in_harvey_area: boolean
}

//defines a tweet
type Tweet = {
    tweet_id: string
    text_raw: string
    message_topic: string | null 
    message_topic_alt: string | null
    annotations?: Annotation[]
}

//defines a point; basically the fields important to us
export type Point = {
    id: string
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

    for (const tweet of tweets) {
        const annotations = tweet.annotations ?? []

        for (const annotation of annotations) {
            if (!annotation.point || !annotation.in_harvey_area) {
                continue
            }
            const [long, lat] = annotation.point

            const point: Point = {
                id: tweet.tweet_id,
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
}

export default function PlotTweets({ onSelect }: Props) {
    const map = useMap()

    const onSelectRef = useRef(onSelect)
    useEffect(() => {
        onSelectRef.current = onSelect
    }, [onSelect])

    useEffect(() => {
        const pane = map.getPane("tweets") ?? map.createPane("tweets")
        pane.style.zIndex = "450"

        const renderer = L.svg({pane: "tweets"}).addTo(map)
        const g = d3.select(pane).select("svg").append("g")

        let cancelled = false 
        let update = () => {}

        loadPoints()
            .then((points) => {
                if (cancelled){
                    return
                }
                
            //one color per topic
            const topics = Array.from(new Set(points.map((p) => p.topic ?? "Unknown")))
            const color = d3.scaleOrdinal<string, string>(d3.schemeObservable10).domain(topics)

            const dots = g
                .selectAll<SVGCircleElement, Point>("circle")
                .data(points)
                .join("circle")
                .attr("class", "leaflet-interactive")
                .attr("r", 5)
                .attr("fill", (p) => color(p.topic ?? "Unknown"))
                .attr("fill-opacity", 0.8)
                .style("cursor", "pointer")

            dots.append("title").text((p) => `${p.location}: ${p.text}`)

            //switch our x and y
            update = () => {
                dots
                    .attr("cx", (p) => map.latLngToLayerPoint([p.lat, p.long]).x + p.dx)
                    .attr("cy", (p) => map.latLngToLayerPoint([p.lat, p.long]).y + p.dy)
            }
            update()
            map.on("zoomend viewreset", update)
            })
            .catch((err: Error) => console.error("Failed to load tweets:", err))

        return () => {
            cancelled = true
            map.off("zoomend viewreset", update)
            g.remove()
            renderer.remove()
        }

    }, [map])
    return null
}