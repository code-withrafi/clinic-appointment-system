// Health-Bot Gemini proxy (Supabase Edge Function).
// Keeps the Gemini API key server-side. Set it with:
//   supabase secrets set GEMINI_API_KEY=<your-key>

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')
const MODEL = 'gemini-2.0-flash'
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`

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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (!GEMINI_API_KEY) {
    return jsonResponse(
      { error: 'GEMINI_API_KEY is not configured' },
      500,
    )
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

  try {
    const geminiRes = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          { role: 'user', parts: [{ text: message.trim().slice(0, 1000) }] },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          maxOutputTokens: 300,
        },
      }),
    })

    if (!geminiRes.ok) {
      console.error('Gemini error:', geminiRes.status, await geminiRes.text())
      return jsonResponse({ error: 'Gemini request failed' }, 502)
    }

    const geminiData = await geminiRes.json()
    const text: string | undefined =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text

    if (!text) {
      return jsonResponse({ error: 'Empty Gemini response' }, 502)
    }

    const parsed = JSON.parse(text)
    const specialty =
      typeof parsed.specialty === 'string' &&
      SPECIALTIES.includes(parsed.specialty)
        ? parsed.specialty
        : null

    return jsonResponse({ reply: String(parsed.reply ?? ''), specialty })
  } catch (error) {
    console.error('health-chat failed:', error)
    return jsonResponse({ error: 'Unexpected error' }, 500)
  }
})
