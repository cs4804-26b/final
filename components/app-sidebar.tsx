import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarGroupContent,
    SidebarGroupLabel,
} from "@/components/ui/sidebar"
import { useEffect, useMemo, useState } from "react"
// type-only import: tweet-coordinates pulls in Leaflet, which can't run on the server
import type { Point } from "@/components/tweet-coordinates"
import {
    DISTANCE_RINGS,
    loadHospitals,
    nearestHospitals,
    ringColor,
    type HospitalCollection,
} from "@/lib/hospitals"
import * as d3 from "d3"

const formatTime = d3.utcFormat("%a, %b %d %Y, %H:%M UTC")

function NearestHospitals({ tweet }: { tweet: Point }) {
    const [hospitals, setHospitals] = useState<HospitalCollection | null>(null)
    const [error, setError] = useState(false)

    useEffect(() => {
        let cancelled = false
        loadHospitals()
            .then((h) => { if (!cancelled) setHospitals(h) })
            .catch(() => { if (!cancelled) setError(true) })
        return () => { cancelled = true }
    }, [])

    const ranked = useMemo(
        () => (hospitals ? nearestHospitals([tweet.long, tweet.lat], hospitals, 5) : []),
        [hospitals, tweet]
    )

    if (error) return <p className="px-2 text-sm text-red-600">Couldn't load hospitals.</p>
    if (!hospitals) return <p className="px-2 text-sm text-gray-500">Loading hospitals…</p>

    return (
        <>
            <ol className="flex flex-col gap-2 px-2">
                {ranked.map((h, i) => (
                    <li key={h.key} className="flex items-start gap-3">
                        <span className="w-4 shrink-0 text-right text-sm font-semibold text-gray-500">
                            {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">{h.name}</div>
                            {h.address && (
                                <div className="truncate text-xs text-gray-500">{h.address}</div>
                            )}
                        </div>
                        <span className="flex shrink-0 items-center gap-1.5 text-sm tabular-nums">
                            <span
                                aria-hidden="true"
                                className="inline-block size-2.5 rounded-full"
                                style={{ backgroundColor: ringColor(h.miles) }}
                            />
                            {h.miles.toFixed(1)} mi
                        </span>
                    </li>
                ))}
            </ol>

            <div className="mt-3 flex flex-wrap gap-3 px-2 text-xs text-gray-500">
                {[...DISTANCE_RINGS].reverse().map((r) => (
                    <span key={r.miles} className="flex items-center gap-1">
                        <span
                            aria-hidden="true"
                            className="inline-block size-2.5 rounded-full"
                            style={{ backgroundColor: r.color }}
                        />
                        ≤ {r.miles} mi
                    </span>
                ))}
                <span>Straight-line distance</span>
            </div>
        </>
    )
}

export function AppSidebar({ tweet }: {tweet: Point | null}) {

    return (
        <Sidebar side="right">
            <SidebarHeader> Tweet Details </SidebarHeader>
            <SidebarContent>
                {tweet ? (
                    <>
                       <SidebarGroup>
                            <SidebarGroupLabel>Tweet</SidebarGroupLabel>
                            <SidebarGroupContent className="whitespace-pre-wrap break-words px-2 text-base">
                                {tweet.text}
                            </SidebarGroupContent>
                        </SidebarGroup> 

                        <SidebarGroup>
                            <SidebarGroupLabel>Posted</SidebarGroupLabel>
                            <SidebarGroupContent className="px-2">{formatTime(tweet.time)}</SidebarGroupContent>
                        </SidebarGroup> 
                        
                        <SidebarGroup>
                            <SidebarGroupLabel>Location</SidebarGroupLabel>
                            <SidebarGroupContent>{tweet.location}</SidebarGroupContent>
                        </SidebarGroup> 

                        <SidebarGroup>
                            <SidebarGroupLabel>Message Topics</SidebarGroupLabel>
                            <SidebarGroupContent>
                                <div>{tweet.topic ?? "Unknown"}</div>
                                <div>{tweet.topic_alt ?? "Unknown"}</div>
                            </SidebarGroupContent>
                        </SidebarGroup> 

                        <SidebarGroup>
                            <SidebarGroupLabel>Nearest Hospitals</SidebarGroupLabel>
                            <SidebarGroupContent>
                                <NearestHospitals tweet={tweet} />
                            </SidebarGroupContent>
                        </SidebarGroup>
                    </>
                ) : (
                    <SidebarGroup>
                        <SidebarGroupContent>
                            Click a dot to see the tweet.
                        </SidebarGroupContent>
                    </SidebarGroup>
                )}
            </SidebarContent>
            <SidebarFooter />
        </Sidebar>
    )
}