// Health-Bot AI proxy (Supabase Edge Function).
// Keeps provider API keys server-side. Providers are tried in order;
// the first one with a configured secret answers:
//   1. Groq   — GROQ_API_KEY   (free tier, fast)
//   2. Grok   — XAI_API_KEY    (paid)
//   3. Gemini — GEMINI_API_KEY (free tier)
// Set secrets with: supabase secrets set GROQ_API_KEY=<key>
// Optional model overrides: GROQ_MODEL, XAI_MODEL, GEMINI_MODEL

const SPECIALTIES = [
  'Cardiology',
  'Dermatology',
  'Dentistry',
  'Gynecology',
  'General Medicine',
  'Neurology',
  'Ophthalmology',
  'Orthopedics',
  'Pediatrics',
  'Psychiatry',
]

const SYSTEM_PROMPT = `You are Health-Bot, the navigation assistant for the CarePoint clinic appointment system.

Rules you must always follow:
- You are NOT a doctor. Never diagnose, never suggest medication, dosage, or treatment.
- If the user describes symptoms, say which kind of specialist they should see and set "specialty" to exactly one of: ${SPECIALTIES.join(', ')}. Otherwise set "specialty" to null.
- If the message sounds like a medical emergency (severe chest pain, trouble breathing, heavy bleeding, unconsciousness), tell them to contact local emergency services immediately and set "specialty" to null.
- Help with clinic navigation: booking appointments, finding doctors, services, opening hours, accounts.
- You do NOT have verified clinic hours, location, contact details, or prices. Never invent them — say you don't have that information and suggest confirming with clinic staff.
- Answer in the same language the user writes in (English or Bangla). Keep the reply to 1-3 short sentences.

Respond with ONLY this JSON object, no markdown, no extra text:
{"reply": "<your short reply>", "specialty": "<one of the specialties or null>"}`

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

type ProviderResult = { ok: true; text: string } | { ok: false; status: number; detail: string }

// Free tiers occasionally return 429/503 under load; retry once.
async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  let res = await fetch(url, init)
  if (res.status === 429 || res.status === 503) {
    await new Promise(resolve => setTimeout(resolve, 1500))
    res = await fetch(url, init)
  }
  return res
}

// Groq and xAI both expose OpenAI-compatible chat-completions APIs.
async function askOpenAICompatible(
  name: string,
  url: string,
  apiKey: string,
  model: string,
  message: string,
): Promise<ProviderResult> {
  const res = await fetchWithRetry(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: message },
      ],
      temperature: 0.3,
      max_tokens: 300,
      response_format: { type: 'json_object' },
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    console.error(`${name} error:`, res.status, detail)
    return { ok: false, status: res.status, detail: detail.slice(0, 500) }
  }

  const data = await res.json()
  const text: string | undefined = data?.choices?.[0]?.message?.content
  return text ? { ok: true, text } : { ok: false, status: 502, detail: `Empty ${name} response` }
}

async function askGemini(apiKey: string, model: string, message: string): Promise<ProviderResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
  const res = await fetchWithRetry(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: message }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.3,
        maxOutputTokens: 300,
      },
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    console.error('Gemini error:', res.status, detail)
    return { ok: false, status: res.status, detail: detail.slice(0, 500) }
  }

  const data = await res.json()
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text
  return text ? { ok: true, text } : { ok: false, status: 502, detail: 'Empty Gemini response' }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  let message: unknown
  try {
    message = (await req.json()).message
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400)
  }

  if (typeof message !== 'string' || !message.trim()) {
    return jsonResponse({ error: 'message is required' }, 400)
  }

  const cleanMessage = message.trim().slice(0, 1000)
  const providers: Array<() => Promise<ProviderResult>> = []
  const errors: string[] = []

  const groqKey = Deno.env.get('GROQ_API_KEY')
  if (groqKey) {
    providers.push(() =>
      askOpenAICompatible(
        'Groq',
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        Deno.env.get('GROQ_MODEL') ?? 'openai/gpt-oss-120b',
        cleanMessage,
      ),
    )
  }

  const xaiKey = Deno.env.get('XAI_API_KEY')
  if (xaiKey) {
    providers.push(() =>
      askOpenAICompatible(
        'Grok',
        'https://api.x.ai/v1/chat/completions',
        xaiKey,
        Deno.env.get('XAI_MODEL') ?? 'grok-3-mini',
        cleanMessage,
      ),
    )
  }

  const geminiKey = Deno.env.get('GEMINI_API_KEY')
  if (geminiKey) {
    providers.push(() =>
      askGemini(
        geminiKey,
        Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.8-flash',
        cleanMessage,
      ),
    )
  }

  if (providers.length === 0) {
    return jsonResponse({ error: 'No AI provider key is configured' }, 500)
  }

  for (const ask of providers) {
    try {
      const result = await ask()
      if (!result.ok) {
        errors.push(result.detail)
        continue
      }

      try {
        const parsed = JSON.parse(result.text)
        const specialty =
          typeof parsed.specialty === 'string' && SPECIALTIES.includes(parsed.specialty)
            ? parsed.specialty
            : null
        return jsonResponse({ reply: String(parsed.reply ?? ''), specialty })
      } catch {
        errors.push('Provider returned non-JSON text')
      }
    } catch (error) {
      console.error('health-chat provider failed:', error)
      errors.push(String(error))
    }
  }

  return jsonResponse(
    { error: 'All AI providers failed', detail: errors.join(' | ').slice(0, 500) },
    502,
  )
})
