"""Receive Wapliss webhooks and verify their signature (Python 3.9+, standard library only).

    WAPLISS_WEBHOOK_SECRET=a-long-random-secret PORT=3000 python webhook_server.py

Expose it with HTTPS and set the URL with
PUT /api/v1/instances/{id}/settings  {"webhookUrl": "...", "webhookSecret": "..."}
"""

import hashlib
import hmac
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

SECRET = os.environ.get("WAPLISS_WEBHOOK_SECRET", "").encode()
PORT = int(os.environ.get("PORT", "3000"))


def valid_signature(raw: bytes, signature: str) -> bool:
    if not SECRET or not signature:
        return False
    expected = hmac.new(SECRET, raw, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("Content-Length", 0)))  # raw bytes, not re-serialized JSON
        if not valid_signature(raw, self.headers.get("X-Wapliss-Signature", "")):
            self.send_response(401)
            self.end_headers()
            return
        self.send_response(200)  # answer fast (Wapliss waits up to 6 s), then process
        self.end_headers()
        self.wfile.write(b"ok")

        event = json.loads(raw)
        if event.get("event") == "incoming_message":
            m = event["data"]
            print(f"[{event['instanceId']}] {m.get('senderName') or m.get('from')}: {m.get('text') or '(' + m.get('type', '') + ')'}")
            media = m.get("media") or {}
            if media.get("signedUrl"):
                print("  file (valid 1 h):", media["signedUrl"])
        else:
            print(event.get("event"), event.get("data"))

    def log_message(self, *args):  # keep the console clean
        pass


if __name__ == "__main__":
    print(f"Listening for Wapliss webhooks on :{PORT}")
    HTTPServer(("", PORT), Handler).serve_forever()
