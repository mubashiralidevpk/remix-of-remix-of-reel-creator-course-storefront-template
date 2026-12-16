import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList, LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/auth/useAuth";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Profile = Pick<Tables<"profiles">, "full_name" | "phone" | "enrollment_status" | "role">;

export default function Dashboard() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [modules, setModules] = useState<Tables<"modules">[]>([]);
  const [lessons, setLessons] = useState<Tables<"lessons">[]>([]);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [quizzes, setQuizzes] = useState<Tables<"quizzes">[]>([]);
  const [submissions, setSubmissions] = useState<Tables<"quiz_submissions">[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (!session) return;
    let active = true;
    const loadPortal = async () => {
      const { data: student, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, phone, enrollment_status, role")
        .eq("id", session.user.id)
        .single();
      if (!active) return;
      if (profileError) {
        setError(`Unable to load your profile: ${profileError.message}`);
        setLoading(false);
        return;
      }
      setProfile(student);
      if (student.enrollment_status === "active") {
        const [moduleResult, lessonResult, progressResult, quizResult, submissionResult] = await Promise.all([
          supabase.from("modules").select("*").order("sort_order"),
          supabase.from("lessons").select("*").order("sort_order"),
          supabase.from("lesson_progress").select("lesson_id").eq("student_id", session.user.id),
          supabase.from("quizzes").select("*").eq("published", true).order("due_at"),
          supabase.from("quiz_submissions").select("*").eq("student_id", session.user.id),
        ]);
        if (!active) return;
        const dataError = moduleResult.error ?? lessonResult.error ?? progressResult.error ?? quizResult.error ?? submissionResult.error;
        if (dataError) setError(`Unable to load course information: ${dataError.message}`);
        else {
          setModules(moduleResult.data);
          setLessons(lessonResult.data);
          setCompletedLessons(progressResult.data.map((item) => item.lesson_id));
          setQuizzes(quizResult.data);
          setSubmissions(submissionResult.data);
        }
      }
      setLoading(false);
    };
    loadPortal();
    return () => { active = false; };
  }, [session]);

  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);
  const completedModules = modules.filter((module) => {
    const moduleLessons = lessons.filter((lesson) => lesson.module_id === module.id);
    return moduleLessons.length > 0 && moduleLessons.every((lesson) => completedSet.has(lesson.id));
  }).length;
  const upcomingLesson = useMemo(
    () => lessons.find((lesson) => lesson.scheduled_at && new Date(lesson.scheduled_at) > new Date()),
    [lessons],
  );
  const submittedQuizIds = useMemo(() => new Set(submissions.map((submission) => submission.quiz_id)), [submissions]);
  const nextQuiz = useMemo(
    () => quizzes.find((quiz) => !submittedQuizIds.has(quiz.id)),
    [quizzes, submittedQuizIds],
  );

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile || !session) return;
    setSaving(true);
    setError("");
    setSaved("");
    const { data, error: updateError } = await supabase
      .from("profiles")
      .update({ full_name: profile.full_name, phone: profile.phone })
      .eq("id", session.user.id)
      .select("full_name, phone, enrollment_status, role")
      .single();
    if (updateError) setError(`Unable to save your profile: ${updateError.message}`);
    else {
      setProfile(data);
      setSaved("Profile settings saved.");
    }
    setSaving(false);
  };

  const signOut = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(`Unable to sign out: ${signOutError.message}`);
      return;
    }
    navigate("/", { replace: true });
  };

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading your profile…</main>;
  }

  return (
    <main className="portal-shell min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 md:px-10">
          <Link to="/" className="font-display text-lg font-medium tracking-tight text-foreground">Zehni Safar</Link>
          <Button variant="ghost" onClick={signOut}><LogOut className="h-4 w-4" />Sign out</Button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10 md:px-10 md:py-14">
        <section className="portal-intro">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-highlight">Student portal</p>
          <h1 className="font-display mt-3 text-3xl font-medium tracking-tight md:text-4xl">
            {profile ? `Welcome, ${profile.full_name || "student"}` : "Your dashboard"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">Your learning space for the Zehni Safar program.</p>
        </section>
        {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/40 p-4 text-sm text-destructive">{error}</p>}

        {profile?.enrollment_status === "pending" && (
          <div role="status" className="mt-8 rounded-xl border border-highlight/40 bg-highlight/5 p-5">
            <p className="font-medium text-foreground">Your enrollment request is being reviewed.</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Your account is ready. Course lessons, recordings, and assessments will appear here after the instructor confirms your enrollment.
            </p>
          </div>
        )}
        {profile?.enrollment_status === "rejected" && (
          <div role="status" className="mt-8 rounded-xl border border-border bg-card p-5">
            <p className="font-medium text-foreground">Enrollment not approved</p>
            <p className="mt-2 text-sm text-muted-foreground">Please contact the program team if you have questions about your enrollment.</p>
          </div>
        )}

        {profile?.enrollment_status === "active" && (
          <>
            <section aria-label="Program overview" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader className="flex-row items-center gap-3 space-y-0">
                  <BookOpen className="h-5 w-5 text-highlight" />
                  <CardTitle className="text-base">Modules completed</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold">{completedModules}<span className="text-sm font-normal text-muted-foreground"> / {modules.length}</span></p>
                  <p className="mt-1 text-xs text-muted-foreground">{completedLessons.length} of {lessons.length} lessons complete</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex-row items-center gap-3 space-y-0">
                  <CalendarDays className="h-5 w-5 text-highlight" />
                  <CardTitle className="text-base">Upcoming live class</CardTitle>
                </CardHeader>
                <CardContent>
                  {upcomingLesson
                    ? <Link to={`/lesson/${upcomingLesson.id}`} className="text-sm text-highlight hover:underline">{upcomingLesson.title} · {new Date(upcomingLesson.scheduled_at!).toLocaleString()}</Link>
                    : <p className="text-sm text-muted-foreground">No upcoming class scheduled.</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex-row items-center gap-3 space-y-0">
                  <ClipboardList className="h-5 w-5 text-highlight" />
                  <CardTitle className="text-base">Next quiz</CardTitle>
                </CardHeader>
                <CardContent>
                  {nextQuiz
                    ? <Link to={`/quiz/${nextQuiz.id}`} className="text-sm text-highlight hover:underline">{nextQuiz.title}{nextQuiz.due_at ? ` · Due ${new Date(nextQuiz.due_at).toLocaleDateString()}` : ""}</Link>
                    : <p className="text-sm text-muted-foreground">You’re up to date on published quizzes.</p>}
                </CardContent>
              </Card>
            </section>

            <section className="mt-12">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-medium">Your curriculum</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Six modules, with lessons and resources released by your instructor.</p>
                </div>
                <Button asChild variant="outline"><Link to="/assessment">Personality profile<ArrowRight className="h-4 w-4" /></Link></Button>
              </div>
              {modules.length === 0 && <p className="rounded-xl border border-border p-6 text-sm text-muted-foreground">Your instructor hasn’t published the curriculum yet.</p>}
              <div className="space-y-5">
                {modules.map((module) => {
                  const moduleLessons = lessons.filter((lesson) => lesson.module_id === module.id);
                  const doneCount = moduleLessons.filter((lesson) => completedSet.has(lesson.id)).length;
                  return (
                    <Card key={module.id}>
                      <CardHeader className="pb-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-[0.18em] text-highlight">Month {module.month_number}</p>
                            <CardTitle className="mt-2 text-lg">{module.title}</CardTitle>
                            {module.description && <CardDescription className="mt-2">{module.description}</CardDescription>}
                          </div>
                          <span className="text-sm text-muted-foreground">{doneCount} / {moduleLessons.length} complete</span>
                        </div>
                      </CardHeader>
                      {moduleLessons.length > 0 && (
                        <CardContent className="space-y-2">
                          {moduleLessons.map((lesson) => (
                            <Link key={lesson.id} to={`/lesson/${lesson.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-border/70 p-3 transition-colors hover:border-highlight/60">
                              <span className="flex items-center gap-3 text-sm">
                                <span className="text-xs text-muted-foreground">Weekend {lesson.weekend_number}</span>
                                {lesson.title}
                              </span>
                              {completedSet.has(lesson.id)
                                ? <CheckCircle2 className="h-4 w-4 shrink-0 text-highlight" />
                                : <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                            </Link>
                          ))}
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {profile && (
          <Card className="mt-10 max-w-2xl">
            <CardHeader>
              <div className="flex items-center gap-3">
                <UserRound className="h-5 w-5 text-highlight" />
                <div><CardTitle className="text-lg">Profile settings</CardTitle><CardDescription>Keep your contact details up to date.</CardDescription></div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">Full name</Label>
                  <Input id="profile-name" required value={profile.full_name} onChange={(event) => setProfile({ ...profile, full_name: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-phone">Phone number</Label>
                  <Input id="profile-phone" type="tel" value={profile.phone ?? ""} onChange={(event) => setProfile({ ...profile, phone: event.target.value || null })} />
                </div>
                {saved && <p role="status" className="text-sm text-highlight">{saved}</p>}
                <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
