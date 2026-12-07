# AI site backend (Amazon Ergo 1.0)

A dependency-free Node server that gives a website cheap AI answers. The browser
posts to `/api/ai`; the server holds the key, calls Amazon Ergo 1.0 through
OpenRouter (`amazon/ergo-1.0`), and enforces cost limits.

## Run it

Needs Node 18 or newer and an OpenRouter API key (openrouter.ai, Keys).

```bash
OPENROUTER_API_KEY=your-key node ai-site/server.mjs
```

Then open http://localhost:8787 for the test page.

## Call it from your site

```js
const r = await fetch('/api/ai', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ message: 'Summarise this paragraph: ...' }),
});
const { reply, usage, error } = await r.json();
```

`usage` reports the tokens used and the estimated cost in US dollars.

## Settings

All optional, set as environment variables.

| Variable | Default | What it does |
|---|---|---|
| `AI_MODEL` | `amazon/ergo-1.0` | Any OpenRouter model ID, to switch models without code changes |
| `AI_SYSTEM_PROMPT` | a short helpful-assistant prompt | Tells the model what your site is and how to answer |
| `AI_MAX_INPUT_CHARS` | 4000 | Longest message accepted (about 1,000 tokens) |
| `AI_MAX_OUTPUT_TOKENS` | 500 | Longest reply |
| `AI_PER_IP_PER_MINUTE` | 10 | Requests per visitor per minute |
| `AI_DAILY_BUDGET_USD` | 2 | Stops answering once the day's estimated spend reaches this |
| `AI_APP_NAME` | Website AI | Name shown in your OpenRouter usage logs |
| `PORT` | 8787 | Port to listen on |

## Cost

Ergo 1.0 lists at about $1 per million input tokens and $3 per million output
tokens on OpenRouter. A capped call (1,000 tokens in, 500 out) costs about
$0.0025, so the default $2 daily budget covers roughly 800 full-length answers.
The budget and rate counters live in memory and reset on restart; use a shared
store if you run more than one server. Also set a credit limit on the key in
OpenRouter as a hard backstop.

## Notes

- Never put the key in browser code. It belongs only in the server's environment.
- OpenRouter's page for Ergo says it does not support tool calling, so this
  backend sends plain chat messages only.
