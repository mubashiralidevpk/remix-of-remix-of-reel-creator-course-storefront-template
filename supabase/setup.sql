-- Zehni Safar: complete Supabase setup (Phase 2 through Phase 5)
-- Run once in Supabase Dashboard > SQL Editor as the project owner.
-- This creates tables, policies, functions, storage buckets, and the six seeded modules.
-- Existing auth accounts are added to profiles; new signups receive pending student profiles.
-- It does not create login accounts or configure Auth redirect URLs.
-- If a statement fails, the transaction is rolled back; fix the reported issue before retrying.

begin;

-- Authentication profiles and student enrollment
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  enrollment_status text not null default 'pending'
    check (enrollment_status in ('pending', 'active', 'rejected')),
  role text not null default 'student'
    check (role in ('student', 'instructor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create function public.update_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.update_profile_updated_at();

-- Curriculum, private storage, quizzes, profiling, and instructor tools
alter table public.profiles add column email text;
update public.profiles p set email = u.email from auth.users u where u.id = p.id;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

insert into public.profiles (id, email, full_name, phone)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  nullif(u.raw_user_meta_data ->> 'phone', '')
from auth.users u
on conflict (id) do update set email = excluded.email;

create or replace function public.current_user_is_instructor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'instructor'
  );
$$;

create or replace function public.current_user_is_enrolled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'student' and enrollment_status = 'active'
  );
$$;

revoke all on function public.current_user_is_instructor() from public, anon;
revoke all on function public.current_user_is_enrolled() from public, anon;
grant execute on function public.current_user_is_instructor() to authenticated;
grant execute on function public.current_user_is_enrolled() to authenticated;

create policy "Instructors can view the student roster"
  on public.profiles for select
  to authenticated
  using ((select public.current_user_is_instructor()));

create function public.admin_set_enrollment_status(p_student_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.current_user_is_instructor()) then
    raise exception 'Instructor access required';
  end if;
  if p_status is null or p_status not in ('pending', 'active', 'rejected') then
    raise exception 'Invalid enrollment status';
  end if;
  update public.profiles
  set enrollment_status = p_status
  where id = p_student_id and role = 'student';
  if not found then
    raise exception 'Student profile not found';
  end if;
end;
$$;

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  month_number integer not null unique check (month_number between 1 and 6),
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.modules (month_number, title, description, sort_order) values
  (1, 'Foundations of Mental Health', 'What mental health means, the mind-body connection, and understanding stigma.', 1),
  (2, 'Understanding Your Emotions', 'Naming emotions, tracking triggers, and responding with intention.', 2),
  (3, 'Stress, Anxiety & the Nervous System', 'Understand stress responses and practice practical regulation skills.', 3),
  (4, 'Relationships & Boundaries', 'Explore communication, relationships, and setting healthy boundaries.', 4),
  (5, 'Self-Worth & Inner Criticism', 'Build self-compassion and a steadier sense of self-worth.', 5),
  (6, 'Resilience & Your Maintenance Plan', 'Bring your learning together in a personal maintenance plan.', 6)
on conflict (month_number) do nothing;

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  weekend_number integer not null check (weekend_number between 1 and 5),
  title text not null,
  description text not null default '',
  scheduled_at timestamptz,
  video_path text unique,
  available_until timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (module_id, weekend_number),
  check (video_path is null or (scheduled_at is not null and available_until is not null and available_until > scheduled_at))
);

create table public.course_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  title text not null,
  description text not null default '',
  resource_type text not null check (resource_type in ('reading', 'worksheet')),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create table public.lesson_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (student_id, lesson_id)
);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null unique references public.lessons(id) on delete cascade,
  title text not null,
  due_at timestamptz,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  prompt text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 8),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.quiz_answer_keys (
  question_id uuid primary key references public.quiz_questions(id) on delete cascade,
  correct_option integer not null check (correct_option >= 0),
  explanation text not null default ''
);

create table public.quiz_submissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  answers jsonb not null,
  score integer not null,
  question_count integer not null,
  submitted_at timestamptz not null default now(),
  unique (student_id, quiz_id)
);

