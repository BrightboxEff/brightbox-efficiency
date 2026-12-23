-- Run once in the Supabase SQL editor, after deploying the matching app code.
--
-- The "own row" policies on public.installers limit WHICH ROW a signed-in user
-- can write, not which columns, so a user could set their own
-- subscription_status or trial_start with the public anon key. Limit the
-- writable columns; billing columns are written by the server (service_role),
-- which these grants don't affect.

revoke insert, update on public.installers from anon, authenticated;

grant insert (user_id, company_name, logo_url, primary_color, accent_color)
  on public.installers to authenticated;
grant update (company_name, logo_url, primary_color, accent_color)
  on public.installers to authenticated;

-- Check for accounts that may already have been altered: anyone 'active'
-- without a Stripe subscription, or with a trial starting after sign-up.
select user_id, subscription_status, trial_start, created_at
from public.installers
where (subscription_status = 'active' and stripe_subscription_id is null)
   or trial_start > created_at + interval '1 day';
