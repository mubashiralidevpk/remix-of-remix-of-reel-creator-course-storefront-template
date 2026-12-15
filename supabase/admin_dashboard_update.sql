-- Apply once to an existing setup to let instructors see lesson completion counts.
drop policy if exists "Instructors can view student lesson progress" on public.lesson_progress;

create policy "Instructors can view student lesson progress"
  on public.lesson_progress for select
  to authenticated
  using ((select public.current_user_is_instructor()));
