
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Bot,
  CalendarDays,
  MessageCircle,
  Send,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react'

import { searchDoctors } from '../../lib/doctorSearch'
import type { Doctor } from '../../lib/doctorSearch'
import { classifyLocally } from '../../lib/healthbot-fallback'
import { detectSpecialty, specialtyMatchTerms } from '../../lib/symptomMap'
import { supabase } from '../../lib/supabase'

type ChatLink = {
  label: string
  to: string
}

type ChatMessage = {
  id: number
  sender: 'bot' | 'patient'
  text: string
  links?: ChatLink[]
  doctors?: Doctor[]
}

type PredictionResponse = {
  intent: string
  confidence: number
  handled: boolean
  reason: string
}

// Set VITE_API_URL to your deployed HealthBot backend URL.
// Example: https://your-healthbot.vercel.app
// Local development falls back to localhost.
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const API_URL = `${API_BASE_URL}/predict`

const suggestedQuestions = [
  'How do I book an appointment?',
  'How can I find a doctor?',
  'Suggest me a Pediatric doctor',
  'How do I cancel an appointment?',
]

// Recognized specialty terms. These are search hints, not
// claims that a specialty exists in the database.
const specialtyAliases: Array<{
  specialty: string
  keywords: string[]
}> = [
  {
    specialty: 'Pediatrics',
    keywords: ['pediatric', 'pediatrics', 'paediatric', 'paediatrics'],
  },
  {
    specialty: 'Cardiology',
    keywords: ['cardiology', 'cardiologist'],
  },
  {
    specialty: 'Dermatology',
    keywords: ['dermatology', 'dermatologist'],
  },
  {
    specialty: 'Neurology',
    keywords: ['neurology', 'neurologist'],
  },
  {
    specialty: 'Orthopedics',
    keywords: ['orthopedics', 'orthopedic', 'orthopaedics', 'orthopaedic'],
  },
  {
    specialty: 'Gynecology',
    keywords: [
      'gynecology',
      'gynecologist',
      'gynaecology',
      'gynaecologist',
    ],
  },
  {
    specialty: 'General Medicine',
    keywords: ['general medicine', 'general physician'],
  },
  {
    specialty: 'Dentistry',
    keywords: ['dentistry', 'dentist'],
  },
  {
    specialty: 'Ophthalmology',
    keywords: ['ophthalmology', 'ophthalmologist'],
  },
  {
    specialty: 'Psychiatry',
    keywords: ['psychiatry', 'psychiatrist'],
  },
]

function extractSpecialty(question: string): string | undefined {
  const normalized = question.toLowerCase()

  for (const item of specialtyAliases) {
    if (
      item.keywords.some((keyword) =>
        normalized.includes(keyword),
      )
    ) {
      return item.specialty
    }
  }

  return undefined
}

