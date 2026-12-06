begin;

drop policy if exists "admins can view own admin record" on public.chatmalik_admins;
create policy "admins can view own admin record"
on public.chatmalik_admins
for select
to authenticated
using (
  lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
);

drop policy if exists "Users can delete their own memory" on public.user_memories;
create policy "Users can delete their own memory"
on public.user_memories
for delete
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own memory" on public.user_memories;
create policy "Users can insert their own memory"
on public.user_memories
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own memory" on public.user_memories;
create policy "Users can read their own memory"
on public.user_memories
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own memory" on public.user_memories;
create policy "Users can update their own memory"
on public.user_memories
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

commit;
