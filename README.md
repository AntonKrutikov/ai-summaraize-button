# Summarize Button

A zero-dependency `<summarize-button>` web component. Drop one `<script>` tag on any page and get a "✨ Summarize with AI" button that posts the neighboring text to your endpoint and renders the response.

Demo*: https://summaraize-button.zuzuka90.workers.dev

*demo using free tier model, so can be slow*

![screenshoot](screenshot.png)

## Drop-in usage

```html
<p class="feedback-text">Some long text to summarize…</p>
<summarize-button source=".feedback-text"></summarize-button>

<script src="https://your-worker.example.com/summarize-button.js?endpoint=https://your-worker.example.com/summarize"></script>
```

That's it. The script registers the custom element and wires every `<summarize-button>` on the page.

### Options

- **`?endpoint=`** (script query): URL that receives `POST { text }` and returns `{ summary }`. Required.
- **`source=`** (element attribute): CSS selector for the text to summarize. Resolved against the button's parent first, then the document. If omitted, the button reads its previous sibling element.

## Backend contract

Any server works as long as it accepts:

```
POST <endpoint>
Content-Type: application/json
{ "text": "..." }

→ 200 { "summary": "..." }
→ 4xx/5xx { "error": "..." }
```

CORS must allow the page's origin if the endpoint is on a different host.

## Reference backend (Cloudflare Worker)

This repo ships a Worker that serves the script and implements `/summarize` against any OpenAI-compatible API (defaults to Google Gemini's free tier).

```bash
npm install
npx wrangler secret put AI_API_KEY   # paste your key
npm run deploy
```

Configure provider/model in `wrangler.toml` (`AI_BASE_URL`, `AI_MODEL`, `AI_SYSTEM_PROMPT`). Run `npm run dev` for a local demo at `http://localhost:8787`.
