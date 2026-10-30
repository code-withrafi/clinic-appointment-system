import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bot,
  CalendarCheck,
  Clock,
  MessageCircleHeart,
  Phone,
  SendHorizontal,
  Stethoscope,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

const API_BASE: string =
  import.meta.env.VITE_HEALTHBOT_API_URL ?? 'http://127.0.0.1:8000'
const STORAGE_KEY = 'healthbot-messages'

type BotAction = { label: string; to: string }

type Message = {
  from: 'bot' | 'me'
  text: string
  time: number
  action?: BotAction
}

type Reply = { text: string; action?: BotAction }

const FALLBACK_REPLY: Reply = {
  text: "I'm not sure about that. Try asking about appointments, doctors, or our clinic services.",
}

const INTENT_REPLIES: Record<string, Reply> = {
  greeting: {
    text: 'Hello! I can help you book appointments, find doctors, or answer questions about our clinic.',
  },
  thanks: {
    text: "You're welcome! Let me know if there's anything else I can help with.",
  },
  book_appointment: {
    text: 'You can book an appointment in under a minute — pick a doctor and a time that suits you.',
    action: { label: 'Book an appointment', to: '/book' },
  },
  find_doctor: {
    text: 'Browse our doctors by specialty and see their profiles, experience, and availability.',
    action: { label: 'Browse doctors', to: '/doctors' },
  },
  cancel_appointment: {
    text: 'You can cancel an upcoming appointment from your appointments page.',
    action: { label: 'My appointments', to: '/patient/appointments' },
  },
  reschedule_appointment: {
    text: 'To reschedule, open your appointments page and choose a new time for your visit.',
    action: { label: 'My appointments', to: '/patient/appointments' },
  },
  view_appointments: {
    text: 'All of your upcoming and past appointments are listed on your appointments page.',
    action: { label: 'View my appointments', to: '/patient/appointments' },
  },
  account_access: {
    text: 'Having trouble signing in? You can reset your password from the login page, or create a new account.',
    action: { label: 'Go to login', to: '/login' },
  },
  profile_help: {
    text: 'You can view and update your personal details on your profile page.',
    action: { label: 'Open my profile', to: '/profile' },
  },
  services_info: {
    text: 'We offer general consultations, specialist visits, diagnostics, and follow-up care.',
    action: { label: 'See our services', to: '/services' },
  },
  clinic_info: {
    text: 'Our clinic is open Monday to Saturday, 8:00–20:00. You can reach us through the contact details in the footer below.',
  },
  medical_advice: {
    text: "I can't give medical advice, but our doctors can. Book a consultation and they'll be happy to help.",
    action: { label: 'Book a consultation', to: '/book' },
  },
  emergency: {
    text: 'This sounds like an emergency. Please call emergency services or go to the nearest emergency room immediately — I cannot handle emergencies.',
  },
}

const QUICK_REPLIES = [
  { label: 'Book appointment', text: 'I want to book an appointment', Icon: CalendarCheck },
  { label: 'Find a doctor', text: 'Help me find a doctor', Icon: Stethoscope },
  { label: 'Opening hours', text: 'What are your opening hours?', Icon: Clock },
  { label: 'Emergency', text: 'I have a medical emergency', Icon: Phone },
]

function loadMessages(fallback: Message): Message[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return [fallback]
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return [fallback]
    return parsed.filter(
      (m): m is Message =>
        typeof m === 'object' && m !== null &&
        'from' in m && 'text' in m && 'time' in m,
    )
  } catch {
    return [fallback]
  }
}

