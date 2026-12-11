"use client"

import { useEffect, useRef } from "react"
import * as d3 from "d3"
import { TOPICS, topicColor, type Topic } from "@/lib/topics"


export default function TopicLegend() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = ref.current
    if (!container) return

    const row = d3
      .select(container)
      .selectAll<HTMLDivElement, Topic>("div.legend-row")
      .data(TOPICS, (d) => (d as Topic).label)
      .join("div")
      .attr("class", "legend-row flex items-start gap-2")
      .attr("title", (d) => d.description)

    row
      .selectAll<HTMLSpanElement, Topic>("span.legend-swatch")
      .data((d) => [d])
      .join("span")
      .attr(
        "class",
        "legend-swatch mt-0.5 inline-block size-3 shrink-0 rounded-full border border-white/80"
      )
      .style("background-color", (d) => topicColor(d.label))

    row
      .selectAll<HTMLSpanElement, Topic>("span.legend-label")
      .data((d) => [d])
      .join("span")
      .attr("class", "legend-label text-xs leading-tight text-gray-700")
      .text((d) => d.label)

    return () => {
      d3.select(container).selectAll("div.legend-row").remove()
    }
  }, [])

  return (
    <div
      ref={ref}
      className="pointer-events-auto flex max-w-64 flex-col gap-1.5 rounded-md bg-white/90 px-3 py-2 shadow-sm backdrop-blur-sm"
    />
  )
}
