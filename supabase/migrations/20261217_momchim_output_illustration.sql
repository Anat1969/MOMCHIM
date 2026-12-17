-- The image prompt of an output: one Hebrew sentence that reads the insight, and the prompt itself.
-- Stored as { sentence, prompt, at }. Set by the momchim-ai "illustration" mode.
alter table public.momchim_outputs add column if not exists illustration jsonb;

-- momchim_save accepts the new field for Output
do $$
declare v_def text;
begin
  select pg_get_functiondef('public.momchim_save(text,text,jsonb)'::regprocedure) into v_def;
  if position('''derived_from'',''illustration''' in v_def) = 0 then
    v_def := replace(v_def, '''derived_from''', '''derived_from'',''illustration''');
    execute v_def;
  end if;
end $$;
