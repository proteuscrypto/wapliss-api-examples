# Wapliss API examples: WhatsApp REST API and webhooks

Copy-paste examples to **send and receive WhatsApp messages from your own code or automations** with the [Wapliss](https://wapliss.com/?utm_source=github&utm_medium=readme&utm_campaign=wapliss-api-examples) REST API: curl, Node.js, Python and n8n, plus signed webhooks for incoming messages.

Wapliss links your own WhatsApp number (like WhatsApp Web) and exposes it through an [MCP server for AI assistants](https://github.com/proteuscrypto/wapliss) **and** a REST API with webhooks. Same account, same send queue, same limits.

- Base URL: `https://wapliss.com/api/v1`
- OpenAPI 3.1: [`https://wapliss.com/openapi.json`](https://wapliss.com/openapi.json)
- Auth: `Authorization: Bearer wp_live_…` (or `X-API-Key: wp_live_…`)

## Wapliss API: quick summary | Resumen

**English:** Use the Wapliss WhatsApp REST API and signed webhooks to send messages, read chats and receive events from your application or automation. This repository includes runnable examples for curl, Node.js, Python and n8n. [Create a free Wapliss account](https://wapliss.com/?utm_source=github&utm_medium=readme&utm_campaign=wapliss-api-examples) and see the [API documentation](https://wapliss.com/docs).

**Español:** Integra WhatsApp en tu aplicación con la API REST y los webhooks firmados de Wapliss. Aquí encontrarás ejemplos para curl, Node.js, Python y n8n para enviar mensajes, consultar chats y recibir eventos. [Crea una cuenta gratuita](https://wapliss.com/?utm_source=github&utm_medium=readme&utm_campaign=wapliss-api-examples) y consulta la [documentación de la API](https://wapliss.com/docs).

## Contents

- [1. Get an API key](#1-get-an-api-key)
- [2. Find your instance id](#2-find-your-instance-id)
- [3. Send messages](#3-send-messages)
- [4. Read chats and messages](#4-read-chats-and-messages)
- [5. Receive messages with webhooks](#5-receive-messages-with-webhooks)
- [6. Track delivery](#6-track-delivery)
- [Errors](#errors)
- [Limits](#limits)
- [Code in this repo](#code-in-this-repo)

## 1. Get an API key

1. Create a free account at [wapliss.com](https://wapliss.com/?utm_source=github&utm_medium=readme&utm_campaign=wapliss-api-examples) and link WhatsApp with the QR code.
2. Dashboard → **Settings → API keys** → create a key. It starts with `wp_live_`. Keep it secret.

```bash
export WAPLISS_KEY="wp_live_xxxxxxxxxxxxxxxx"
```

## 2. Find your instance id

Each linked WhatsApp number is an *instance*.

```bash
curl -s https://wapliss.com/api/v1/instances \
  -H "Authorization: Bearer $WAPLISS_KEY"
```

```json
{
  "success": true,
  "instances": [
    { "id": "inst_869719", "name": "Main", "status": "connected", "connectedPhone": "34612345678" }
  ]
}
```

```bash
export WAPLISS_INSTANCE="inst_869719"
```

## 3. Send messages

`POST /api/v1/instances/{id}/send` with `{ "to", "type", "content" }`.

- `to`: number with country code and no `+` (`5491100000000`), or a WhatsApp chat id (`…@s.whatsapp.net`; groups `…@g.us`).
- Files go by **public https URL**.
- Responds **202** with `status: "queued"` and a `queueId`. Queued is not delivered yet: see [Track delivery](#6-track-delivery).

**Text**

```bash
curl -s -X POST "https://wapliss.com/api/v1/instances/$WAPLISS_INSTANCE/send" \
  -H "Authorization: Bearer $WAPLISS_KEY" \
  -H "Content-Type: application/json" \
  -d '{"to":"5491100000000","type":"text","content":{"text":"Hi! Your order is ready."}}'
```

```json
{ "success": true, "status": "queued", "queueId": "q_…", "to": "5491100000000", "type": "text" }
```

**All message types**

| `type` | `content` | Notes |
| --- | --- | --- |
| `text` | `{ "text": "Hello" }` | |
| `image` | `{ "url": "https://…/photo.jpg", "caption": "optional" }` | |
| `document` | `{ "url": "https://…/invoice.pdf", "fileName": "Invoice 0001.pdf", "caption": "optional" }` | `fileName` required |
| `voice` | `{ "url": "https://…/note.ogg" }` | Voice note (PTT). Use OGG/Opus so it plays as a voice note |
| `audio` | `{ "url": "https://…/audio.mp3" }` | Audio as a file |
| `video` | `{ "url": "https://…/clip.mp4", "caption": "optional" }` | |
| `location` | `{ "latitude": -34.6, "longitude": -58.4, "name": "optional" }` | |
| `contact` | `{ "name": "Ana", "phone": "5491100000000" }` | |
| `poll` | `{ "question": "Which day?", "options": ["Mon", "Tue"] }` | 2 to 12 options |

**Document example**

```bash
curl -s -X POST "https://wapliss.com/api/v1/instances/$WAPLISS_INSTANCE/send" \
  -H "Authorization: Bearer $WAPLISS_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "to": "5491100000000",
    "type": "document",
    "content": { "url": "https://example.com/invoice.pdf", "fileName": "Invoice 0001.pdf", "caption": "Here is your invoice" }
  }'
```

URLs pointing to private or internal addresses are rejected.

## 4. Read chats and messages

**List chats** (newest first, paginated):

```bash
curl -s "https://wapliss.com/api/v1/instances/$WAPLISS_INSTANCE/chats?limit=20" \
  -H "Authorization: Bearer $WAPLISS_KEY"
```

Query parameters: `limit` (max 100), `cursor` (from `nextCursor`), `filter=unread`, `search=<name or number>`.

**Messages of one chat:**

```bash
curl -s "https://wapliss.com/api/v1/instances/$WAPLISS_INSTANCE/chats/34612345678@s.whatsapp.net/messages?limit=50" \
  -H "Authorization: Bearer $WAPLISS_KEY"
```

Messages with a file include a `media` object with `url` / `downloadUrl` (need your API key) and a `signedUrl` that works **without headers for 1 hour** (handy to show an image or play a voice note in a no-code app). Voice notes include `transcription` when available.

## 5. Receive messages with webhooks

Set your webhook URL and a secret for the instance:

```bash
curl -s -X PUT "https://wapliss.com/api/v1/instances/$WAPLISS_INSTANCE/settings" \
  -H "Authorization: Bearer $WAPLISS_KEY" \
  -H "Content-Type: application/json" \
  -d '{"webhookUrl":"https://your-server.example.com/wapliss","webhookSecret":"a-long-random-secret"}'
```

Send a test event: `POST /api/v1/webhooks/test`. See recent deliveries: `GET /api/v1/webhooks/logs`.

**Events**

| `event` | When |
| --- | --- |
| `incoming_message` | Someone wrote to your number (text, image, voice note, document…) |
| `message.sent` | A queued message was sent |
| `message.failed` | A queued message could not be sent |
| `instance.connected` / `instance.disconnected` | Your WhatsApp link changed state |
| `test.ping` | Test from `POST /webhooks/test` |

**Payload** (`incoming_message`):

```json
{
  "event": "incoming_message",
  "instanceId": "inst_869719",
  "timestamp": "2026-12-09T22:15:03.120Z",
  "data": {
    "id": "3EB0A1B2C3D4",
    "from": "5491100000000",
    "senderName": "Carlos",
    "text": "Hi, is the order ready?",
    "isGroup": false,
    "chatId": "5491100000000@s.whatsapp.net",
    "type": "text"
  }
}
```

For files, `type` is `image`, `audio`, `video` or `document` and `data.media` has the same fields as in the messages endpoint. In groups, `data.participant` is the author.

**Verify the signature.** Each request carries `X-Wapliss-Signature`: the hex HMAC-SHA256 of the **raw request body** with your `webhookSecret`. Compare with the raw bytes, not a re-serialized JSON. Examples: [`node/webhook-server.mjs`](node/webhook-server.mjs), [`python/webhook_server.py`](python/webhook_server.py). Reply 2xx within 6 seconds; do heavy work asynchronously.

## 6. Track delivery

- Webhooks `message.sent` / `message.failed`, or
- `GET /api/v1/messages/queue` to see the status of recent queued messages.

## Errors

```json
{ "success": false, "error": { "code": "missing_file_name", "message": "…" } }
```

Codes: `missing_to`, `unsupported_type`, `missing_text`, `missing_url`, `invalid_url`, `missing_file_name`, `invalid_location`, `invalid_contact`, `invalid_poll`, `instance_not_found`, `quota_exceeded`.

## Limits

| | Free | Pro (US$ 7/month) |
| --- | --- | --- |
| Messages sent per day (API + AI) | 100, to up to 3 contacts | 2,000 per number |
| Chats readable by API | 3 (pinned or most recent), last 7 days | All, full history |
| Files through the API | No | Yes |

No bulk or unsolicited messaging. Use it for conversations people expect (orders, bookings, support), and follow WhatsApp's terms. Pricing: [wapliss.com/pricing](https://wapliss.com/pricing?utm_source=github&utm_medium=readme&utm_campaign=wapliss-api-examples).

## Code in this repo

| File | What it does |
| --- | --- |
| [`node/send.mjs`](node/send.mjs) | Send text or a document (Node 18+, no dependencies) |
| [`node/webhook-server.mjs`](node/webhook-server.mjs) | Receive webhooks and verify the signature (Node 18+, no dependencies) |
| [`python/send.py`](python/send.py) | Send text or a document (Python 3.9+, standard library) |
| [`python/webhook_server.py`](python/webhook_server.py) | Receive webhooks and verify the signature (Python 3.9+, standard library) |
| [`n8n/README.md`](n8n/README.md) | Send and receive WhatsApp messages in n8n with HTTP Request and Webhook nodes |

## Related

- [proteuscrypto/wapliss](https://github.com/proteuscrypto/wapliss): the MCP server for Claude, ChatGPT, Gemini, Copilot and other assistants
- [proteuscrypto/whatsapp-ai-prompts](https://github.com/proteuscrypto/whatsapp-ai-prompts): prompts to use WhatsApp with AI
- [proteuscrypto/whatsapp-mcp-guide](https://github.com/proteuscrypto/whatsapp-mcp-guide): options to connect WhatsApp to AI assistants

---

MIT License. Wapliss is a product of NetDigitalTech LLC. WhatsApp is a trademark of WhatsApp LLC; this project is not affiliated with WhatsApp or Meta.