create table public.profile_questions (
  id uuid primary key default gen_random_uuid(),
  prompt text not null,
  trait text not null check (trait in ('self_awareness', 'emotional_regulation', 'resilience', 'empathy', 'boundaries')),
  reverse_scored boolean not null default false,
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.profile_assessments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  period_label text not null,
  scores jsonb not null,
  submitted_at timestamptz not null default now(),
  unique (student_id, period_label)
);

alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.course_resources enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_answer_keys enable row level security;
alter table public.quiz_submissions enable row level security;
alter table public.profile_questions enable row level security;
alter table public.profile_assessments enable row level security;

create policy "Enrolled students and instructors can read modules"
  on public.modules for select to authenticated
  using ((select public.current_user_is_enrolled()) or (select public.current_user_is_instructor()));
create policy "Instructors manage modules"
  on public.modules for all to authenticated
  using ((select public.current_user_is_instructor()))
  with check ((select public.current_user_is_instructor()));

create policy "Enrolled students and instructors can read lessons"
  on public.lessons for select to authenticated
  using ((select public.current_user_is_enrolled()) or (select public.current_user_is_instructor()));
create policy "Instructors manage lessons"
  on public.lessons for all to authenticated
  using ((select public.current_user_is_instructor()))
  with check ((select public.current_user_is_instructor()));

create policy "Enrolled students and instructors can read resources"
  on public.course_resources for select to authenticated
  using ((select public.current_user_is_enrolled()) or (select public.current_user_is_instructor()));
create policy "Instructors manage resources"
  on public.course_resources for all to authenticated
  using ((select public.current_user_is_instructor()))
  with check ((select public.current_user_is_instructor()));

create policy "Students manage their own lesson progress"
  on public.lesson_progress for all to authenticated
  using (student_id = (select auth.uid()) and (select public.current_user_is_enrolled()))
  with check (student_id = (select auth.uid()) and (select public.current_user_is_enrolled()));
create policy "Instructors can view student lesson progress"
  on public.lesson_progress for select to authenticated
  using ((select public.current_user_is_instructor()));

create policy "Students and instructors can read published quizzes"
  on public.quizzes for select to authenticated
  using (((select public.current_user_is_enrolled()) and published) or (select public.current_user_is_instructor()));
create policy "Instructors manage quizzes"
  on public.quizzes for all to authenticated
  using ((select public.current_user_is_instructor()))
  with check ((select public.current_user_is_instructor()));

create policy "Students can read questions for published quizzes"
  on public.quiz_questions for select to authenticated
  using (
    exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.published
        and (select public.current_user_is_enrolled())
    )
    or (select public.current_user_is_instructor())
  );
create policy "Instructors manage quiz questions"
  on public.quiz_questions for all to authenticated
  using ((select public.current_user_is_instructor()))
  with check ((select public.current_user_is_instructor()));

create policy "Only instructors can access quiz answer keys"
  on public.quiz_answer_keys for all to authenticated
  using ((select public.current_user_is_instructor()))
  with check ((select public.current_user_is_instructor()));

create policy "Students and instructors can view quiz submissions"
  on public.quiz_submissions for select to authenticated
  using (student_id = (select auth.uid()) or (select public.current_user_is_instructor()));

create policy "Students can read published profiling questions"
  on public.profile_questions for select to authenticated
  using ((published and (select public.current_user_is_enrolled())) or (select public.current_user_is_instructor()));
create policy "Instructors manage profiling questions"
  on public.profile_questions for all to authenticated
  using ((select public.current_user_is_instructor()))
  with check ((select public.current_user_is_instructor()));

create policy "Students and instructors can view profiling history"
  on public.profile_assessments for select to authenticated
  using (student_id = (select auth.uid()) or (select public.current_user_is_instructor()));

