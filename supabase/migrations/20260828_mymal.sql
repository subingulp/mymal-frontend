create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  occurred_on date not null,
  source text not null check (source in ('written', 'chat', 'voice')),
  display_mode text not null default 'full' check (display_mode in ('full', 'summary', 'raw_chat')),
  title text,
  body text,
  summary text,
  mood text,
  audio_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.entries enable row level security;
alter table public.chat_messages enable row level security;

create policy "Users manage only their entries" on public.entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage only their chat messages" on public.chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public) values ('voice-memos', 'voice-memos', false)
  on conflict (id) do nothing;
create policy "Users upload their own voice memos" on storage.objects for insert to authenticated
  with check (bucket_id = 'voice-memos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users read their own voice memos" on storage.objects for select to authenticated
  using (bucket_id = 'voice-memos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own voice memos" on storage.objects for delete to authenticated
  using (bucket_id = 'voice-memos' and (storage.foldername(name))[1] = auth.uid()::text);
