-- Extend opt-in progress sync to exact game IDs/favorites, still excluding private tracker diaries.
create or replace function public.save_my_progress(p_summary jsonb)
returns timestamptz language plpgsql security definer set search_path=public,pg_temp
as $$
declare
  me uuid:=auth.uid(); item record; numeric_value numeric; list_item jsonb;
  list_keys text[]:=array['arcade_passed','relax_passed','relax_favorites'];
  allowed_keys text[]:=array[
    'arcade_total','arcade_wins','arcade_passed_count','arcade_passed','snake_starts','snake_wins','snake_losses','snake_best',
    'meowl_starts','meowl_best','meowl_feathers','relax_starts','relax_passed_count','relax_passed','relax_favorites_count','relax_favorites',
    'click_pet_actions','click_bubbles','click_spins','activity_completions','activity_done_today','activity_streak'
  ];
  saved_at timestamptz;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_summary is null or jsonb_typeof(p_summary)<>'object' or octet_length(p_summary::text)>8192 then raise exception 'Invalid progress snapshot'; end if;
  for item in select key,value from jsonb_each(p_summary) loop
    if not(item.key=any(allowed_keys)) then raise exception 'Unsupported progress field'; end if;
    if item.key=any(list_keys) then
      if jsonb_typeof(item.value)<>'array' or jsonb_array_length(item.value)>100 then raise exception 'Invalid progress list'; end if;
      for list_item in select list_value from jsonb_array_elements(item.value) as list_values(list_value) loop
        if jsonb_typeof(list_item)<>'string' or (list_item#>>'{}') !~ '^[a-z0-9-]{1,48}$' then raise exception 'Invalid progress list item'; end if;
      end loop;
    else
      if jsonb_typeof(item.value)<>'number' then raise exception 'Progress fields must be numeric'; end if;
      numeric_value:=item.value::text::numeric;
      if numeric_value<0 or numeric_value>1000000000 or trunc(numeric_value)<>numeric_value then raise exception 'Invalid progress value'; end if;
    end if;
  end loop;
  insert into public.player_progress_snapshots(user_id,summary,updated_at) values(auth.uid(),p_summary,now())
  on conflict(user_id) do update set summary=public.player_progress_snapshots.summary || coalesce((
    select jsonb_object_agg(incoming.key,
      case when incoming.key=any(list_keys) then (
        select coalesce(jsonb_agg(distinct merged.value order by merged.value),'[]'::jsonb)
        from jsonb_array_elements(coalesce(public.player_progress_snapshots.summary->incoming.key,'[]'::jsonb)||incoming.value) as merged(value)
      ) else to_jsonb(greatest(coalesce((public.player_progress_snapshots.summary->>incoming.key)::numeric,0),incoming.value::text::numeric)) end
    ) from jsonb_each(excluded.summary) as incoming(key,value)
  ),'{}'::jsonb),updated_at=now()
  returning updated_at into saved_at;
  return saved_at;
end;
$$;
revoke all on function public.save_my_progress(jsonb) from public;
grant execute on function public.save_my_progress(jsonb) to authenticated;
