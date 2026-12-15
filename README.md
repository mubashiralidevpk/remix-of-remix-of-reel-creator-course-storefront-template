# Remix of Remix of Remix of Reel - Creator Course Storefront Template

Remixed project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ddc028f6-e454-41f5-8281-0ba5bb8af058).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Student portal and instructor setup

The portal uses the Supabase project configured in `.env` (`VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY`). To set up the database, choose one method:

```sh
supabase db push
```

Or, if using the Supabase Dashboard SQL Editor, paste and run `supabase/setup.sql`
once. Do not run both methods on the same database.

In Supabase Authentication settings, allow the local and production `/auth`
redirect URLs. Disable public email sign-ups there; student accounts are issued
by the instructor. Password recovery continues to use the `/auth` route.

Deploy the protected account-creation Edge Function:

```sh
supabase functions deploy admin-create-student
```

The function verifies the signed-in instructor role and creates confirmed,
active student accounts using the server-side Supabase service-role key. That
key must never be added to client-side `.env` variables. The instructor sets an
initial password in `/admin` and should share it with the student through a
private channel.

The curriculum migration creates private `course-videos` and `course-resources`
storage buckets, seeds the six program modules, and enables row-level access
policies. Instructors upload recordings and resources from `/admin`; recording
links are signed, only available to active students after the scheduled class,
and expire at the configured access deadline.

To bootstrap the first instructor, promote that account from the Supabase SQL
Editor using a trusted administrator session:

```sql
update public.profiles
set role = 'instructor'
where email = 'instructor@example.com';
```

After signing in, instructors can approve student enrollment, schedule lessons,
manage quizzes and reflection questions, and review student progress. Reflection
scores are educational self-reflection measures, not clinical assessments or
diagnoses.

If the database was set up before the instructor dashboard's lesson-completion
summary was added, run `supabase/admin_dashboard_update.sql` once in the SQL
Editor to grant instructors read-only access to lesson progress.
