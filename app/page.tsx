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
import Link from "next/link";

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
            {/*<a className="block text-teal-600" href="#">*/}
            {/*  <span className="sr-only">Home</span>*/}
            {/*  <svg*/}
            {/*      className="h-8"*/}
            {/*      viewBox="0 0 28 24"*/}
            {/*      fill="none"*/}
            {/*      xmlns="http://www.w3.org/2000/svg"*/}
            {/*      aria-hidden="true"*/}
            {/*  >*/}
            {/*    <path*/}
            {/*        d="M0.41 10.3847C1.14777 7.4194 2.85643 4.7861 5.2639 2.90424C7.6714 1.02234 10.6393 0 13.695 0C16.7507 0 19.7186 1.02234 22.1261 2.90424C24.5336 4.7861 26.2422 7.4194 26.98 10.3847H25.78C23.7557 10.3549 21.7729 10.9599 20.11 12.1147C20.014 12.1842 19.9138 12.2477 19.81 12.3047H19.67C19.5662 12.2477 19.466 12.1842 19.37 12.1147C17.6924 10.9866 15.7166 10.3841 13.695 10.3841C11.6734 10.3841 9.6976 10.9866 8.02 12.1147C7.924 12.1842 7.8238 12.2477 7.72 12.3047H7.58C7.4762 12.2477 7.376 12.1842 7.28 12.1147C5.6171 10.9599 3.6343 10.3549 1.61 10.3847H0.41ZM23.62 16.6547C24.236 16.175 24.9995 15.924 25.78 15.9447H27.39V12.7347H25.78C24.4052 12.7181 23.0619 13.146 21.95 13.9547C21.3243 14.416 20.5674 14.6649 19.79 14.6649C19.0126 14.6649 18.2557 14.416 17.63 13.9547C16.4899 13.1611 15.1341 12.7356 13.745 12.7356C12.3559 12.7356 11.0001 13.1611 9.86 13.9547C9.2343 14.416 8.4774 14.6649 7.7 14.6649C6.9226 14.6649 6.1657 14.416 5.54 13.9547C4.4144 13.1356 3.0518 12.7072 1.66 12.7347H0V15.9447H1.61C2.39051 15.924 3.154 16.175 3.77 16.6547C4.908 17.4489 6.2623 17.8747 7.65 17.8747C9.0377 17.8747 10.392 17.4489 11.53 16.6547C12.1468 16.1765 12.9097 15.9257 13.69 15.9447C14.4708 15.9223 15.2348 16.1735 15.85 16.6547C16.9901 17.4484 18.3459 17.8738 19.735 17.8738C21.1241 17.8738 22.4799 17.4484 23.62 16.6547ZM23.62 22.3947C24.236 21.915 24.9995 21.664 25.78 21.6847H27.39V18.4747H25.78C24.4052 18.4581 23.0619 18.886 21.95 19.6947C21.3243 20.156 20.5674 20.4049 19.79 20.4049C19.0126 20.4049 18.2557 20.156 17.63 19.6947C16.4899 18.9011 15.1341 18.4757 13.745 18.4757C12.3559 18.4757 11.0001 18.9011 9.86 19.6947C9.2343 20.156 8.4774 20.4049 7.7 20.4049C6.9226 20.4049 6.1657 20.156 5.54 19.6947C4.4144 18.8757 3.0518 18.4472 1.66 18.4747H0V21.6847H1.61C2.39051 21.664 3.154 21.915 3.77 22.3947C4.908 23.1889 6.2623 23.6147 7.65 23.6147C9.0377 23.6147 10.392 23.1889 11.53 22.3947C12.1468 21.9165 12.9097 21.6657 13.69 21.6847C14.4708 21.6623 15.2348 21.9135 15.85 22.3947C16.9901 23.1884 18.3459 23.6138 19.735 23.6138C21.1241 23.6138 22.4799 23.1884 23.62 22.3947Z"*/}
            {/*        fill="currentColor"*/}
            {/*    />*/}
            {/*  </svg>*/}
            {/*</a>*/}

            <div className="flex flex-1 items-center justify-end md:justify-between">
              <nav aria-label="Global" className="hidden md:block">
                <ul className="flex items-center gap-6 text-lg">
                  <li className={"font-bold text-xl"}>Team Name Not Found</li>
                  <li>
                    <a className="text-gray-500 transition hover:text-gray-500/75" href="/">
                      Map
                    </a>
                  </li>
                  <li>
                    <a className="text-gray-500 transition hover:text-gray-500/75" href="/information">
                      Information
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
