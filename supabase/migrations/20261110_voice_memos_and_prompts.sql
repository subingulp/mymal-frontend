create table if not exists public.daily_prompts (
  id uuid primary key default gen_random_uuid(),
  prompt_date date not null unique,
  question text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.voice_memos (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  daily_prompt_id uuid references public.daily_prompts(id) on delete set null,
  audio_path text not null,
  transcript text not null default '',
  summary_bullets jsonb not null default '[]'::jsonb,
  duration_seconds integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.daily_prompts enable row level security;
alter table public.voice_memos enable row level security;

create policy "Authenticated users read daily prompts" on public.daily_prompts for select to authenticated using (true);
create policy "Users manage only their voice memos" on public.voice_memos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into public.daily_prompts (prompt_date, question)
values (current_date, 'What small moment would you like to remember from today?')
on conflict (prompt_date) do nothing;
