import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarGroupContent,
    SidebarGroupLabel,
    useSidebar,
} from "@/components/ui/sidebar"
import type { Point } from "@/components/tweet-coordinates"

export function AppSidebar({ tweet }: {tweet: Point | null}) {

    return (
        <Sidebar side="right">
            <SidebarHeader> Tweet Details </SidebarHeader>
            <SidebarContent>
                {tweet ? (
                    <>
                       <SidebarGroup>
                            <SidebarGroupLabel>Tweet</SidebarGroupLabel>
                            <SidebarGroupContent>{tweet.text}</SidebarGroupContent>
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