grant select, insert, update, delete on public.modules, public.lessons, public.course_resources to authenticated;
grant select, insert, update, delete on public.lesson_progress to authenticated;
grant select, insert, update, delete on public.quizzes to authenticated;
grant select on public.quiz_questions, public.quiz_answer_keys to authenticated;
grant select on public.quiz_submissions, public.profile_assessments to authenticated;
grant select, insert, update, delete on public.profile_questions to authenticated;
grant select on public.profiles to authenticated;
revoke all on function public.admin_set_enrollment_status(uuid, text) from public, anon;
grant execute on function public.admin_set_enrollment_status(uuid, text) to authenticated;

create function public.submit_course_quiz(p_quiz_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid := (select auth.uid());
  v_question record;
  v_answer text;
  v_selected integer;
  v_score integer := 0;
  v_total integer;
begin
  if v_student_id is null or not (select public.current_user_is_enrolled()) then
    raise exception 'Active student enrollment required';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Answers must be an object keyed by question ID';
  end if;
  if not exists (select 1 from public.quizzes where id = p_quiz_id and published) then
    raise exception 'Quiz is not available';
  end if;
  select count(*) into v_total from public.quiz_questions where quiz_id = p_quiz_id;
  if v_total = 0 or (select count(*) from jsonb_object_keys(p_answers)) <> v_total then
    raise exception 'Answer every quiz question before submitting';
  end if;
  if (
    select count(*)
    from public.quiz_questions qq
    join public.quiz_answer_keys ak on ak.question_id = qq.id
    where qq.quiz_id = p_quiz_id
  ) <> v_total then
    raise exception 'Quiz answer key is incomplete';
  end if;

  for v_question in
    select qq.id, qq.options, ak.correct_option
    from public.quiz_questions qq
    join public.quiz_answer_keys ak on ak.question_id = qq.id
    where qq.quiz_id = p_quiz_id
  loop
    v_answer := p_answers ->> v_question.id::text;
    if v_answer is null or v_answer !~ '^[0-9]+$' then
      raise exception 'Invalid answer for question %', v_question.id;
    end if;
    v_selected := v_answer::integer;
    if v_selected >= jsonb_array_length(v_question.options) then
      raise exception 'Invalid answer option for question %', v_question.id;
    end if;
    if v_selected = v_question.correct_option then
      v_score := v_score + 1;
    end if;
  end loop;

  if v_score > v_total then
    raise exception 'Quiz answer key is incomplete';
  end if;

  insert into public.quiz_submissions (student_id, quiz_id, answers, score, question_count)
  values (v_student_id, p_quiz_id, p_answers, v_score, v_total);

  return jsonb_build_object('score', v_score, 'total', v_total);
end;
$$;

create function public.submit_profile_assessment(p_period_label text, p_responses jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid := (select auth.uid());
  v_question record;
  v_value text;
  v_count integer;
  v_scores jsonb := '{}'::jsonb;
  v_trait record;
  v_period_label text := 'Week of ' || to_char(date_trunc('week', timezone('UTC', now()))::date, 'YYYY-MM-DD');
begin
  if v_student_id is null or not (select public.current_user_is_enrolled()) then
    raise exception 'Active student enrollment required';
  end if;
  if p_period_label is distinct from v_period_label then
    raise exception 'This reflection is only available for the current week';
  end if;
  if jsonb_typeof(p_responses) <> 'object' then
    raise exception 'Responses must be an object keyed by question ID';
  end if;
  select count(*) into v_count from public.profile_questions where published;
  if v_count = 0 or (select count(*) from jsonb_object_keys(p_responses)) <> v_count then
    raise exception 'Answer every profiling question before submitting';
  end if;

  for v_question in select id from public.profile_questions where published
  loop
    v_value := p_responses ->> v_question.id::text;
    if v_value is null or v_value !~ '^[1-5]$' then
      raise exception 'Each response must be on the 1 to 5 scale';
    end if;
  end loop;

  for v_trait in
    select q.trait,
      round((avg(
        case when q.reverse_scored then 6 - (p_responses ->> q.id::text)::integer
          else (p_responses ->> q.id::text)::integer
        end
      ) - 1) * 25)::integer as score
    from public.profile_questions q
    where q.published
    group by q.trait
  loop
    v_scores := v_scores || jsonb_build_object(v_trait.trait, v_trait.score);
  end loop;

  insert into public.profile_assessments (student_id, period_label, scores)
  values (v_student_id, v_period_label, v_scores);

  return jsonb_build_object('scores', v_scores);
end;
$$;

revoke all on function public.submit_course_quiz(uuid, jsonb) from public, anon;
revoke all on function public.submit_profile_assessment(text, jsonb) from public, anon;
grant execute on function public.submit_course_quiz(uuid, jsonb) to authenticated;
grant execute on function public.submit_profile_assessment(text, jsonb) to authenticated;

create function public.admin_save_quiz_question(
  p_question_id uuid,
  p_quiz_id uuid,
  p_prompt text,
  p_options jsonb,
  p_correct_option integer,
  p_explanation text,
  p_sort_order integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_question_id uuid := p_question_id;
begin
  if not (select public.current_user_is_instructor()) then
    raise exception 'Instructor access required';
  end if;
  if not exists (select 1 from public.quizzes where id = p_quiz_id and not published) then
    raise exception 'Unpublish the quiz before editing its questions';
  end if;
  if length(trim(coalesce(p_prompt, ''))) = 0
    or jsonb_typeof(p_options) <> 'array'
    or jsonb_array_length(p_options) < 2
    or jsonb_array_length(p_options) > 8
    or p_correct_option is null
    or p_correct_option < 0
    or p_correct_option >= jsonb_array_length(p_options) then
    raise exception 'Question prompt, 2 to 8 options, and a valid correct option are required';
  end if;

  if v_question_id is null then
    insert into public.quiz_questions (quiz_id, prompt, options, sort_order)
    values (p_quiz_id, trim(p_prompt), p_options, p_sort_order)
    returning id into v_question_id;
  else
    update public.quiz_questions
    set prompt = trim(p_prompt), options = p_options, sort_order = p_sort_order
    where id = v_question_id and quiz_id = p_quiz_id;
    if not found then
      raise exception 'Quiz question not found';
    end if;
  end if;

  insert into public.quiz_answer_keys (question_id, correct_option, explanation)
  values (v_question_id, p_correct_option, coalesce(p_explanation, ''))
  on conflict (question_id) do update
  set correct_option = excluded.correct_option, explanation = excluded.explanation;

  return v_question_id;
end;
$$;

revoke all on function public.admin_save_quiz_question(uuid, uuid, text, jsonb, integer, text, integer) from public, anon;
grant execute on function public.admin_save_quiz_question(uuid, uuid, text, jsonb, integer, text, integer) to authenticated;

insert into storage.buckets (id, name, public)
values ('course-videos', 'course-videos', false), ('course-resources', 'course-resources', false)
on conflict (id) do update set public = false;

create policy "Students can read recordings during their access window"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'course-videos'
    and (
      (select public.current_user_is_instructor())
      or (
        (select public.current_user_is_enrolled())
        and exists (
          select 1 from public.lessons l
          where l.video_path = name
            and l.scheduled_at <= now()
            and l.available_until > now()
        )
      )
    )
  );
create policy "Instructors manage course videos"
  on storage.objects for all to authenticated
  using (bucket_id = 'course-videos' and (select public.current_user_is_instructor()))
  with check (bucket_id = 'course-videos' and (select public.current_user_is_instructor()));

create policy "Enrolled students can read course resources"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'course-resources'
    and (
      (select public.current_user_is_instructor())
      or (
        (select public.current_user_is_enrolled())
        and exists (
          select 1 from public.course_resources r
          where r.storage_path = name
        )
      )
    )
  );
create policy "Instructors manage course resources"
  on storage.objects for all to authenticated
  using (bucket_id = 'course-resources' and (select public.current_user_is_instructor()))
  with check (bucket_id = 'course-resources' and (select public.current_user_is_instructor()));

commit;

-- After you create the intended instructor account through /auth, run this once
-- (replace the address with that account's email) to enable /admin:
-- update public.profiles set role = 'instructor'
-- where lower(email) = lower('instructor@example.com');
