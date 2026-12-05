#!/usr/bin/env python3
# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///

import argparse
import functools
from pathlib import Path
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

SITE_DIR = Path(__file__).resolve().parent / "site"

class DevHandler(SimpleHTTPRequestHandler):
    # explcit MIME types
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".json": "application/json",
        ".css": "text/css",
        ".html": "text/html",
    }

    def end_headers(self) -> None:
        # disable caching
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:
        sys.stderr.write(f"{self.address_string()} {format % args}\n")


def main() -> None:
    parser = argparse.ArgumentParser(description="Static dev server")
    parser.add_argument("-p", "--port", type=int, default=8000)
    parser.add_argument("-a", "--all", action="store_true",
                        help="binds to 0.0.0.0 to allow viewing the site from other devices on your network")
    args = parser.parse_args()

    if not SITE_DIR.is_dir():
        sys.exit(f"Site directory not found: {SITE_DIR}")

    addr = "localhost"
    if args.all:
        addr = "0.0.0.0"

    handler = functools.partial(DevHandler, directory=str(SITE_DIR))

    with ThreadingHTTPServer((addr, args.port), handler) as server:
        print(f"Serving {SITE_DIR} at http://{addr}:{args.port}  (Ctrl+C to stop)")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
