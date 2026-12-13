-- Replace the UUID below with YOUR Auth user ID (Authentication > Users).
-- Create the user in the dashboard and turn off public signups first.
insert into public.portfolio_admins(user_id)
values ('00000000-0000-0000-0000-000000000000'::uuid)
on conflict do nothing;
