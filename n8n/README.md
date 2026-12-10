# Wapliss + n8n: send and receive WhatsApp messages

Uses only built-in nodes (**HTTP Request** and **Webhook**). No community node needed.

## Credentials

1. In Wapliss: **Settings → API keys** → create a key (`wp_live_…`).
2. In n8n: **Credentials → New → Header Auth**
   - Name: `Authorization`
   - Value: `Bearer wp_live_…`

## Send a WhatsApp message

Add an **HTTP Request** node:

| Field | Value |
| --- | --- |
| Method | `POST` |
| URL | `https://wapliss.com/api/v1/instances/inst_XXXX/send` |
| Authentication | Generic credential type → Header Auth → the credential above |
| Send Body | On, `JSON` |
| Body | see below |

```json
{
  "to": "{{ $json.phone }}",
  "type": "text",
  "content": { "text": "Hi {{ $json.name }}, your appointment is confirmed for {{ $json.date }}." }
}
```

The response is `202` with `queueId`. For a PDF use `"type": "document"` and `"content": { "url": "https://…/file.pdf", "fileName": "Quote.pdf" }`.

## Receive WhatsApp messages

1. Add a **Webhook** node: method `POST`, path `wapliss`. Copy its **Production URL**.
2. Register it in Wapliss (once), for example with another HTTP Request node or curl:

   ```bash
   curl -X PUT "https://wapliss.com/api/v1/instances/inst_XXXX/settings" \
     -H "Authorization: Bearer wp_live_…" -H "Content-Type: application/json" \
     -d '{"webhookUrl":"https://YOUR-N8N/webhook/wapliss","webhookSecret":"a-long-random-secret"}'
   ```

3. Add an **IF** node: `{{ $json.body.event }}` equals `incoming_message`.
4. Use the fields: `{{ $json.body.data.from }}`, `{{ $json.body.data.senderName }}`, `{{ $json.body.data.text }}`, `{{ $json.body.data.type }}`.

**Signature (recommended):** enable the Webhook node option *Raw Body*, then in a **Code** node compute `HMAC-SHA256(rawBody, secret)` in hex and compare it with the `x-wapliss-signature` header. Discard the request if they differ.

## Ideas

- New form submission → WhatsApp confirmation to the customer.
- Incoming WhatsApp message with the word "price" → add a row to Google Sheets and notify Slack.
- Daily at 9:00 → read unanswered chats (`GET …/chats?filter=unread`) and email yourself a summary.

Keep it to conversations people expect. No bulk or unsolicited messaging.
