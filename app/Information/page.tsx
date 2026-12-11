import Link from "next/link";

export default function InformationPage() {
    return (
        <>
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


            <main>
                <h1>About Us</h1>
            </main>
        </>

    );
}