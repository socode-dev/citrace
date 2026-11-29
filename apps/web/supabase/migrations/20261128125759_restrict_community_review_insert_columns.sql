revoke insert on table public.community_review_events
  from anon, authenticated;

grant insert (
  dataset_id,
  dataset_version,
  candidate_id,
  decision,
  note
) on public.community_review_events
  to anon, authenticated;