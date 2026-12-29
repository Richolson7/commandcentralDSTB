insert into public.cc_section_visibility (section_key, visibility)
values ('investor_packet', 'owner')
on conflict (section_key) do update
set visibility = 'owner';
