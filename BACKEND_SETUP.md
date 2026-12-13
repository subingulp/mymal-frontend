# MyMal backend setup

This project has a safe architecture: the browser talks to Supabase; Supabase Edge Functions call Whisper and Gemini. Never put `OPENAI_API_KEY` or `GEMINI_API_KEY` in `.env.local` or React code—users could extract them from the website.

## 1. Create Supabase

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. In **SQL Editor**, run `supabase/migrations/20260828_mymal.sql`.
3. In **Authentication → Providers**, enable Email. Add `http://localhost:5173` to allowed redirect URLs for development and add your real HTTPS domain before launch.
4. In **Project Connect**, copy the Project URL and Publishable key into a new `.env.local`, using `.env.example` as the template.
5. Run `npm install` again; this installs `@supabase/supabase-js`.

The SQL makes every journal and chat row belong to `auth.uid()`, and Row Level Security prevents one person from reading another person's private content.

## 2. Replace browser-only accounts

Replace the demo account calls in `AuthScreen.jsx` with Supabase Auth:

```js
import { supabase } from './lib/supabase'

// Sign up
await supabase.auth.signUp({ email, password })

// Log in
await supabase.auth.signInWithPassword({ email, password })

// Log out
await supabase.auth.signOut()
```

In `App.jsx`, read the session with `supabase.auth.getUser()` and subscribe to `supabase.auth.onAuthStateChange`. Query entries with `.from('entries').select()`; the row-level rules automatically limit the result to the signed-in user.

## 3. Store audio safely

Upload the `Blob` recorded by `MediaRecorder` to a private path such as `${user.id}/${entryId}/memo.webm`:

```js
await supabase.storage.from('voice-memos').upload(path, audioBlob, { contentType: 'audio/webm' })
```

Save only `path` to `entries.audio_path`. For playback, request a short-lived signed URL with `createSignedUrl`; do not make voice memos public.

## 4. Add Whisper and Gemini server-side

Install the Supabase CLI, link it to your project, then set the secrets. The below belongs in your own terminal—not in the React app.

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set OPENAI_API_KEY=YOUR_OPENAI_KEY
supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_KEY
supabase secrets set GEMINI_MODEL=YOUR_SELECTED_GEMINI_MODEL
supabase secrets set APP_ORIGIN=https://your-domain.com
supabase functions deploy ai-proxy
```

`supabase/functions/ai-proxy/index.ts` is the server function supplied with this project. It requires a Supabase login token, sends voice files to OpenAI's transcription endpoint with `whisper-1`, and calls Gemini for chat/summaries. The API keys remain in Supabase secrets.

Call it from the signed-in React app:

```js
const { data, error } = await supabase.functions.invoke('ai-proxy', {
  body: { action: 'chat', persona: 'Friend', messages },
})
```

For audio transcription, send `FormData` with `action=transcribe` and the recorded `audio` `File`. Display the returned `data.text` as an editable draft before saving it—voice recognition can make mistakes.

## 5. Chat save behaviour

The UI now opens a save sheet after `Finish & Save Entry`. The person can choose a journal date, choose **AI Summary** or **Raw Chat**, or choose **Don't save this chat**. A written entry has the corresponding **Full story / AI summary** switch before its save button.

When you wire the Gemini function in, use the returned summary as `entries.summary`, preserve the original text in `entries.body`, and insert every chat message into `chat_messages` only if the person chooses to save it.