function getBotReply(
  result: PredictionResponse,
): Omit<ChatMessage, 'id'> {
  if (result.intent === 'emergency') {
    return {
      sender: 'bot',
      text:
        'If you may be experiencing a medical emergency, contact your local emergency services or go to the nearest emergency department now. Health-Bot cannot assess symptoms or provide emergency medical care.',
    }
  }

  if (
    result.intent === 'out_of_scope' ||
    !result.handled ||
    result.intent === 'unknown'
  ) {
    return {
      sender: 'bot',
      text:
        "I'm Health-Bot for CarePoint Clinic. I can help with appointments, finding doctors, clinic information, account access, and general health information. I can't help with that request, but you can try asking about one of these clinic services.",
      links: [
        { label: 'Explore Doctors', to: '/doctors' },
        { label: 'Book an Appointment', to: '/book' },
      ],
    }
  }

  switch (result.intent) {
    case 'greeting':
      return {
        sender: 'bot',
        text:
          "Hello! Welcome to CarePoint. I'm Health-Bot, your clinic assistant. I can help you navigate appointment services, find doctors, and understand account options. What would you like help with?",
      }

    case 'thanks':
      return {
        sender: 'bot',
        text:
          "You're welcome! I'm here to help you navigate CarePoint's clinic services.",
      }

    case 'book_appointment':
      return {
        sender: 'bot',
        text:
          'You can start the appointment booking process using the link below. Follow the available steps and confirm the details shown by CarePoint.',
        links: [
          { label: 'Book an Appointment', to: '/book' },
        ],
      }

    case 'find_doctor':
      return {
        sender: 'bot',
        text: 'Let me look for doctors in CarePoint.',
      }

    case 'cancel_appointment':
      return {
        sender: 'bot',
        text:
          'Open your appointments page and select the relevant appointment to review the available options. Follow the cancellation instructions shown by CarePoint if cancellation is available.',
        links: [
          {
            label: 'My Appointments',
            to: '/patient/appointments',
          },
        ],
      }

    case 'reschedule_appointment':
      return {
        sender: 'bot',
        text:
          'Open your appointments page and select the appointment you want to change. If rescheduling is supported, follow the options shown by CarePoint.',
        links: [
          {
            label: 'My Appointments',
            to: '/patient/appointments',
          },
        ],
      }

    case 'view_appointments':
      return {
        sender: 'bot',
        text:
          'You can review your scheduled visits and their displayed status on your patient appointments page. I cannot retrieve your personal appointment records directly through this chat.',
        links: [
          {
            label: 'View My Appointments',
            to: '/patient/appointments',
          },
        ],
      }

    case 'account_access':
      return {
        sender: 'bot',
        text:
          'If you are having trouble accessing your account, open the login page. If you do not have an account yet, you can visit the registration page. Never share your password in this chat.',
        links: [
          { label: 'Log In', to: '/login' },
          { label: 'Register', to: '/register' },
        ],
      }

    case 'profile_help':
      return {
        sender: 'bot',
        text:
          'You can review your account information on your profile page. The fields you can edit depend on the options supported by CarePoint.',
        links: [
          { label: 'My Profile', to: '/profile' },
        ],
      }

    case 'services_info':
      return {
        sender: 'bot',
        text:
          "You can explore the services listed in CarePoint to learn what is available. For information about specific specialties or services that isn't shown there, please confirm with clinic staff.",
        links: [
          { label: 'Explore Services', to: '/services' },
          { label: 'Explore Doctors', to: '/doctors' },
        ],
      }

    case 'clinic_info':
      return {
        sender: 'bot',
        text:
          "I don't have verified clinic hours, location, or contact details available through this classifier. Please confirm those details directly with CarePoint clinic staff.",
      }

    case 'medical_advice':
      return {
        sender: 'bot',
        text:
          "I can provide general navigation help for CarePoint, but I can't diagnose conditions, determine how serious your symptoms are, or recommend medication or treatment. Please consult a qualified healthcare professional for personal medical advice. If you may be experiencing an emergency, contact local emergency services immediately.",
      }

    default:
      return {
        sender: 'bot',
        text:
          "I'm not sure how to handle that request yet. I can help you navigate CarePoint's appointment services, doctor directory, and account pages.",
        links: [
          { label: 'Explore Doctors', to: '/doctors' },
          { label: 'Book an Appointment', to: '/book' },
        ],
      }
  }
}

type BotReply = Omit<ChatMessage, 'id'>

type GeminiAnswer = {
  reply: string
  specialty?: string | null
}

// Ask the health-chat Edge Function (Gemini proxy). Returns null
// when the function or key is not configured yet.
async function askGemini(message: string): Promise<GeminiAnswer | null> {
  try {
    const { data, error } = await supabase.functions.invoke(
      'health-chat',
      { body: { message } },
    )
    if (error || !data || typeof data.reply !== 'string') return null
    return data as GeminiAnswer
  } catch {
    return null
  }
}

// Look up active doctors for a specialty and build the reply card.
async function buildDoctorReply(
  specialty: string | undefined,
  intro?: string,
): Promise<BotReply> {
  try {
    const doctors = await searchDoctors(
      specialty ? specialtyMatchTerms(specialty) : undefined,
    )

    if (doctors.length > 0) {
      const found = specialty
        ? `I found ${doctors.length} active doctor${doctors.length === 1 ? '' : 's'} matching ${specialty}:`
        : `I found ${doctors.length} active doctor${doctors.length === 1 ? '' : 's'} in CarePoint:`
      return {
        sender: 'bot',
        text: intro ? `${intro}\n\n${found}` : found,
        doctors,
        links: [{ label: 'Open Doctor Directory', to: '/doctors' }],
      }
    }

    return {
      sender: 'bot',
      text: specialty
        ? `I couldn't find any active doctors matching ${specialty} in the current CarePoint doctor records. You can browse the directory or check with clinic staff.`
        : "I couldn't find any active doctors in the current CarePoint records. Please try the doctor directory or check with clinic staff.",
      links: [{ label: 'Explore Doctors', to: '/doctors' }],
    }
  } catch (error) {
    console.error('Supabase doctor search failed:', error)

    return {
      sender: 'bot',
      text:
        "I understood that you're looking for a doctor, but I couldn't retrieve the doctor records right now. Please try again or open the CarePoint doctor directory.",
      links: [{ label: 'Explore Doctors', to: '/doctors' }],
    }
  }
}

