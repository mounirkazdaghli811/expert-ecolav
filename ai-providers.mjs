// Only interpretation can fail over. No provider has tools or a path to the database.
export const AI_MODEL = 'qwen/qwen3.8-27b';
export const VOICE_MODEL = 'whisper-large-v3';
const clean = value => typeof value === 'string' ? value.trim() : '';

function providers(env) {
  const account = clean(env.CLOUDFLARE_ACCOUNT_ID);
  const cfModel = clean(env.CLOUDFLARE_MODEL) || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
  const validCF = /^[0-9a-f]{32}$/i.test(account) && /^@(cf|hf)\/[\w-]+\/[\w-][\w.-]*$/.test(cfModel);
  const entries = [
    ['Gemini', env.GEMINI_API_KEY, clean(env.GEMINI_MODEL) || 'gemini-3.1-flash-lite',
      'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'],
    ['Cloudflare Workers AI', validCF ? env.CLOUDFLARE_API_TOKEN : '', cfModel,
      'https://api.cloudflare.com/client/v4/accounts/' + account + '/ai/run/' + cfModel],
    ['Groq', env.GROQ_API_KEY, clean(env.GROQ_MODEL) || AI_MODEL,
      'https://api.groq.com/openai/v1/chat/completions'],
    ['Grok (xAI)', env.XAI_API_KEY, clean(env.XAI_MODEL) || 'grok-4.7',
      'https://api.x.ai/v1/chat/completions']
  ];
  return entries.filter(([, key]) => clean(key)).map(([name, key, model, url]) =>
    ({name, key: clean(key), model, url}));
}

export function aiStatus(env = process.env) {
  const chain = providers(env);
  return {
    configured: chain.length > 0,
    providers: chain.map(p => p.name),
    model: chain[0]?.model ?? null,
    voice: clean(env.GROQ_API_KEY) ? VOICE_MODEL : null
  };
}

function failure(message, status, reason, retry = true) {
  return Object.assign(new Error(message), {status, reason, retry});
}

async function attempt(p, messages, validate, schema, fetcher, timeout) {
  const workersAI = p.name === 'Cloudflare Workers AI';
  const body = workersAI
    ? {messages, response_format: {type: 'json_schema', json_schema: schema}}
    : {model: p.model, messages, response_format: {type: 'json_object'}};
  if (p.name === 'Gemini' || workersAI) body.max_tokens = 1800;
  else body.max_completion_tokens = 1800;
  if (workersAI || p.name === 'Groq') body.temperature = 0.1;
  const signal = AbortSignal.timeout(timeout);
  let response;
  try {
    response = await fetcher(p.url, {
      method: 'POST', redirect: 'error', signal,
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + p.key},
      body: JSON.stringify(body)
    });
  } catch {
    throw failure('AI provider temporarily unavailable.', 503, signal.aborted ? 'timeout' : 'network');
  }
  if (!response.ok) {
    // Do not relay response bodies. They may contain user data or API key fragments.
    await response.body?.cancel().catch(() => {});
    if (response.status === 429) throw failure('AI quota reached. Please retry later.', 429, 'HTTP 429');
    throw failure('AI provider rejected the request.', 503, 'HTTP ' + response.status);
  }
  let choice;
  try {
    const data = await response.json();
    if (workersAI && data.result?.response != null) {
      choice = {message: {content: data.result.response}};
    } else {
      choice = (data.choices ?? data.result?.choices)?.[0];
    }
  } catch {
    throw failure('Invalid response from AI provider.', 502, 'unreadable response');
  }
  if (choice?.message?.refusal || ['content_filter','safety'].includes(choice?.finish_reason)) {
    throw failure('Command declined. Rephrase the command.', 422, 'declined', false);
  }
  const raw = choice?.message?.content;
  if (raw == null || (choice.finish_reason && choice.finish_reason !== 'stop')) {
    throw failure('AI response could not be validated. Rephrase the command.', 502, 'missing or truncated content');
  }
  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw failure('AI response could not be validated. Rephrase the command.', 502, 'invalid JSON');
  }
  try {
    return validate(parsed);
  } catch {
    throw failure('AI response could not be validated. Rephrase the command.', 502, 'invalid action');
  }
}

export async function interpretWithFallback(messages, validate, schema, {env = process.env, fetcher = fetch} = {}) {
  const chain = providers(env);
  if (!chain.length) throw failure('AI API key not configured.', 503, 'no providers');
  const attempted = [];
  // Share a bounded wait across all configured providers. Never repeat a provider.
  const timeout = Math.floor(30000 / chain.length);
  for (const p of chain) {
    attempted.push(p.name);
    try {
      const intent = await attempt(p, messages, validate, schema, fetcher, timeout);
      return {...intent, provider: p.name, attempted};
    } catch (error) {
      if (!error.retry || attempted.length === chain.length) throw error;
    }
  }
}

// Optional, time-limited check during a release. No admin session, customer data or actions.
export async function verifyProviders(messages, validate, schema, {env = process.env, fetcher = fetch, log = console.info} = {}) {
  const remaining = Date.parse(env.AI_VERIFY_UNTIL) - Date.now();
  if (!(remaining > 0 && remaining <= 600000)) return;
  await Promise.all(providers(env).map(async p => {
    let outcome;
    try {
      const intent = await attempt(p, messages, validate, schema, fetcher, 12000);
      outcome = intent.action === 'planning' && intent.date === '2030-01-05' ? 'OK' : 'unexpected action';
    } catch (err) {
      outcome = err.reason || 'unavailable';
    }
    log('EcoLav AI check | ' + p.name + ' | ' + outcome);
  }));
}
