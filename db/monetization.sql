-- Members and purchases. Run once in the Supabase SQL editor. Nothing else moves here.
create table if not exists members (
  email text primary key,
  plan text not null default 'free' check (plan in ('free', 'monthly', 'yearly', 'lifetime')),
  purchased_at timestamptz,
  paid_until timestamptz,
  customer_id text
);
create table if not exists purchases (
  id text primary key,               -- the payment company's transaction id, so a repeated webhook changes nothing
  email text not null references members (email),
  plan text not null check (plan in ('monthly', 'yearly', 'lifetime')),
  amount numeric not null,
  currency text not null,
  receipt_url text,
  created_at timestamptz not null default now()
);
-- only the server, with its secret key, may read or write
alter table members enable row level security;
alter table purchases enable row level security;

create or replace function lifetime_left(cap int default 100) returns int language sql stable as
$$ select greatest(cap - (select count(*)::int from purchases where plan = 'lifetime'), 0) $$;
