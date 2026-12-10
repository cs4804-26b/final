import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarGroupContent,
    SidebarGroupLabel,
} from "@/components/ui/sidebar"
import type { Point } from "@/components/tweet-coordinates"
import * as d3 from "d3"

const formatTime = d3.utcFormat("%a, %b %d %Y, %H:%M UTC")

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