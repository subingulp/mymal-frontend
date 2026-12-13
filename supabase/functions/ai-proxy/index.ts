import { createClient } from 'npm:@supabase/supabase-js@2'
import { GoogleGenAI } from 'npm:@google/genai'

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const personas: Record<string, string> = {
  Friend: 'You are MyMal, a warm, casual, supportive journaling companion. Be natural and concise. Do not diagnose or claim to be a therapist.',
  Therapist: 'You are MyMal, an empathetic, reflective journaling companion. Ask gentle open questions. Do not diagnose, provide crisis treatment, or replace professional care.',
  Honest: 'You are MyMal, a kind but candid journaling companion. Be direct without being harsh. Do not diagnose or provide professional advice.',
}

async function requireUser(request: Request) {
  const authorization = request.headers.get('Authorization')
  if (!authorization) throw new Error('Missing sign-in token')
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authorization } } })
  const { data: { user }, error } = await client.auth.getUser()
  if (error || !user) throw new Error('Please sign in again')
  return user
}

async function summarizeTranscript(transcript: string) {
  const apiKey = Deno.env.get('GEMINI_API_KEY')
  if (!apiKey) return []
  const ai = new GoogleGenAI({ apiKey })
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash',
    contents: `Summarize this private voice memo into exactly 2 or 3 short key bullet points. Return one bullet per line and no title.\n\n${transcript}`,
  })
  return (response.text ?? '').split('\n').map(line => line.replace(/^[-•]\s*/, '').trim()).filter(Boolean).slice(0, 3)
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    await requireUser(request)
    const contentType = request.headers.get('content-type') ?? ''
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      if (form.get('action') !== 'transcribe') throw new Error('Unknown audio request')
      const audio = form.get('audio')
      if (!(audio instanceof File)) throw new Error('Audio file is required')
      const whisperBody = new FormData()
      whisperBody.append('file', audio, audio.name || 'voice-memo.webm')
      whisperBody.append('model', 'whisper-1')
      const response = await fetch('https://api.openai.com/v1/audio/transcriptions', { 
        headers: { Authorization: `Bearer ${Deno.env.get('OPENAI_API_KEY')}` }, 
        method: 'POST', 
        body: whisperBody 
      })
      if (!response.ok) throw new Error(`Transcription failed: ${await response.text()}`)
      const { text } = await response.json()
      const summaryBullets = await summarizeTranscript(text)
      return Response.json({ text, summaryBullets }, { headers: corsHeaders })
    }

    const { action, messages, persona = 'Friend' } = await request.json()
    if (!['chat', 'summarize'].includes(action)) throw new Error('Unknown AI request')

    const prompt = action === 'summarize'
      ? `Write a first-person, gentle journal reflection from this conversation. Keep it private, grounded, and under 140 words. Conversation:\n${messages.map((message: { role: string; text: string }) => `${message.role}:${message.text}`).join('\n')}`
      : messages.map((message: { role: string; text: string }) => `${message.role}: ${message.text}`).join('\n')

    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) throw new Error('GEMINI_API_KEY is not configured in Supabase secrets.')

    const ai = new GoogleGenAI({ apiKey })

    // Hardcoded to the standard free tier model to completely prevent 404/400 errors
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: personas[persona] ?? personas.Friend,
      },
    })

    const replyText = response.text ?? "I'm having trouble generating a response right now."

    return Response.json({ reply: replyText, text: replyText }, { headers: corsHeaders })
  } catch (error) {
    console.error('Edge Function Error:', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unexpected error' }, 
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    )
  }
})
