-- Where an expert stands between the physical (0) and the spiritual (100). The colour of the expert is read from it.
alter table public.momchim_personas add column if not exists spectrum smallint check (spectrum between 0 and 100);

-- momchim_save accepts the new field
do $$
declare v_def text;
begin
  select pg_get_functiondef('public.momchim_save(text,text,jsonb)'::regprocedure) into v_def;
  if position('''system_prompt'',''last_active'',''spectrum''' in v_def) = 0 then
    v_def := replace(v_def, '''system_prompt'',''last_active''', '''system_prompt'',''last_active'',''spectrum''');
    execute v_def;
  end if;
end $$;

-- a first reading of the nine experts already in the room; each can be moved in the editor
update public.momchim_personas p set spectrum = v.s
from (values ('מהנדס אנוש', 8), ('מהנדס קיימות ואנרגיה', 20), ('שמאי', 32), ('אדריכל עורך בקשות', 44), ('אסטרטג עסקי', 54),
             ('מעצבת חוויית משתמש', 64), ('סוציולוגית תכנון עירוני', 74), ('פסיכולוגית קוגניטיבית', 84), ('היסטוריונית אדריכלות', 94)) as v(n, s)
where p.name = v.n and p.spectrum is null;
