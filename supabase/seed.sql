-- Jood Prototype Seed Data
-- Run after supabase/schema.sql to populate a default household, two adults, and sample commitments.

insert into public.households (id, name, timezone)
values ('00000000-0000-4000-8000-000000000001', 'Smith Family', 'Europe/London')
on conflict (id) do nothing;

insert into public.adults (id, household_id, display_name, color_hex)
values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'Alex', '#1D4ED8'),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', 'Sam',  '#15803D')
on conflict (id) do nothing;

-- Optional sample events relative to the current week (Monday = date_trunc('week', now()))
insert into public.events (household_id, adult_id, uid, title, start_at, end_at, notes, source)
values
  (
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000011',
    'seed-mon-school-dropoff@jood.app',
    'School Drop-off',
    date_trunc('week', now()) + interval '8 hours 15 minutes',
    date_trunc('week', now()) + interval '9 hours',
    'Drop off Leo at Oakwood Primary. Remember PE kit.',
    'manual'
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000012',
    'seed-mon-nursery-pickup@jood.app',
    'Nursery Pick-up',
    date_trunc('week', now()) + interval '17 hours',
    date_trunc('week', now()) + interval '17 hours 45 minutes',
    'Collect Maya from Little Acorns Nursery.',
    'manual'
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000011',
    'seed-tue-work-review@jood.app',
    'Q4 Client Review (Work)',
    date_trunc('week', now()) + interval '1 day 14 hours 30 minutes',
    date_trunc('week', now()) + interval '1 day 16 hours',
    'External work commitment — cannot leave early.',
    'manual'
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000011',
    'seed-tue-school-pickup@jood.app',
    'School Pick-up & Football Club',
    date_trunc('week', now()) + interval '1 day 15 hours 15 minutes',
    date_trunc('week', now()) + interval '1 day 16 hours 30 minutes',
    'Overlaps with Q4 Client Review — needs reassignment or rescheduling.',
    'manual'
  )
on conflict (household_id, uid) do nothing;
