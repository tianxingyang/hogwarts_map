#!/usr/bin/env python3
"""Offline local HTTP server for the Hogwarts Interactive Atlas."""

import argparse
import functools
import http.server
import os
import socketserver


BASE_DIR = os.path.dirname(os.path.abspath(__file__))

EXPLICIT_MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml; charset=utf-8",
    ".png": "image/png",
    ".webp": "image/webp",
}


class ReusableThreadingTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


class HogwartsRequestHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        **EXPLICIT_MIME_TYPES,
    }

    def guess_type(self, path):
        _, ext = os.path.splitext(path)
        lower_ext = ext.lower()
        if lower_ext in EXPLICIT_MIME_TYPES:
            return EXPLICIT_MIME_TYPES[lower_ext]
        return super().guess_type(path)


def parse_args():
    parser = argparse.ArgumentParser(
        description="Serve the Hogwarts Interactive Atlas locally."
    )
    parser.add_argument(
        "--host",
        default="127.0.0.1",
        help="Host interface to bind (default: 127.0.0.1)",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=int(os.environ.get("PORT", 8000)),
        help="TCP port to listen on (default: PORT env or 8000)",
    )
    return parser.parse_args()


def main():
    args = parse_args()
    handler = functools.partial(HogwartsRequestHandler, directory=BASE_DIR)
    with ReusableThreadingTCPServer((args.host, args.port), handler) as httpd:
        display_host = "127.0.0.1" if args.host == "0.0.0.0" else args.host
        print(
            f"Hogwarts Interactive Atlas serving {BASE_DIR}\n"
            f"Open in browser: http://{display_host}:{args.port}/\n"
            f"Press Ctrl-C to stop.",
            flush=True,
        )
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down Hogwarts Interactive Atlas server.", flush=True)


if __name__ == "__main__":
    main()
