import { supabase } from './supabase'

export async function saveVoiceMemo({ userId, blob, durationSeconds, dailyPromptId = null }) {
  if (!supabase || !userId || !blob) return null

  const memoId = crypto.randomUUID()
  const extension = blob.type.includes('mp4') ? 'm4a' : 'webm'
  const audioPath = `${userId}/${memoId}/recording.${extension}`
  const upload = await supabase.storage.from('voice-memos').upload(audioPath, blob, { contentType: blob.type || 'audio/webm', upsert: false })
  if (upload.error) throw upload.error

  const form = new FormData()
  form.append('action', 'transcribe')
  form.append('audio', new File([blob], `recording.${extension}`, { type: blob.type || 'audio/webm' }))
  const { data, error } = await supabase.functions.invoke('ai-proxy', { body: form })
  if (error) throw error

  const { data: memo, error: memoError } = await supabase
    .from('voice_memos')
    .insert({ id: memoId, user_id: userId, daily_prompt_id: dailyPromptId, audio_path: audioPath, transcript: data.text, summary_bullets: data.summaryBullets ?? [], duration_seconds: Math.round(durationSeconds ?? 0) })
    .select()
    .single()
  if (memoError) throw memoError
  return memo
}
