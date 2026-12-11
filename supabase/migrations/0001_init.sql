-- Opportunity Hub / EarnOS — initial Postgres (Supabase) schema.
-- STATUS: written but NOT yet applied or tested against a live Supabase project (no credentials in this build).
-- The running app currently uses a local SQLite store (src/lib/db.ts). Review before applying.
-- Design rules: RLS on every table; deny by default; survey answers are never linked to identity.

create extension if not exists pgcrypto;

create table profiles(id uuid primary key references auth.users on delete cascade, role text not null default 'user' check (role in ('user','moderator','admin','owner')), display_name text, created_at timestamptz default now());
create or replace function is_owner() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and role in ('owner','admin')) $$;

-- ===== Sources & opportunities (public read for published records) =====
create table sources(id text primary key, name text not null, base_url text, access_method text, paused boolean default false, min_interval_min int default 60);
create table source_runs(id bigserial primary key, source_id text references sources, started_at timestamptz, finished_at timestamptz, status text, fetched int, inserted int, updated int, duplicates int, declared_total int, error text, trigger text);
create table opportunities(
  id bigserial primary key, source_id text references sources, external_id text not null, canonical_url text not null,
  title text, issuer text, office text, location text, module text check (module in ('construction','business','freelance','product')),
  sector text, procurement_category text, procurement_type text, procurement_method text, nature text, reference_no text,
  source_status text, status text, published_at timestamptz, closes_at timestamptz, closing_timezone text,
  estimated_value numeric, currency text, bid_security text, document_fee text, contact_name text, contact_email text,
  verification text, classification_basis text, missing jsonb default '[]', first_seen_at timestamptz, last_checked_at timestamptz, last_changed_at timestamptz,
  is_test boolean default false, unique(source_id, external_id));
create table opportunity_scores(id bigserial primary key, opportunity_id bigint references opportunities on delete cascade, scored_at timestamptz default now(), total int, breakdown jsonb, disqualified jsonb); -- PRIVATE
create table evidence(id bigserial primary key, opportunity_id bigint references opportunities on delete cascade, url text, excerpt text, fetched_at timestamptz, content_hash text);
create table change_log(id bigserial primary key, opportunity_id bigint references opportunities on delete cascade, changed_at timestamptz default now(), field text, old_value text, new_value text);

-- ===== Surveys: answers are deliberately NOT linked to users, contacts or sessions =====
create table surveys(id uuid primary key default gen_random_uuid(), title text not null, purpose text, audience text not null, research_question text not null, intro text, est_minutes int, privacy_notice text not null, anonymous boolean not null default true, status text default 'draft' check (status in ('draft','open','closed')), closes_at timestamptz, current_version int default 1, created_at timestamptz default now());
create table survey_versions(survey_id uuid references surveys on delete cascade, version int, questions jsonb not null, created_at timestamptz default now(), primary key(survey_id, version)); -- frozen once responses exist
create table survey_responses(id uuid primary key default gen_random_uuid(), survey_id uuid not null, survey_version int not null, submitted_day date not null default current_date, answers jsonb not null, respondent_group text, is_test boolean default false); -- no user_id, no IP, no timestamp finer than a day
-- Optional, separate follow-up/contact request. Intentionally has NO reference to survey_responses.
create table contact_requests(id uuid primary key default gen_random_uuid(), purpose text not null check (purpose in ('research_followup','report_notification','consultation','demo')), contact_channel text not null, contact_value text not null, survey_id uuid, note text, created_at timestamptz default now());
create table consent_records(id bigserial primary key, contact_request_id uuid references contact_requests on delete cascade, purpose text not null, scope text, notice_version text, granted boolean not null, at timestamptz default now(), source text);
create table marketing_preferences(contact_value text primary key, commercial_offers boolean default false, unsubscribed_at timestamptz, updated_at timestamptz default now());
create table research_cohorts(id bigserial primary key, survey_id uuid references surveys, name text, min_group_size int default 10);
create table published_reports(id uuid primary key default gen_random_uuid(), survey_id uuid references surveys, version int default 1, title text, research_question text, date_from date, date_to date, respondent_count int, audience text, recruitment_method text, findings jsonb, limitations text, recommendations text, usage_note text, status text default 'draft', published_at timestamptz, corrections jsonb default '[]');

-- ===== Retention & community =====
create table saved_searches(id bigserial primary key, user_id uuid references auth.users on delete cascade, name text, filters jsonb, notify boolean default false, created_at timestamptz default now());
create table community_posts(id bigserial primary key, user_id uuid references auth.users on delete set null, parent_id bigint references community_posts, body text, sponsored boolean default false, status text default 'pending', created_at timestamptz default now());
create table moderation_events(id bigserial primary key, post_id bigint references community_posts, actor uuid, action text, reason text, at timestamptz default now());

