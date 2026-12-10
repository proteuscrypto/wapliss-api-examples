"""Send a WhatsApp message with the Wapliss REST API (Python 3.9+, standard library only).

    WAPLISS_KEY=wp_live_... WAPLISS_INSTANCE=inst_... python send.py 5491100000000 "Hello from Python"
    WAPLISS_KEY=wp_live_... WAPLISS_INSTANCE=inst_... python send.py 5491100000000 --document https://example.com/invoice.pdf "Invoice 0001.pdf"
"""

import json
import os
import sys
import urllib.error
import urllib.request

KEY = os.environ.get("WAPLISS_KEY")
INSTANCE = os.environ.get("WAPLISS_INSTANCE")
BASE = os.environ.get("WAPLISS_BASE", "https://wapliss.com/api/v1")


def send(to: str, type_: str, content: dict) -> dict:
    req = urllib.request.Request(
        f"{BASE}/instances/{INSTANCE}/send",
        data=json.dumps({"to": to, "type": type_, "content": content}).encode(),
        headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.load(resp)
    except urllib.error.HTTPError as err:
        body = err.read().decode(errors="replace")
        raise SystemExit(f"Error {err.code}: {body}")


if __name__ == "__main__":
    if not KEY or not INSTANCE:
        raise SystemExit("Set WAPLISS_KEY and WAPLISS_INSTANCE first.")
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)

    to, args = sys.argv[1], sys.argv[2:]
    if args[0] == "--document":
        result = send(to, "document", {"url": args[1], "fileName": args[2]})
    else:
        result = send(to, "text", {"text": " ".join(args)})
    print(f"Queued: {result.get('queueId')} (track it with the message.sent webhook or GET /messages/queue)")
