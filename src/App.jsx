import { useEffect, useState } from 'react'
import AuthScreen from './components/AuthScreen'
import ChatJournal from './components/ChatJournal'
import EntryDetail from './components/EntryDetail'
import JournalComposer from './components/JournalComposer'
import MePage from './components/MePage'
import MobileDashboard from './components/MobileDashboard'
import SettingsSheet from './components/SettingsSheet'
import { blankEntry, seedEntries } from './data'
import { supabase } from './lib/supabase'

const SESSION_KEY = 'mymal-session'
const themes = { Friend:{ accent:'#7e6aae', tint:'#ede7fa' }, Therapist:{ accent:'#518f78', tint:'#ddf4e7' }, Honest:{ accent:'#c66f60', tint:'#ffe0d2' } }
const entriesKey = userId => `mymal-entries:${userId}`
const loadEntries = userId => JSON.parse(localStorage.getItem(entriesKey(userId)) || 'null') || seedEntries
const dayFromDate = date => Number(date.slice(-2))
export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'))
  const [screen, setScreen] = useState('home'), [entries, setEntries] = useState([]), [selected, setSelected] = useState(null), [newDay, setNewDay] = useState(18), [saveChat, setSaveChat] = useState(null), [chatReplay, setChatReplay] = useState(null), [settingsOpen, setSettingsOpen] = useState(false), [dailyPrompt, setDailyPrompt] = useState({ id:null, question:'What small moment would you like to remember from today?' }), [activePrompt, setActivePrompt] = useState(null)
  const [personality, setPersonality] = useState(() => localStorage.getItem('mymal-personality') || 'Friend')
  const [customFaces, setCustomFaces] = useState(() => JSON.parse(localStorage.getItem('mymal-custom-faces') || '["◕‿◕","◡‿◡","•‿•"]'))
  useEffect(() => { setEntries(user ? loadEntries(user.id) : []) }, [user])
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) setUser({ id:session.user.id, name:session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'MyMal friend', email:session.user.email })
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { id:session.user.id, name:session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'MyMal friend', email:session.user.email } : null)
    })
    return () => subscription.unsubscribe()
  }, [])
  useEffect(() => { if (user && entries.length) localStorage.setItem(entriesKey(user.id), JSON.stringify(entries)) }, [entries, user])
  useEffect(() => { if (!supabase) return; supabase.from('daily_prompts').select('id, question').eq('prompt_date', new Date().toISOString().slice(0, 10)).maybeSingle().then(({ data }) => { if (data) setDailyPrompt(data) }) }, [])
  useEffect(() => localStorage.setItem('mymal-personality', personality), [personality])
  useEffect(() => localStorage.setItem('mymal-custom-faces', JSON.stringify(customFaces)), [customFaces])
  const authenticate = account => { localStorage.setItem(SESSION_KEY, JSON.stringify(account)); setUser(account) }
  const logout = async () => { if (supabase) await supabase.auth.signOut(); localStorage.removeItem(SESSION_KEY); setSettingsOpen(false); setSelected(null); setScreen('home'); setUser(null) }
  const openNew = day => { setActivePrompt(null); setNewDay(day); setScreen('compose') }
  const openPromptRecord = prompt => { setActivePrompt(prompt); setNewDay(18); setScreen('compose') }
  const openChat = () => { setChatReplay(null); setScreen('chat') }
  const saveEntry = draft => { const entry = { ...blankEntry, ...draft, id:Date.now(), userId:user.id }; setEntries(current => [...current.filter(item => item.occurredAt !== entry.occurredAt && item.day !== entry.day), entry]); setScreen('home') }
  const backHome = () => { setChatReplay(null); setScreen('home') }
  const toggleFavorite = id => setEntries(current => current.map(entry => entry.id === id ? { ...entry, favorite:!entry.favorite } : entry))
  const addFace = face => setCustomFaces(current => [...current, face])
  const removeFace = face => setCustomFaces(current => current.filter(item => item !== face))
  const theme = themes[personality]
  if (!user) return <Shell theme={theme}><AuthScreen onAuthenticated={authenticate}/></Shell>
  return <><Shell theme={theme}>{screen === 'home' && <MobileDashboard entries={entries} dailyPrompt={dailyPrompt} onPromptRecord={openPromptRecord} onNew={openNew} onSelect={setSelected} onChat={openChat} onSettings={() => setSettingsOpen(true)} onMe={() => setScreen('me')} />}{screen === 'compose' && <JournalComposer user={user} dailyPrompt={activePrompt} day={newDay} customFaces={customFaces} onBack={backHome} onSave={saveEntry} onStartChat={openChat} />}{screen === 'chat' && <ChatJournal personality={personality} onPersonalityChange={setPersonality} initialMessages={chatReplay} onBack={backHome} onFinish={setSaveChat} onSettings={() => setSettingsOpen(true)} />}{screen === 'me' && <MePage user={user} entries={entries} customFaces={customFaces} onAddFace={addFace} onRemoveFace={removeFace} onSelectEntry={setSelected} onToggleFavorite={toggleFavorite} onSettings={() => setSettingsOpen(true)} onBack={backHome}/>}</Shell>{selected && <EntryDetail entry={selected} onClose={() => setSelected(null)} onChat={chat => { setSelected(null); setChatReplay(chat); setScreen('chat') }} />}{settingsOpen && <SettingsSheet personality={personality} onPersonalityChange={setPersonality} onClose={() => setSettingsOpen(false)} onLogOut={logout} user={user}/>} {saveChat && <SaveChatModal defaultDate={`2026-08-${String(newDay).padStart(2, '0')}`} onDiscard={() => { setSaveChat(null); backHome() }} onSave={(kind, date) => { saveEntry({ day:dayFromDate(date), occurredAt:date, mood:'calm', title:'A conversation with myself', body:kind === 'raw' ? saveChat.map(message => `${message.role === 'user' ? 'Me' : 'MyMal'}: ${message.text}`).join('\n\n') : 'This AI conversation was transformed into a private daily reflection. The original chat remains available under Chat Preview.', summary:'A thoughtful conversation that made room for honest feelings.', chat:saveChat }); setSaveChat(null) }} />}</>
}
function Shell({ children, theme }) { return <div style={{ '--assistant-accent':theme.accent, '--assistant-tint':theme.tint }} className="min-h-screen bg-[#292727] py-0 sm:px-4 sm:py-5">{children}</div> }
function SaveChatModal({ defaultDate, onDiscard, onSave }) { const [date, setDate] = useState(defaultDate), [format, setFormat] = useState('summary'); return <div className="fixed inset-0 z-40 grid place-items-center bg-ink/45 p-4 backdrop-blur-sm"><section className="w-full max-w-[360px] rounded-[1.6rem] bg-white p-5 shadow-xl"><span className="grid h-9 w-9 place-items-center rounded-xl bg-butter text-sm">✦</span><h2 className="mt-3 text-lg font-extrabold">Save this conversation?</h2><p className="mt-1 text-[10px] leading-4 text-ink/60">Choose where it belongs, and how you want to remember it.</p><label className="mt-4 block"><span className="text-[9px] font-bold text-ink/60">Journal date</span><input type="date" value={date} onChange={event => setDate(event.target.value)} className="mt-1 block w-full rounded-xl border-[#e9e0d8] bg-[#fffaf5] px-3 py-2 text-[10px] focus:border-ink focus:ring-0"/></label><div className="mt-4 rounded-xl bg-[#fff8f0] p-2"><p className="px-1 text-[9px] font-bold text-ink/60">Save as</p><div className="mt-2 grid grid-cols-2 gap-2"><button onClick={() => setFormat('summary')} className={`rounded-lg p-2 text-left ${format==='summary'?'bg-lavender ring-1 ring-[#a992d7]':'bg-white'}`}><b className="block text-[9px]">AI Summary</b><small className="mt-1 block text-[8px] leading-3 text-ink/55">A polished journal reflection.</small></button><button onClick={() => setFormat('raw')} className={`rounded-lg p-2 text-left ${format==='raw'?'bg-lavender ring-1 ring-[#a992d7]':'bg-white'}`}><b className="block text-[9px]">Raw Chat</b><small className="mt-1 block text-[8px] leading-3 text-ink/55">Every message as it happened.</small></button></div></div><button onClick={() => onSave(format, date)} className="mt-4 w-full rounded-xl bg-ink py-3 text-[10px] font-bold text-white">Save to this date</button><button onClick={onDiscard} className="mt-3 w-full text-[9px] font-bold text-[#b25f5f]">Don’t save this chat</button></section></div> }
