-- ASIP Task 3: Redacted Audio Review Records (Zero Audio / Zero Location Metadata)
create extension if not exists pgcrypto;

create table if not exists public.review_records (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  clip_id text not null check (clip_id ~ '^CLIP_[0-9]{3}$' or clip_id ~ '^DEMO_[0-9]{3}$'),
  reviewer_id text not null,
  review_mode text not null check (review_mode in ('standard', 'blind_relabel', 'demo')),
  target_species text not null,
  reference_label text default '',
  reference_label_status text default 'Unavailable' check (reference_label_status in ('Checked', 'Uncertain', 'Unavailable', 'Synthetic Demo')),
  reference_label_source text default '',
  included_in_eval_set boolean not null default true,
  predicted_label text default '',
  predicted_confidence numeric(5,4),
  model_baseline text not null default 'BirdNET-Analyzer (Public Substitute)',
  reviewer_decision text not null check (reviewer_decision in ('Confirm', 'Correct/Reject', 'Uncertain')),
  corrected_label text default '',
  reviewer_notes text default '',
  time_taken_sec numeric(8,2) not null check (time_taken_sec >= 0),
  source_platform text not null default 'Xeno-canto (Public)',
  source_catalog_id text default '',
  licence_basis text not null default 'Public Open Licence',
  substitute_flag text not null default 'Simulated / Public Substitute',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Unique upsert key so revising a decision updates cleanly instead of creating duplicates
create unique index if not exists idx_review_unique_clip_session
  on public.review_records (session_id, reviewer_id, review_mode, clip_id);

-- Helpful index for fast retrieval by session & recency
create index if not exists idx_review_records_updated_at
  on public.review_records (updated_at desc);

-- Auto-update updated_at on upsert/update
create or replace function public.set_review_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_review_records_updated_at on public.review_records;
create trigger trg_review_records_updated_at
  before update on public.review_records
  for each row execute function public.set_review_updated_at();

-- Row Level Security (Academic prototype scope: redacted, non-sensitive review logs only)
alter table public.review_records enable row level security;

drop policy if exists "Allow prototype read review_records" on public.review_records;
create policy "Allow prototype read review_records"
  on public.review_records for select using (true);

drop policy if exists "Allow prototype insert review_records" on public.review_records;
create policy "Allow prototype insert review_records"
  on public.review_records for insert with check (true);

drop policy if exists "Allow prototype update review_records" on public.review_records;
create policy "Allow prototype update review_records"
  on public.review_records for update using (true);