-- ===== Private earning engine (owner only) =====
create table businesses(id bigserial primary key, name text, website text, country text, category text, public_contact_channel text, problem_evidence text, evidence_url text, evidence_checked_at timestamptz, suggested_service text, confidence text, missing text, contact_status text default 'not_contacted');
create table pipeline_items(id bigserial primary key, opportunity_id bigint references opportunities, business_id bigint references businesses, stage text default 'discovered', lane text, expected_value numeric, proposed_value numeric, agreed_value numeric, currency text default 'PKR', est_effort_hours numeric, source_channel text, outcome text, notes text, updated_at timestamptz default now());
create table pipeline_history(id bigserial primary key, item_id bigint references pipeline_items on delete cascade, from_stage text, to_stage text, at timestamptz default now());
create table drafts(id bigserial primary key, item_id bigint references pipeline_items, kind text, recipient text, subject text, body text, status text default 'draft', content_hash text, created_at timestamptz default now());
create table approvals(id bigserial primary key, draft_id bigint references drafts, action text not null, recipient text not null, content_hash text not null, decision text check (decision in ('approved','rejected')), decided_at timestamptz default now(), consumed_at timestamptz, note text); -- single-use, bound to exact content
create table product_hypotheses(id bigserial primary key, name text, evidence text, competitors text, est_cost numeric, ip_notes text, status text default 'idea');
create table validation_experiments(id bigserial primary key, hypothesis_id bigint references product_hypotheses on delete cascade, description text, result text, run_at timestamptz);
create table tasks(id bigserial primary key, item_id bigint references pipeline_items, title text, due_at timestamptz, done boolean default false);
create table invoices(id bigserial primary key, item_id bigint references pipeline_items, amount numeric not null, currency text not null, issued_at date, due_at date, status text default 'issued'); -- an invoice is NOT cash
create table payments(id bigserial primary key, invoice_id bigint references invoices, amount numeric not null, currency text not null, received_at date not null, method text, reference text); -- only confirmed receipts
create table expenses(id bigserial primary key, item_id bigint references pipeline_items, amount numeric not null, currency text not null, incurred_at date, category text, note text);
create table audit_events(id bigserial primary key, at timestamptz default now(), actor text, event text, detail jsonb);
create table admin_settings(key text primary key, value jsonb);

-- ===== Row-level security =====
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='public' loop execute format('alter table %I enable row level security', t); end loop;
end $$;

-- Public read: sources, non-test opportunities (without scores), evidence/change log of those, open surveys, published reports.
create policy pub_sources on sources for select using (true);
create policy pub_opps on opportunities for select using (is_test = false);
create policy pub_evidence on evidence for select using (exists(select 1 from opportunities o where o.id=opportunity_id and not o.is_test));
create policy pub_changes on change_log for select using (exists(select 1 from opportunities o where o.id=opportunity_id and not o.is_test));
create policy pub_surveys on surveys for select using (status='open');
create policy pub_survey_versions on survey_versions for select using (exists(select 1 from surveys s where s.id=survey_id and s.status='open'));
create policy pub_reports on published_reports for select using (status='published');
-- Anyone may submit an answer to an open survey; nobody but the owner can read individual answers.
create policy submit_response on survey_responses for insert with check (exists(select 1 from surveys s where s.id=survey_id and s.status='open' and (s.closes_at is null or s.closes_at>now())));
create policy submit_contact on contact_requests for insert with check (true);
-- Own-data policies
create policy own_profile on profiles for all using (id=auth.uid()) with check (id=auth.uid() and role='user');
create policy own_searches on saved_searches for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy read_posts on community_posts for select using (status='approved');
create policy write_posts on community_posts for insert with check (user_id=auth.uid() and status='pending');
-- Owner-only (everything else is denied by default because RLS is enabled with no policy)
do $$ declare t text; begin
  foreach t in array array['source_runs','opportunity_scores','survey_responses','contact_requests','consent_records','marketing_preferences','research_cohorts','moderation_events','businesses','pipeline_items','pipeline_history','drafts','approvals','product_hypotheses','validation_experiments','tasks','invoices','payments','expenses','audit_events','admin_settings']
  loop execute format('create policy owner_all on %I for all using (is_owner()) with check (is_owner())', t); end loop;
  foreach t in array array['sources','opportunities','evidence','change_log','surveys','survey_versions','published_reports','community_posts']
  loop execute format('create policy owner_all on %I for all using (is_owner()) with check (is_owner())', t); end loop;
end $$;
