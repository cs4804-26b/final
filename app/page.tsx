// Header code from: https://hyperui.dev/components/marketing/headers/
"use client"

import { Slider } from "@/components/ui/slider"
import { MapView } from "@/components/map-view"
import { useCallback, useState } from "react"
import * as d3 from "d3"
import { DAY, start } from "@/lib/days"
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import type { Point } from "@/components/tweet-coordinates"

const format = d3.utcFormat("%a, %b %d")

export default function Home() {
  return (
    <SidebarProvider
      defaultOpen={false}
      className="h-svh min-h-0 overflow-hidden [--sidebar-width:40rem] [--sidebar-width-mobile:20rem]"
    >
      <Dashboard />
    </SidebarProvider>
  )
}

// Inside SidebarProvider so it can open the sidebar with useSidebar().
function Dashboard() {
  // for slider
  const [range, setRange] = useState <{ startDate: number; numDays: number } | null>(null)
  const [day, setDay] = useState(0)

  //side panel
  const [selected, setSelected] = useState<Point | null> (null)
  const { isMobile, setOpen, setOpenMobile } = useSidebar()

  const handleSelectTweet = useCallback((p: Point) => {
    setSelected(p)
    if (isMobile) setOpenMobile(true)
    else setOpen(true)
  }, [isMobile, setOpen, setOpenMobile])
 

  //setting the date range 
  const handleDateRange = (min: number, max: number) => {
    const startDate = start(min)
    setRange({startDate, numDays: Math.floor((max - startDate) / DAY) + 1})
    setDay(0)
  }

  // move the slider one day, clamped to the date range
  const stepDay = (delta: number) => {
    if (!range) return
    setDay((d) => Math.min(range.numDays - 1, Math.max(0, d + delta)))
  }

  return (
      <>
      <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden">

        <header className="shrink-0 bg-gray-100 font-sans">
          <div className="mx-auto flex h-16 w-full items-center gap-8 px-4 sm:px-6 lg:px-8 ">
            <div className="flex flex-1 items-center justify-end md:justify-between">
              <nav aria-label="Global" className="hidden md:block">
                <ul className="flex items-center gap-6 text-lg">
                  <li>Team Name Not Found</li>
                  <li>
                    <a className="text-gray-500 transition hover:text-gray-500/75" href="/">
                      Map
                    </a>
                  </li>
                  <li>
                    <a
                      className="text-gray-500 transition hover:text-gray-500/75"
                      href="/CS4804 Team Name Not Found Process Book.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Information
                    </a>
                  </li>
                  <li>
                    <a className="text-gray-500 transition hover:text-gray-500/75" href="https://github.com/geoai-lab/DisasterLocDesc">
                      Dataset
                    </a>
                  </li>
                </ul>
              </nav>

              <div className="flex items-center gap-4">

                <button
                    type="button"
                    aria-expanded="false"
                    aria-controls="mobile-menu"
                    className="block rounded-sm bg-gray-100 p-2.5 text-gray-600 transition hover:text-gray-600/75 md:hidden"
                >
                  <span className="sr-only">Toggle menu</span>
                  <svg
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      className="size-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
          <nav
              id="mobile-menu"
              aria-label="Mobile"
              className="inset-x-0 top-16 bottom-auto m-0 h-auto w-full border-0 border-b border-gray-200 bg-white p-4 shadow-sm md:hidden"
          >
            <ul className="space-y-1">
              <li>
                <a
                    className="block rounded-md px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100"
                    href="#"
                >
                  Map
                </a>
              </li>
            </ul>
          </nav>
        </header>

        <main className="relative min-h-0 w-full flex-1">
          <MapView day={day} start={range?.startDate ?? null} onExtent={handleDateRange} onSelect={handleSelectTweet}/>

          <div className="absolute bottom-8 left-1/2 z-[1000] w-3/7 -translate-x-1/2 flex items-center justify-end md:justify-between bg-gray-100 py-5 rounded-md px-3">
            <div className={"mb-2 text-center text-sm font-medium text-gray-600"}>
              {range ? format(new Date(range.startDate + day * DAY)) : "Loading tweets"}
            </div>
            <button
                type="button"
                aria-label="Previous day"
                disabled={!range || day <= 0}
                onClick={() => stepDay(-1)}
                className="mx-2 flex size-9 shrink-0 items-center justify-center rounded-md text-3xl leading-none text-gray-600 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <span className="-mt-1">-</span>
            </button>
            
            <Slider
                disabled={!range}
                value={[day]}
                min={0}
                max={range ? range.numDays - 1 : 1}
                step={1}
                onValueChange={(v) => setDay(Array.isArray(v) ? v[0] : v)}
                className="mx-auto w-full max-w-2xl bg-gray-600 rounded-md"
            />
            <button
                type="button"
                aria-label="Next day"
                disabled={!range || day >= range.numDays - 1}
                onClick={() => stepDay(1)}
                className="mx-2 flex size-9 shrink-0 items-center justify-center rounded-md text-3xl leading-none text-gray-600 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <span className="-mt-1">+</span>
            </button>
          </div>
        </main>

        <div className="absolute top-20 right-3 z-[1000] rounded-md bg-gray-100 shadow-sm">
          <SidebarTrigger />
        </div>
      </div>
      <AppSidebar tweet = {selected} />

      </>
  );
}
