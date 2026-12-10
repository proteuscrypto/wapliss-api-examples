// Receive Wapliss webhooks and verify their signature (Node 18+, no dependencies).
//
//   WAPLISS_WEBHOOK_SECRET=a-long-random-secret PORT=3000 node webhook-server.mjs
//
// Expose it with HTTPS (a reverse proxy, a tunnel or your host) and set the URL with
// PUT /api/v1/instances/{id}/settings  {"webhookUrl": "...", "webhookSecret": "..."}

import http from 'node:http';
import crypto from 'node:crypto';

const SECRET = process.env.WAPLISS_WEBHOOK_SECRET || '';
const PORT = Number(process.env.PORT || 3000);

function validSignature(rawBody, signature) {
  if (!SECRET || typeof signature !== 'string') return false;
  const expected = crypto.createHmac('sha256', SECRET).update(rawBody).digest('hex');
  const a = Buffer.from(signature, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

http
  .createServer((req, res) => {
    if (req.method !== 'POST') {
      res.writeHead(405).end();
      return;
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks); // verify the raw bytes, not re-serialized JSON
      if (!validSignature(raw, req.headers['x-wapliss-signature'])) {
        res.writeHead(401).end('invalid signature');
        return;
      }
      res.writeHead(200).end('ok'); // answer fast (Wapliss waits up to 6 s), then process

      const event = JSON.parse(raw.toString('utf8'));
      switch (event.event) {
        case 'incoming_message': {
          const m = event.data;
          console.log(`[${event.instanceId}] ${m.senderName || m.from}: ${m.text || `(${m.type})`}`);
          if (m.media?.signedUrl) console.log('  file (valid 1 h):', m.media.signedUrl);
          break;
        }
        case 'message.sent':
        case 'message.failed':
          console.log(`[${event.instanceId}] ${event.event}`, event.data);
          break;
        case 'instance.connected':
        case 'instance.disconnected':
          console.log(`[${event.instanceId}] WhatsApp ${event.event.split('.')[1]}`);
          break;
        default:
          console.log('event', event.event);
      }
    });
  })
  .listen(PORT, () => console.log(`Listening for Wapliss webhooks on :${PORT}`));
