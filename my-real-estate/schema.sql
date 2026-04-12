drop table if exists property_docs;
drop table if exists property_valuations;
drop table if exists user_property;
drop table if exists property_market_info;

create table property_market_info (
  pm_id integer generated always as identity primary key,
  postcode text not null unique,
  data jsonb not null,
  fetched_at timestamp with time zone default now()
);

create table property_docs (
  pd_id integer generated always as identity primary key,
  user_id uuid references auth.users,
  name text not null,
  type text,
  tag text,
  docs_url text, --public url
  size integer,
  file_path text,
  uploaded_at timestamp with time zone default now()
);

create table property_valuations (
  pv_id integer generated always as identity primary key,
  user_id uuid references auth.users,
  ratings jsonb not null,
  estimated_value numeric,
  created_at timestamp with time zone default now()
);

create table user_property (
  user_prop integer generated always as identity primary key,
  user_id uuid references auth.users not null unique,
  address text not null,
  postcode text not null,
  bedrooms integer,
  property_type text
);

alter table public.property_market_info enable row level security;
alter table public.property_docs enable row level security;
alter table public.user_property enable row level security;
alter table public.property_valuations enable row level security;

drop policy if exists "Users may upload their own documents" on storage.objects;
drop policy if exists "Users can view their own documents" on storage.objects;
drop policy if exists "Users can delete their own documents" on storage.objects;

--storage policies
create policy "Users may upload their own documents"
on storage.objects for insert
with check (auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can view their own documents"
on storage.objects for select
using (auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can delete their own documents"
on storage.objects for delete
using (auth.uid()::text = (storage.foldername(name))[1]);

--property docs
create policy "Users may view their own documents" on public.property_docs for select using (auth.uid() = user_id);
create policy "Users can introduce their own documents" on public.property_docs for insert with check  (auth.uid() = user_id);
create policy "Users can delete their own documents" on public.property_docs for delete using (auth.uid()= user_id);

--user assigned property policies
create policy "Users can view their own property" on public.user_property for select using (auth.uid() = user_id);
create policy "Users can insert their own property" on public.user_property for insert with check (auth.uid() = user_id);
create policy "Users may update their property information" on public.user_property for update using (auth.uid() = user_id);

--property valuation policies
create policy "Users can view their on property valuations" on public.property_valuations for select using (auth.uid() = user_id);
create policy "Users can insert their own property valuations" on public.property_valuations for insert with check (auth.uid() = user_id);
create policy "Users can update their own valuations" on public.property_valuations for update using (auth.uid() = user_id);
