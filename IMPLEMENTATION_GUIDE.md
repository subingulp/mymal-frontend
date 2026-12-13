# MyMal frontend guide

This is a Vite + React single-page prototype styled with Tailwind CSS and Lucide icons. It is deliberately front-end only: entries live in React state, while the recorder requests browser microphone access and models the saved-audio state. The app now uses a compact mobile-first shell (430px maximum content width) so the complete calendar is visible immediately on a phone.

## Run it

1. In this folder run `npm install`.
2. Run `npm run dev`.
3. Open the local URL Vite reports.

## Component map

| Component | Responsibility | Key inputs |
| --- | --- | --- |
| `CalendarDashboard` | Month grid, mood-face dates, entry/new-entry routing | `entries`, `onSelect`, `onNew` |
| `MobileDashboard` | Compact, bottom-nav dashboard matching the MyMal mobile layout | `entries`, `onSelect`, `onNew`, `onChat` |
| `JournalComposer` | Text entry, emotion choice, embedded voice recorder | `day`, `onSave`, `onStartChat` |
| `VoiceRecorder` | Browser `MediaRecorder` lifecycle and visual recording state | `onSaved` |
| `ChatJournal` | Persona selection, message bubbles, AI conversation flow | `onBack`, `onFinish` |
| `EntryDetail` | Detail overlay, audio player UI, summary toggle, chat trigger | `entry`, `onClose`, `onChat` |
| `SaveChatModal` | Raw transcript versus polished-summary choice | `onSave`, `onClose` |
| `SettingsSheet` | AI personality, voice-auto-save, and default-view preferences | `onClose` |

## Production integration notes

- The included sign-up/log-in flow is intentionally a browser-only demo. It scopes entries to the signed-in demo user with `localStorage`, but it must not be used for real private journals because its passwords and entries live on the device.
- For production, use a backend auth provider (Supabase Auth is a practical fit) and make `user_id` a required column on every entry, chat, audio memo, and preference. Enforce database row-level security so a request can only read or write records where `user_id = auth.uid()`.
- Replace `AuthScreen`'s local account registry with that provider’s sign-up, password login, and logout methods. Store audio in a private, user-keyed bucket and use short-lived signed playback URLs.
- PWA support is included through `public/manifest.webmanifest`, `public/sw.js`, and the service-worker registration in `src/main.jsx`. Test installation with a production build over HTTPS; browsers intentionally limit PWA installation and service-worker behavior on ordinary HTTP sites.
- Replace `seedEntries` with a query cache/store. Persist an entry as `{id, occurredAt, title, body, summary, mood, audioUrl, transcript}`.
- Upload the `MediaRecorder` `Blob` produced in `VoiceRecorder` to object storage, then persist its URL. The existing UI only stores whether an audio note exists.
- Send `ChatJournal` messages to an authenticated server endpoint; do not expose model credentials in the browser. Save both a raw transcript and a user-approved summary.
- Use date-aware calendar generation for live months and route detail pages by entry id for shareable/deep-linkable navigation.
- Keep the transcript opt-in and give users deletion/export controls—journals and audio notes are sensitive data.

## Visual-system decisions

- `cream`, `lavender`, `peach`, `mint`, `butter`, and `rose` are semantic pastel tokens in `tailwind.config.js`.
- Cards use rounded 3xl corners, low contrast borders, and `shadow-sm` to keep the interface warm rather than glossy.
- The hand-drawn note is provided by `Patrick Hand`; body text uses highly legible `Nunito`.
- Mood faces are intentionally text/doodle-like so they feel personal and stay lightweight. Swap these to custom SVG assets later if brand illustration calls for it.
