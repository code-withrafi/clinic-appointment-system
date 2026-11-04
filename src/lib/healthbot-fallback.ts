// Local intent classifier used when the Health-Bot API is unreachable.
// Mirrors the deterministic rules in healthbot-ml/src/predict.py, plus
// keyword rules for the remaining intents.

const EMERGENCY_PHRASES = [
  'chest pain',
  'severe bleeding',
  'struggling to breathe',
  'difficulty breathing',
  'cannot breathe',
  "can't breathe",
  'unconscious',
  'having a stroke',
  'medical emergency',
  'collapsed suddenly',
  'call 911',
  'call an ambulance',
  'heart attack',
  'not breathing',
  'throat is closing',
]

const DOCTOR_ACTIONS =
  /\b(find|search for|look for|looking for|suggest|recommend|show|list|browse|help me find|help me choose)\b/

const DOCTOR_TERMS =
  /\b(doctor|doctors|physician|physicians|specialist|specialists|pediatrician|pediatricians|cardiologist|cardiologists|dermatologist|neurologist|surgeon|surgeons|general medicine|general practitioner|general practitioners|dentist|dentists|gynecologist|ophthalmologist|psychiatrist|medical staff|clinic doctor|clinic doctors)\b/

const SPECIALTY_TERMS =
  /\b(pediatrics|paediatrics|pediatric|paediatric|cardiology|cardiologist|dermatology|dermatologist|neurology|neurologist|orthopedics|orthopaedics|gynecology|gynaecology|gynecologist|gynaecologist|general medicine|general practitioner|dentistry|dentist|ophthalmology|ophthalmologist|psychiatry|psychiatrist|surgeon|surgery)\b/

const SERVICE_TERMS =
  /\b(service|services|checkup|check-up|health check|health checkup|child health|vaccination|vaccine|x-ray|xray|blood test|lab test|laboratory|screening|physical examination)\b/

const SERVICE_ACTIONS =
  /\b(find|search|show|list|browse|suggest|recommend|available|offer|offers|provide|provides|have|has|explore|what|which|tell me about)\b/

const INTENT_RULES: Array<[string, RegExp]> = [
  ['reschedule_appointment', /\b(reschedule|postpone|change (my )?appointment|move (my )?appointment)\b/],
  ['cancel_appointment', /\b(cancel)\b/],
  ['book_appointment', /\b(book|booking|make an appointment|new appointment|schedule (an |a )?(appointment|visit|consultation))\b/],
  ['view_appointments', /\b(appointments?|upcoming visit|appointment history)\b/],
  ['account_access', /\b(log ?in|sign ?in|sign ?up|password|forgot|register|create (an )?account)\b/],
  ['profile_help', /\b(profile|personal details|my details|update my (name|email|phone|info|information))\b/],
  ['clinic_info', /\b(hours|opening|closing|open|close|location|address|directions|where are you|contact|phone number)\b/],
  ['thanks', /\b(thanks?|thx|thank you)\b/],
  ['greeting', /\b(hi|hello|hey|good (morning|afternoon|evening)|greetings)\b/],
  ['medical_advice', /\b(symptoms?|pain|fever|headache|medicine|medication|diagnosis|sick|ill(ness)?|disease|treatment|hurts?|ache)\b/],
  ['services_info', SERVICE_TERMS],
  ['find_doctor', /\b(doctors?|specialists?|physicians?)\b/],
]

export function classifyLocally(message: string): string {
  const normalized = message.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!normalized) return 'unknown'

  // Emergency screening has the highest priority.
  if (EMERGENCY_PHRASES.some(phrase => normalized.includes(phrase))) {
    return 'emergency'
  }

  // Service discovery takes priority over doctor matching.
  if (SERVICE_TERMS.test(normalized) && SERVICE_ACTIONS.test(normalized)) {
    return 'services_info'
  }

  // Explicit doctor and specialty search requests.
  if (
    DOCTOR_ACTIONS.test(normalized) &&
    (DOCTOR_TERMS.test(normalized) || SPECIALTY_TERMS.test(normalized))
  ) {
    return 'find_doctor'
  }

  // Keyword rules for the remaining intents, most specific first.
  for (const [intent, pattern] of INTENT_RULES) {
    if (pattern.test(normalized)) return intent
  }

  return 'unknown'
}