function formatTime(time: number) {
  return new Date(time).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function HealthBot() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const firstName = profile?.full_name.split(' ')[0]

  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [msgs, setMsgs] = useState<Message[]>(() =>
    loadMessages({
      from: 'bot',
      text: `Hi${firstName ? ` ${firstName}` : ''}! I'm Health-Bot. Ask me about appointments, doctors, or our clinic.`,
      time: Date.now(),
    }),
  )
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fabRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(msgs))
    } catch {
      // Storage full or unavailable — chat history simply won't persist.
    }
  }, [msgs])

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
      inputRef.current?.focus()
    }
  }, [msgs, open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        fabRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  async function send(text: string) {
    if (!text.trim() || busy) return
    setMsgs(m => [...m, { from: 'me', text, time: Date.now() }])
    setInput('')
    setBusy(true)
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) throw new Error(`Bot API responded ${res.status}`)
      const { intent, handled } = await res.json()
      const reply =
        !handled || intent === 'unknown'
          ? FALLBACK_REPLY
          : (INTENT_REPLIES[intent] ?? FALLBACK_REPLY)
      setMsgs(m => [...m, { from: 'bot', text: reply.text, time: Date.now(), action: reply.action }])
      setOffline(false)
    } catch {
      setMsgs(m => [
        ...m,
        { from: 'bot', text: "I can't reach the bot service right now. Please try again in a moment.", time: Date.now() },
      ])
      setOffline(true)
    } finally {
      setBusy(false)
    }
  }

  function clearChat() {
    setMsgs([
      {
        from: 'bot',
        text: `Hi${firstName ? ` ${firstName}` : ''}! I'm Health-Bot. Ask me about appointments, doctors, or our clinic.`,
        time: Date.now(),
      },
    ])
  }

  function go(action: BotAction) {
    setOpen(false)
    navigate(action.to)
  }

  const lastBotIndex = msgs.map(m => m.from).lastIndexOf('bot')

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div
          role="dialog"
          aria-label="Health-Bot chat"
          className="chat-panel-enter flex h-[560px] max-h-[calc(100dvh-5rem)] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        >
          <div className="flex items-center gap-3 bg-teal-900 p-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-800">
              <Bot size={20} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold">
                Health-Bot
                <span
                  className={`inline-block h-2 w-2 rounded-full ${offline ? 'bg-amber-400' : 'bg-green-400'}`}
                  title={offline ? 'Offline' : 'Online'}
                />
              </p>
              <p className="text-xs text-teal-200">
                {offline ? 'Offline — retrying on next message' : 'Online assistant'}
              </p>
            </div>
            <button
              onClick={clearChat}
              aria-label="Clear chat"
              className="rounded p-1.5 text-teal-200 hover:bg-teal-800 hover:text-white"
            >
              <Trash2 size={16} aria-hidden />
            </button>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded p-1.5 text-teal-200 hover:bg-teal-800 hover:text-white"
            >
              <X size={18} aria-hidden />
            </button>
          </div>

          <div role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-3">
            {msgs.map((m, i) => (
              <div key={i}>
                <div className={`flex items-end gap-2 ${m.from === 'me' ? 'flex-row-reverse' : ''}`}>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      m.from === 'me' ? 'bg-orange-700 text-white' : 'bg-teal-100 text-teal-900'
                    }`}
                  >
                    {m.from === 'me' ? <User size={14} aria-hidden /> : <Bot size={14} aria-hidden />}
                  </span>
                  <div className={`max-w-[75%] ${m.from === 'me' ? 'text-right' : ''}`}>
                    <div
                      className={`rounded-2xl px-3 py-2 text-sm ${
                        m.from === 'me'
                          ? 'rounded-br-sm bg-orange-700 text-white'
                          : 'rounded-bl-sm bg-gray-100 text-gray-900'
                      }`}
                    >
                      {m.text}
                    </div>
                    <p className="mt-0.5 px-1 text-[10px] text-gray-400">{formatTime(m.time)}</p>
                    {m.action && (
                      <button
                        onClick={() => go(m.action!)}
                        className="motion-button mt-1 rounded-full bg-teal-900 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        {m.action.label} →
                      </button>
                    )}
                  </div>
                </div>
                {i === lastBotIndex && !busy && (
                  <div className="ml-9 mt-2 flex flex-wrap gap-1.5">
                    {QUICK_REPLIES.map(({ label, text, Icon }) => (
                      <button
                        key={label}
                        onClick={() => send(text)}
                        className="flex items-center gap-1.5 rounded-full border border-teal-900/30 px-2.5 py-1 text-xs text-teal-900 hover:bg-teal-50"
                      >
                        <Icon size={12} aria-hidden />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="flex items-end gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-100 text-teal-900">
                  <Bot size={14} aria-hidden />
                </span>
                <div className="flex gap-1 rounded-2xl rounded-bl-sm bg-gray-100 px-3 py-2.5" aria-label="Health-Bot is typing">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-gray-400" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-gray-400" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-gray-400" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={e => {
              e.preventDefault()
              send(input)
            }}
            className="flex gap-2 border-t p-2"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about appointments, doctors…"
              aria-label="Message Health-Bot"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="rounded-lg bg-orange-700 p-2.5 text-white disabled:opacity-40"
            >
              <SendHorizontal size={16} aria-hidden />
            </button>
          </form>
        </div>
      ) : (
        <button
          ref={fabRef}
          onClick={() => {
            setOpen(true)
            setSeen(true)
          }}
          aria-label="Open Health-Bot chat"
          className="motion-button relative flex items-center gap-2 rounded-full bg-teal-900 px-4 py-3 text-white shadow-xl"
        >
          <MessageCircleHeart size={20} aria-hidden />
          Health-Bot
          {!seen && (
            <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-orange-500" />
            </span>
          )}
        </button>
      )}
    </div>
  )
}
