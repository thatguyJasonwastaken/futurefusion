#!/usr/bin/env python3
"""Serve the Futurefusion body-part classification demo."""

from __future__ import annotations

import hashlib
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / "static"
MAX_IMAGE_BYTES = 8 * 1024 * 1024
BODY_PARTS = ("Hand", "Face", "Arm", "Leg", "Foot", "Torso")


def simulate_classification(image: bytes) -> dict[str, Any]:
    """Return a stable mock result; this is not machine-learning inference."""
    if not image:
        raise ValueError("Image data cannot be empty.")

    digest = hashlib.sha256(image).digest()
    return {
        "label": BODY_PARTS[digest[0] % len(BODY_PARTS)],
        "confidence": 60 + digest[1] % 35,
        "is_demo": True,
    }


class DemoHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def do_POST(self) -> None:
        if self.path != "/api/classify":
            self.send_error(404, "Not found")
            return

        content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip()
        if not content_type.startswith("image/"):
            self._send_json(415, {"error": "Please send an image file."})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid image size."})
            return

        if content_length <= 0:
            self._send_json(400, {"error": "Choose or capture an image first."})
            return
        if content_length > MAX_IMAGE_BYTES:
            self._send_json(413, {"error": "Images must be 8 MB or smaller."})
            return

        image = self.rfile.read(content_length)
        if len(image) != content_length:
            self._send_json(400, {"error": "The image upload was incomplete."})
            return

        self._send_json(200, simulate_classification(image))

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: Any) -> None:
        print(f"{self.address_string()} - {format % args}")


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 8000), DemoHandler)
    print("Futurefusion is running at http://127.0.0.1:8000")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Futurefusion.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