// Turn a Gemini answer into a chat reply, attaching doctor cards
// when Gemini identified a specialty.
async function buildGeminiReply(answer: GeminiAnswer): Promise<BotReply> {
  if (answer.specialty) {
    try {
      const doctors = await searchDoctors(specialtyMatchTerms(answer.specialty))
      if (doctors.length > 0) {
        return {
          sender: 'bot',
          text: answer.reply,
          doctors,
          links: [{ label: 'Open Doctor Directory', to: '/doctors' }],
        }
      }
    } catch {
      // Fall through to the plain text reply.
    }
  }

  return {
    sender: 'bot',
    text: answer.reply,
    links: [
      { label: 'Book an Appointment', to: '/book' },
      { label: 'Explore Doctors', to: '/doctors' },
    ],
  }
}

export default function HealthBot() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      text:
        "Hi! I'm Health-Bot, your CarePoint assistant. Ask me about booking appointments, finding doctors, or managing your visits.",
    },
  ])

  const bottomRef = useRef<HTMLDivElement>(null)

  // Stable, sequential IDs avoid impure Date.now() calls.
  const nextMessageIdRef = useRef(2)

  function createMessageId(): number {
    const id = nextMessageIdRef.current
    nextMessageIdRef.current += 1
    return id
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen, isSending])

  async function sendMessage(value: string) {
    const question = value.trim()

    if (!question || isSending) return

    const patientMessageId = createMessageId()

    setMessages((previous) => [
      ...previous,
      {
        id: patientMessageId,
        sender: 'patient',
        text: question,
      },
    ])

    setInput('')
    setIsSending(true)

    try {
      let reply: BotReply

      // Step 0: emergencies are screened locally and never reach a model.
      if (classifyLocally(question) === 'emergency') {
        reply = getBotReply({
          intent: 'emergency',
          confidence: 1,
          handled: true,
          reason: 'local_emergency_screen',
        })
      } else {
        // Step 1: symptom keywords (English/Bangla) suggest a specialty.
        const symptomSpecialty = detectSpecialty(question)

        if (symptomSpecialty) {
          reply = await buildDoctorReply(
            symptomSpecialty,
            `Based on what you described, a ${symptomSpecialty} specialist would be a good place to start. This is not a diagnosis — please confirm with a doctor.`,
          )
        } else {
          reply = await classifyAndReply(question)
        }
      }

      setMessages((previous) => [
        ...previous,
        {
          id: createMessageId(),
          ...reply,
        },
      ])
    } catch (error) {
      console.error('Health-Bot reply failed:', error)

      const intent = classifyLocally(question)

      setMessages((previous) => [
        ...previous,
        {
          id: createMessageId(),
          ...getBotReply({
            intent,
            confidence: 1,
            handled: intent !== 'unknown',
            reason: 'local_fallback',
          }),
        },
      ])
    } finally {
      setIsSending(false)
    }
  }

  // Step 2+: intent API first, Gemini when the intent is unknown
  // or the API is unreachable, local classifier as the last resort.
  async function classifyAndReply(question: string): Promise<BotReply> {
    let result: PredictionResponse | null = null

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: question }),
      })

      if (!response.ok) {
        throw new Error(
          `Health-Bot API returned ${response.status}`,
        )
      }

      result = await response.json()
    } catch (error) {
      console.error('Health-Bot request failed:', error)
    }

    if (
      result &&
      result.handled &&
      result.intent !== 'unknown' &&
      result.intent !== 'out_of_scope'
    ) {
      // Only query doctor records when the classifier recognizes
      // a supported doctor-search intent.
      if (result.intent === 'find_doctor') {
        return buildDoctorReply(extractSpecialty(question))
      }

      return getBotReply(result)
    }

    // Unknown intent or unreachable API: try Gemini.
    const answer = await askGemini(question)
    if (answer) return buildGeminiReply(answer)

    if (result) return getBotReply(result)

    const intent = classifyLocally(question)
    return getBotReply({
      intent,
      confidence: 1,
      handled: intent !== 'unknown',
      reason: 'local_fallback',
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  return (
    // Full-width mobile positioning prevents the widget from
    // extending beyond narrow phone screens.
    <div className="fixed inset-x-3 bottom-3 z-[9999] flex justify-end sm:inset-x-auto sm:bottom-5 sm:right-5">
      {isOpen ? (
        <section
          aria-label="Health-Bot chat"
          className="flex h-[min(560px,calc(100dvh-1.5rem))] w-full max-w-[380px] flex-col overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-2xl sm:w-[380px]"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 bg-[#173B39] px-4 py-4 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Bot size={23} />
              </span>

              <div className="min-w-0">
                <h2 className="font-bold">Health-Bot</h2>
                <p className="mt-0.5 text-xs text-white/75">
                  CarePoint patient assistant
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Health-Bot"
              className="shrink-0 rounded-lg p-2 transition hover:bg-white/15"
            >
              <X size={21} />
            </button>
          </header>

          <div
            className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-[#F7F9F8] p-3 sm:p-4"
            aria-live="polite"
            aria-busy={isSending}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.sender === 'patient'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                <div
                  className={`min-w-0 max-w-[92%] break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.sender === 'patient'
                      ? 'rounded-br-sm bg-[#A44829] text-white'
                      : 'rounded-bl-sm border border-[#E4EBE7] bg-white text-[#263C3A]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">
                    {message.text}
                  </p>

                  {message.doctors && (
                    <div className="mt-3 space-y-3">
                      {message.doctors.map((doctor) => (
                        <article
                          key={doctor.id}
                          className="overflow-hidden rounded-xl border border-[#DCE5E2] bg-white text-[#263C3A]"
                        >
                          <div className="flex min-w-0 items-start gap-3 p-3">
                            {doctor.photo_url ? (
                              <img
                                src={doctor.photo_url}
                                alt={doctor.full_name}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none'
                                }}
                                className="h-14 w-14 shrink-0 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#E8F0ED]">
                                <UserRound
                                  size={26}
                                  className="text-[#426C67]"
                                />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <h3 className="break-words font-semibold leading-5">
                                {doctor.full_name}
                              </h3>
                              <p className="mt-1 text-xs font-medium text-[#426C67]">
                                {doctor.specialty}
                              </p>

                              {doctor.bio && (
                                <p className="mt-2 line-clamp-3 text-xs leading-5 text-[#57606D]">
                                  {doctor.bio}
                                </p>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  {message.links && (
                    <div className="mt-3 flex flex-col gap-2">
                      {message.links.map((link) => (
                        <Link
                          key={link.to}
                          to={link.to}
                          onClick={() => setIsOpen(false)}
                          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-lg bg-[#E8F0ED] px-3 py-2 text-left text-xs font-semibold text-[#285C53] transition hover:bg-[#D5E6E4]"
                        >
                          {link.to === '/doctors' ? (
                            <Stethoscope size={15} className="shrink-0" />
                          ) : link.to === '/profile' ? (
                            <UserRound size={15} className="shrink-0" />
                          ) : (
                            <CalendarDays size={15} className="shrink-0" />
                          )}
                          <span className="break-words">{link.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div
                  role="status"
                  className="rounded-2xl rounded-bl-sm border border-[#E4EBE7] bg-white px-4 py-3 text-sm text-[#57606D]"
                >
                  Health-Bot is searching...
                </div>
              </div>
            )}

            {messages.length === 1 && !isSending && (
              <div className="pt-1">
                <p className="mb-2 text-xs font-semibold text-[#57606D]">
                  Suggested questions
                </p>

                <div className="flex flex-col items-start gap-2">
                  {suggestedQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      disabled={isSending}
                      onClick={() => void sendMessage(question)}
                      className="max-w-full rounded-full border border-[#D5E0DC] bg-white px-3 py-2 text-left text-xs text-[#426C67] transition hover:border-[#A44829] hover:bg-[#F8FAF9] disabled:opacity-50"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-[#E4EBE7] bg-white p-3"
          >
            <label
              htmlFor="health-bot-input"
              className="sr-only"
            >
              Ask Health-Bot a question
            </label>

            <input
              id="health-bot-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask a question..."
              autoComplete="off"
              maxLength={1000}
              disabled={isSending}
              className="min-w-0 flex-1 rounded-xl border border-[#DCE5E2] px-3 py-3 text-base text-[#101922] outline-none transition placeholder:text-[#89928F] focus:border-[#426C67] focus:ring-2 focus:ring-[#D5E6E4] disabled:bg-[#F7F9F8] sm:text-sm"
            />

            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A44829] text-white transition hover:bg-[#87391F] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={18} />
            </button>
          </form>

          <p className="shrink-0 bg-white px-3 pb-3 text-center text-[10px] leading-4 text-[#7A8580]">
            Automated assistant · Not a substitute for professional medical advice
          </p>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Health-Bot chat"
          className="flex max-w-full items-center gap-3 rounded-full bg-[#173B39] py-3 pl-4 pr-5 text-white shadow-xl transition hover:-translate-y-1 hover:bg-[#24534F] focus:outline-none focus:ring-4 focus:ring-[#D5E6E4]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
            <MessageCircle size={23} />
          </span>

          <span className="min-w-0 text-left">
            <span className="block text-sm font-bold">
              Health-Bot
            </span>
            <span className="block text-xs text-white/75">
              How can I help?
            </span>
          </span>
        </button>
      )}
    </div>
  )
}
