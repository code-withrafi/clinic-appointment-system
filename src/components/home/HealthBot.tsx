import { useState, useRef, useEffect } from 'react'
import { Bot, Send, X } from 'lucide-react'

const API = 'http://127.0.0.1:8000/predict'

export default function HealthBot() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [msgs, setMsgs] = useState([{ from: 'bot', text: "Hi! I'm Health-Bot. Ask me about appointments or doctors." }])
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, open])

  async function send(text: string) {
    if (!text.trim() || busy) return
    setMsgs(m => [...m, { from: 'me', text }]); setInput(''); setBusy(true)
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text }) })
      const { intent, handled } = await res.json()
      let reply = !handled || intent === 'unknown' ? "I'm not sure about that. Try asking about appointments or finding a doctor."
        : intent === 'emergency' ? 'Call emergency services now. I cannot handle emergencies.'
        : intent === 'book_appointment' ? 'Go to /book to book an appointment.'
        : intent === 'find_doctor' ? 'Go to /doctors to browse our doctors.'
        : intent === 'cancel_appointment' ? 'Visit your appointments page to cancel.'
        : 'Happy to help! Ask about bookings, doctors, or your account.'
      setMsgs(m => [...m, { from: 'bot', text: reply }])
    } catch { setMsgs(m => [...m, { from: 'bot', text: "Can't reach the bot right now." }]) }
    finally { setBusy(false) }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[400px] w-[320px] flex-col rounded-xl border bg-white shadow-xl">
          <div className="flex items-center justify-between bg-teal-900 p-3 text-white">
            <span className="flex items-center gap-2"><Bot size={18} /> Health-Bot</span>
            <button onClick={() => setOpen(false)}><X size={18} /></button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {msgs.map((m, i) => <div key={i} className={`max-w-[85%] rounded-lg p-2 text-sm ${m.from === 'me' ? 'ml-auto bg-orange-700 text-white' : 'bg-gray-100'}`}>{m.text}</div>)}
            {busy && <div className="text-sm text-gray-500">Typing...</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={e => { e.preventDefault(); send(input) }} className="flex gap-2 border-t p-2">
            <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask..." className="flex-1 rounded border px-2 py-1 text-sm" />
            <button disabled={busy || !input.trim()} className="rounded bg-orange-700 p-2 text-white disabled:opacity-40"><Send size={16} /></button>
          </form>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-full bg-teal-900 px-4 py-3 text-white shadow-xl"><Bot size={20} /> Health-Bot</button>
      )}
    </div>
  )
}
