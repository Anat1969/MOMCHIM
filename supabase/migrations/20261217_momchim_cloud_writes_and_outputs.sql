-- MOMCHIM: no login. Open read, writes only through checked functions, soft delete.
alter table public.momchim_personas add column if not exists deleted_at timestamptz;
alter table public.momchim_chat_sessions add column if not exists deleted_at timestamptz;
alter table public.momchim_messages add column if not exists deleted_at timestamptz;
alter table public.momchim_uploaded_documents add column if not exists deleted_at timestamptz;

create table if not exists public.momchim_outputs (
  id text primary key,
  kind text not null check (kind in ('report','article','essay','creation')),
  title text not null,
  insight text not null default '',
  body jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  session_id text,
  persona_id text,
  derived_from text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.momchim_outputs enable row level security;
create policy momchim_outputs_read on public.momchim_outputs for select to anon, authenticated using (true);
grant select on public.momchim_outputs to anon, authenticated;

create table if not exists public.momchim_write_log (at timestamptz not null default now());
alter table public.momchim_write_log enable row level security;

create or replace function public.momchim_save(p_entity text, p_id text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_table text; v_allowed text[]; v_limits jsonb; v_key text; v_val jsonb; v_cols text := ''; v_vals text := ''; v_sets text := '';
  v_row jsonb; v_recent int; v_type text;
begin
  case p_entity
    when 'Persona' then v_table := 'momchim_personas';
      v_allowed := array['name','domain','age_background','tone','strength','blind_spot','unique_expression','wont_do','system_prompt','last_active'];
    when 'ChatSession' then v_table := 'momchim_chat_sessions'; v_allowed := array['persona_id','title','is_active'];
    when 'Message' then v_table := 'momchim_messages'; v_allowed := array['session_id','role','content'];
    when 'UploadedDocument' then v_table := 'momchim_uploaded_documents'; v_allowed := array['session_id','file_name','file_url','file_size','file_type'];
    when 'Output' then v_table := 'momchim_outputs'; v_allowed := array['kind','title','insight','body','sources','session_id','persona_id','derived_from'];
    else raise exception 'ישות לא מוכרת';
  end case;
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{6,64}$' then raise exception 'מזהה לא תקין'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'נתונים לא תקינים'; end if;
  if pg_column_size(p_data) > 400000 then raise exception 'הרשומה גדולה מדי'; end if;

  delete from momchim_write_log where at < now() - interval '1 minute';
  select count(*) into v_recent from momchim_write_log;
  if v_recent >= 240 then raise exception 'יותר מדי שמירות בדקה, נסו שוב בעוד רגע'; end if;
  insert into momchim_write_log default values;

  if p_entity = 'Message' and p_data ? 'role' and (p_data->>'role') not in ('user','assistant','system') then raise exception 'תפקיד לא תקין'; end if;
  if p_entity = 'Output' then
    -- a fact without a source is refused
    if exists (select 1 from jsonb_array_elements(coalesce(p_data->'body','[]'::jsonb)) b
               where b->>'level' = 'fact' and coalesce(b->>'source','') = '') then
      raise exception 'עובדה בלי מקור לא נשמרת';
    end if;
  end if;

  for v_key, v_val in select * from jsonb_each(p_data) loop
    if not (v_key = any(v_allowed)) then continue; end if;
    select data_type into v_type from information_schema.columns where table_schema='public' and table_name=v_table and column_name=v_key;
    if v_type = 'text' and jsonb_typeof(v_val) = 'string' and length(v_val #>> '{}') > 60000 then raise exception 'הטקסט בשדה % ארוך מדי', v_key; end if;
    v_cols := v_cols || format(', %I', v_key);
    if v_type = 'jsonb' then
      v_vals := v_vals || format(', %L::jsonb', v_val::text);
      v_sets := v_sets || format(', %I = %L::jsonb', v_key, v_val::text);
    else
      v_vals := v_vals || format(', %L::%s', v_val #>> '{}', v_type);
      v_sets := v_sets || format(', %I = %L::%s', v_key, v_val #>> '{}', v_type);
    end if;
  end loop;

  execute format('insert into public.%I (id%s) values (%L%s) on conflict (id) do update set updated_date = now()%s returning to_jsonb(%I.*)',
                 v_table, v_cols, p_id, v_vals, v_sets, v_table) into v_row;
  return v_row;
end $$;

create or replace function public.momchim_remove(p_entity text, p_id text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_table text;
begin
  v_table := case p_entity when 'Persona' then 'momchim_personas' when 'ChatSession' then 'momchim_chat_sessions'
    when 'Message' then 'momchim_messages' when 'UploadedDocument' then 'momchim_uploaded_documents' when 'Output' then 'momchim_outputs' end;
  if v_table is null then raise exception 'ישות לא מוכרת'; end if;
  execute format('update public.%I set deleted_at = now() where id = %L', v_table, p_id);
end $$;

revoke all on function public.momchim_save(text, text, jsonb) from public;
revoke all on function public.momchim_remove(text, text) from public;
grant execute on function public.momchim_save(text, text, jsonb) to anon, authenticated;
grant execute on function public.momchim_remove(text, text) to anon, authenticated;

-- direct writes from the browser are closed; reads stay open
revoke insert, update, delete, truncate on public.momchim_personas, public.momchim_chat_sessions, public.momchim_messages, public.momchim_uploaded_documents from anon, authenticated;
