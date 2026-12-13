import { ChevronLeft, Mic, Send, Settings } from 'lucide-react'
import { useState } from 'react'
import { supabase } from '../lib/supabase' // Ensure this path matches where your supabase.js file is!

export default function ChatJournal({ onBack, onFinish, initialMessages, onSettings, personality = 'Friend', onPersonalityChange }) { 
  const [text, setText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [messages, setMessages] = useState(
    initialMessages?.length ? initialMessages : [{role: 'ai', text: 'Hello friend! 👋 How has your afternoon been? Did anything make you smile today?'}]
  )

  const send = async () => {
    if (!text.trim()) return

    // Add user message immediately
    const userMessage = { role: 'user', text }
    const newChatHistory = [...messages, userMessage]
    setMessages(newChatHistory)
    setText('')
    setIsTyping(true) 

    try {
      // Send conversation to your new Supabase Edge Function
      if (!supabase) throw new Error('Supabase is not configured yet')
      const { data, error } = await supabase.functions.invoke('ai-proxy', {
        body: { 
          action: 'chat', 
          persona: personality, 
          messages: newChatHistory 
        },
      })

      if (error) throw error

      // Add Gemini's real response to the screen
      setMessages((current) => [...current, { role: 'ai', text: data.text }])
    } catch (err) {
      console.error("AI connection failed:", err)
      setMessages((current) => [...current, { role: 'ai', text: "Oops, I lost connection for a second. Can you repeat that?" }])
    } finally {
      setIsTyping(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[430px] flex-col bg-[#fffaf5] px-3 pb-3 pt-3 sm:my-5 sm:min-h-[780px] sm:rounded-[2rem] sm:shadow-xl">
      <header className="flex items-center justify-between border-b border-[#f2ebe4] pb-2">
        <button onClick={onBack} className="grid h-7 w-7 place-items-center rounded-lg bg-white shadow-sm"><ChevronLeft size={15}/></button>
        <button onClick={() => onPersonalityChange?.(personality === 'Friend' ? 'Therapist' : personality === 'Therapist' ? 'Honest' : 'Friend')} className="text-center">
          <span className="text-[10px] font-extrabold">◕‿◕ MyMal Assistant</span>
          <small style={{ color:'var(--assistant-accent)' }} className="block text-[7px]">{personality} Mode · tap to change</small>
        </button>
        <button onClick={onSettings} className="grid h-7 w-7 place-items-center rounded-lg bg-white shadow-sm"><Settings size={14}/></button>
      </header>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-1 py-5">
        {messages.map((message, index) => (
          <div key={index} className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : ''}`}>
            {message.role === 'ai' && <span className="mb-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-butter font-hand text-[10px]">◕</span>}
            <p style={message.role === 'user' ? { backgroundColor:'var(--assistant-tint)' } : undefined} className={`max-w-[78%] rounded-2xl px-3 py-2 text-[9px] leading-[1.45] ${message.role === 'user' ? 'rounded-br-md' : 'rounded-bl-md bg-white shadow-sm'}`}>
              {message.text}
            </p>
          </div>
        ))}
        {isTyping && <div className="text-[9px] text-gray-400 pl-8">MyMal is typing...</div>}
      </div>

      <div className="border-t border-[#f2ebe4] pt-2">
        <div className="flex items-center gap-2 rounded-xl bg-white p-1 shadow-sm">
          <input value={text} onChange={event => setText(event.target.value)} onKeyDown={event => event.key === 'Enter' && send()} disabled={isTyping} className="min-w-0 flex-1 border-0 bg-transparent px-2 text-[9px] placeholder:text-ink/35 focus:ring-0 disabled:opacity-50" placeholder="Talk to MyMal…" />
          <button className="grid h-7 w-7 place-items-center rounded-lg bg-[#fff7e9]"><Mic size={13}/></button>
          <button onClick={send} disabled={isTyping} className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-white disabled:opacity-50"><Send size={12}/></button>
        </div>
        <button onClick={() => onFinish(messages)} className="mt-2 w-full rounded-xl bg-ink py-2.5 text-[9px] font-bold text-white">Finish & Save Entry</button>
      </div>
    </main>
  )
}
