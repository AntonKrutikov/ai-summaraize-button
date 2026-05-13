import OpenAI from 'openai';

const DEFAULT_MAX_INPUT_CHARS = 4000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/summarize') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders() });
      }
      if (request.method !== 'POST') {
        return jsonError(405, 'Method not allowed');
      }
      return handleSummarize(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

async function handleSummarize(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'Invalid JSON body');
  }

  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text) return jsonError(400, 'Missing "text" field');
  const maxInputChars = Number(env.AI_MAX_INPUT_CHARS) || DEFAULT_MAX_INPUT_CHARS;
  if (text.length > maxInputChars) {
    return jsonError(400, `Text too long (max ${maxInputChars} characters)`);
  }

  if (!env.AI_API_KEY) {
    return jsonError(500, 'Server misconfigured: AI_API_KEY missing');
  }
  if (!env.AI_MODEL) {
    return jsonError(500, 'Server misconfigured: AI_MODEL missing');
  }
  if (!env.AI_SYSTEM_PROMPT) {
    return jsonError(500, 'Server misconfigured: AI_SYSTEM_PROMPT missing');
  }

  const client = new OpenAI({
    apiKey: env.AI_API_KEY,
    baseURL: env.AI_BASE_URL || undefined,
  });

  let completion;
  try {
    completion = await client.chat.completions.create({
      model: env.AI_MODEL,
      messages: [
        { role: 'system', content: env.AI_SYSTEM_PROMPT },
        { role: 'user', content: text },
      ],
      max_tokens: 120,
      temperature: 0.3,
    });
  } catch (err) {
    console.error('AI request failed', err);
    const status = typeof err?.status === 'number' ? err.status : 502;
    return jsonError(status >= 400 && status < 600 ? status : 502, 'AI service error');
  }

  const summary = completion?.choices?.[0]?.message?.content?.trim();
  if (!summary) {
    return jsonError(502, 'AI service returned an empty summary');
  }

  return new Response(JSON.stringify({ summary }), {
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
    },
  });
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function jsonError(status, message) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
    },
  });
}
