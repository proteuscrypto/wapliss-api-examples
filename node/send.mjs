// Send a WhatsApp message with the Wapliss REST API (Node 18+, no dependencies).
//
//   WAPLISS_KEY=wp_live_... WAPLISS_INSTANCE=inst_... node send.mjs 5491100000000 "Hello from Node"
//   WAPLISS_KEY=wp_live_... WAPLISS_INSTANCE=inst_... node send.mjs 5491100000000 --document https://example.com/invoice.pdf "Invoice 0001.pdf"

const KEY = process.env.WAPLISS_KEY;
const INSTANCE = process.env.WAPLISS_INSTANCE;
const BASE = process.env.WAPLISS_BASE || 'https://wapliss.com/api/v1';

if (!KEY || !INSTANCE) {
  console.error('Set WAPLISS_KEY and WAPLISS_INSTANCE first.');
  process.exit(1);
}

const [to, ...rest] = process.argv.slice(2);
if (!to || rest.length === 0) {
  console.error('Usage: node send.mjs <to> "<text>"  |  node send.mjs <to> --document <url> "<fileName>"');
  process.exit(1);
}

let body;
if (rest[0] === '--document') {
  const [, url, fileName] = rest;
  body = { to, type: 'document', content: { url, fileName } };
} else {
  body = { to, type: 'text', content: { text: rest.join(' ') } };
}

const res = await fetch(`${BASE}/instances/${INSTANCE}/send`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const json = await res.json().catch(() => ({}));
if (res.status === 202) {
  console.log(`Queued: ${json.queueId} (track it with the message.sent webhook or GET /messages/queue)`);
} else {
  console.error(`Error ${res.status}:`, json.error || json);
  process.exit(1);
}
