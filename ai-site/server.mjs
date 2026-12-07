// A small AI backend for a website, using Amazon Ergo 1.0 through OpenRouter.
// No dependencies: Node 18+ only. The browser calls POST /api/ai; this server
// holds the API key and enforces the cost limits below.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.AI_MODEL || 'amazon/ergo-1.0';

// Cost limits. Ergo 1.0 lists at about $1 per million input tokens and
// $3 per million output tokens, so one capped call costs well under a cent.
const LIMITS = {
  maxInputChars: Number(process.env.AI_MAX_INPUT_CHARS || 4000), // about 1,000 tokens
  maxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS || 500),
  perIpPerMinute: Number(process.env.AI_PER_IP_PER_MINUTE || 10),
  dailyBudgetUsd: Number(process.env.AI_DAILY_BUDGET_USD || 2),
};
const PRICE = { input: 1.0 / 1e6, output: 3.0 / 1e6 }; // USD per token, list price

const SYSTEM = process.env.AI_SYSTEM_PROMPT ||
  'You are a helpful assistant on a website. Answer briefly and plainly.';

// In-memory counters. They reset when the server restarts; use a shared store
// (Redis, a database) if you run more than one server.
const hits = new Map();
let spend = { day: new Date().toDateString(), usd: 0 };

const rateLimited = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMITS.perIpPerMinute;
};

const overBudget = () => {
  const today = new Date().toDateString();
  if (spend.day !== today) spend = { day: today, usd: 0 };
  return spend.usd >= LIMITS.dailyBudgetUsd;
};

const send = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};

const readBody = (req) => new Promise((resolve, reject) => {
  let size = 0; const chunks = [];
  req.on('data', (c) => { size += c.length; if (size > 64_000) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  req.on('error', reject);
});

async function handleAi(req, res) {
  if (!KEY) return send(res, 500, { error: 'The server has no OPENROUTER_API_KEY set.' });
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
  if (rateLimited(ip)) return send(res, 429, { error: 'Too many requests. Wait a minute and try again.' });
  if (overBudget()) return send(res, 503, { error: 'The daily AI budget is used up. Try again tomorrow.' });

  let input;
  try { input = JSON.parse(await readBody(req)); } catch { return send(res, 400, { error: 'Send JSON: {"message": "..."}' }); }
  const message = typeof input?.message === 'string' ? input.message.trim() : '';
  if (!message) return send(res, 400, { error: 'The message is empty.' });
  if (message.length > LIMITS.maxInputChars) return send(res, 413, { error: `Keep the message under ${LIMITS.maxInputChars} characters.` });

  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${KEY}`,
      'content-type': 'application/json',
      'x-title': process.env.AI_APP_NAME || 'Website AI',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: LIMITS.maxOutputTokens,
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: message }],
    }),
  }).catch((e) => ({ ok: false, status: 502, text: async () => String(e) }));

  if (!r.ok) {
    console.error('OpenRouter error', r.status, (await r.text()).slice(0, 500));
    return send(res, 502, { error: 'The AI service did not answer. Try again shortly.' });
  }
  const data = await r.json();
  const u = data.usage || {};
  const cost = (u.prompt_tokens || 0) * PRICE.input + (u.completion_tokens || 0) * PRICE.output;
  spend.usd += cost;
  console.log(`ai ${MODEL} in=${u.prompt_tokens} out=${u.completion_tokens} cost=$${cost.toFixed(6)} today=$${spend.usd.toFixed(4)}`);
  send(res, 200, { reply: data.choices?.[0]?.message?.content ?? '', usage: { input: u.prompt_tokens, output: u.completion_tokens, usd: Number(cost.toFixed(6)) } });
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };

async function handleStatic(req, res) {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = join(ROOT, path || 'index.html');
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
}

createServer((req, res) => {
  if (req.url === '/api/ai' && req.method === 'POST') return handleAi(req, res).catch((e) => { console.error(e); send(res, 500, { error: 'Server error.' }); });
  if (req.method === 'GET') return handleStatic(req, res);
  res.writeHead(405); res.end();
}).listen(PORT, () => console.log(`AI site on http://localhost:${PORT} using ${MODEL}`));
