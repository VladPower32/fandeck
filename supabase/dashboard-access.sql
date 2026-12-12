-- Lets one account see the artist dashboards. Put its email below and run this in
-- the SQL Editor. Use 'false' instead of 'true' to take the permission back.
-- Rerunning seed.sql keeps it, since the seed only recreates the simulated fans.
do $$
begin
  update auth.users
  set raw_app_meta_data =
    coalesce(raw_app_meta_data, '{}') || '{"can_view_dashboards": true}'
  where email = 'EMAIL@EXEMPLU.RO';

  if not found then
    raise exception 'No account has this email';
  end if;
end;
$$;
