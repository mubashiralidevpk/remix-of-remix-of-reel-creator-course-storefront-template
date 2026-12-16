import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock3, Download, FileText, LoaderCircle, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/useAuth";
import type { Tables } from "@/integrations/supabase/types";

type LessonRow = Tables<"lessons">;
type ResourceRow = Tables<"course_resources">;

function formatRemaining(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return `${days ? `${days}d ` : ""}${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export default function Lesson() {
  const { lessonId } = useParams();
  const { session } = useAuth();
  const [lesson, setLesson] = useState<LessonRow | null>(null);
  const [resources, setResources] = useState<ResourceRow[]>([]);
  const [quiz, setQuiz] = useState<Tables<"quizzes"> | null>(null);
  const [signedVideoUrl, setSignedVideoUrl] = useState("");
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!lessonId || !session) return;
    let active = true;
    const loadLesson = async () => {
      const { data: lessonData, error: lessonError } = await supabase.from("lessons").select("*").eq("id", lessonId).single();
      if (!active) return;
      if (lessonError) {
        setError(`Unable to load this lesson: ${lessonError.message}`);
        setLoading(false);
        return;
      }
      setLesson(lessonData);
      const [resourceResult, progressResult, quizResult] = await Promise.all([
        supabase.from("course_resources").select("*").eq("lesson_id", lessonId).order("created_at"),
        supabase.from("lesson_progress").select("lesson_id").eq("lesson_id", lessonId).eq("student_id", session.user.id).maybeSingle(),
        supabase.from("quizzes").select("*").eq("lesson_id", lessonId).eq("published", true).maybeSingle(),
      ]);
      if (!active) return;
      const dataError = resourceResult.error ?? progressResult.error ?? quizResult.error;
      if (dataError) setError(`Unable to load lesson materials: ${dataError.message}`);
      else {
        setResources(resourceResult.data);
        setCompleted(Boolean(progressResult.data));
        setQuiz(quizResult.data);
      }
      setLoading(false);
    };
    loadLesson();
    return () => { active = false; };
  }, [lessonId, session]);

  useEffect(() => {
    if (!lesson?.scheduled_at) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lesson?.scheduled_at]);

  const recordingState = useMemo(() => {
    if (!lesson?.video_path || !lesson.scheduled_at || !lesson.available_until) return "missing";
    const now = clock;
    if (new Date(lesson.scheduled_at).getTime() > now) return "upcoming";
    if (new Date(lesson.available_until).getTime() <= now) return "expired";
    return "available";
  }, [lesson, clock]);

  useEffect(() => {
    if (!lesson || recordingState !== "available" || !lesson.available_until) {
      setSignedVideoUrl("");
      return;
    }
    let active = true;
    let refreshTimer: number | undefined;
    const updateRemaining = () => {
      const seconds = Math.max(0, Math.floor((new Date(lesson.available_until!).getTime() - Date.now()) / 1000));
      setRemainingSeconds(seconds);
      if (seconds === 0) setSignedVideoUrl("");
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    const signUrl = async () => {
      const expirySeconds = Math.min(7 * 24 * 60 * 60, Math.max(1, Math.floor((new Date(lesson.available_until!).getTime() - Date.now()) / 1000)));
      const { data, error: urlError } = await supabase.storage.from("course-videos").createSignedUrl(lesson.video_path!, expirySeconds);
      if (!active) return;
      if (urlError) setError(`Unable to open the recording: ${urlError.message}`);
      else {
        setSignedVideoUrl(data.signedUrl);
        if (expirySeconds > 120) {
          refreshTimer = window.setTimeout(() => { void signUrl(); }, (expirySeconds - 60) * 1000);
        }
      }
    };
    signUrl();
    return () => {
      active = false;
      window.clearInterval(timer);
      if (refreshTimer) window.clearTimeout(refreshTimer);
    };
  }, [lesson, recordingState]);

  const markComplete = async () => {
    if (!lesson || !session) return;
    setBusy(true);
    setError("");
    const { error: progressError } = await supabase.from("lesson_progress").upsert({
      lesson_id: lesson.id,
      student_id: session.user.id,
    });
    if (progressError) setError(`Unable to save lesson progress: ${progressError.message}`);
    else {
      setCompleted(true);
      setNotice("Lesson marked complete.");
    }
    setBusy(false);
  };

  const openResource = async (resource: ResourceRow) => {
    setBusy(true);
    setError("");
    const { data, error: downloadError } = await supabase.storage.from("course-resources").createSignedUrl(resource.storage_path, 900, { download: resource.title });
    if (downloadError) setError(`Unable to download this resource: ${downloadError.message}`);
    else window.location.assign(data.signedUrl);
    setBusy(false);
  };

  if (loading) return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading lesson…</main>;

  return (
    <main className="portal-shell min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Student dashboard</Link>
          <span className="font-display font-medium">Zehni Safar</span>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-6 py-10 md:py-14">
        {error && <p role="alert" className="mb-6 rounded-lg border border-destructive/40 p-4 text-sm text-destructive">{error}</p>}
        {!lesson ? <p>This lesson could not be found.</p> : (
          <>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-highlight">Weekend {lesson.weekend_number}</p>
            <h1 className="font-display mt-3 text-3xl font-medium md:text-4xl">{lesson.title}</h1>
            {lesson.description && <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">{lesson.description}</p>}
            {lesson.scheduled_at && <p className="mt-4 text-sm text-muted-foreground">Class time: {new Date(lesson.scheduled_at).toLocaleString()}</p>}

            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg"><PlayCircle className="h-5 w-5 text-highlight" />Class recording</CardTitle>
                {recordingState === "available" && <CardDescription className="flex items-center gap-2"><Clock3 className="h-4 w-4" />Access ends in {formatRemaining(remainingSeconds)}</CardDescription>}
              </CardHeader>
              <CardContent>
                {recordingState === "available" && signedVideoUrl
                  ? <video key={signedVideoUrl} controls playsInline className="aspect-video w-full rounded-lg bg-black" src={signedVideoUrl}>Your browser does not support video playback.</video>
                  : recordingState === "upcoming"
                    ? <p className="text-sm text-muted-foreground">The recording will be available after the scheduled class.</p>
                    : recordingState === "expired"
                      ? <p className="text-sm text-muted-foreground">The recording access window has ended.</p>
                      : lesson.video_path && recordingState === "available"
                        ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" />Preparing secure recording link…</p>
                        : lesson.video_path
                          ? <p className="text-sm text-muted-foreground">Recording availability has not been configured. Please contact the instructor.</p>
                        : <p className="text-sm text-muted-foreground">The instructor has not added a recording yet.</p>}
              </CardContent>
            </Card>

            <section className="mt-8 grid gap-6 md:grid-cols-[1fr_auto]">
              <Card>
                <CardHeader><CardTitle className="text-lg">Lesson resources</CardTitle><CardDescription>Readings and worksheets for this week.</CardDescription></CardHeader>
                <CardContent>
                  <Tabs defaultValue="all">
                    <TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="reading">Readings</TabsTrigger><TabsTrigger value="worksheet">Worksheets</TabsTrigger></TabsList>
                    {(["all", "reading", "worksheet"] as const).map((filter) => {
                      const visibleResources = filter === "all" ? resources : resources.filter((resource) => resource.resource_type === filter);
                      return (
                        <TabsContent key={filter} value={filter} className="space-y-3">
                          {visibleResources.length === 0 && <p className="py-3 text-sm text-muted-foreground">No {filter === "all" ? "resources" : `${filter}s`} have been added to this lesson yet.</p>}
                          {visibleResources.map((resource) => (
                            <div key={resource.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
                              <div className="flex items-start gap-3">
                                <FileText className="mt-0.5 h-4 w-4 text-highlight" />
                                <div><p className="text-sm font-medium">{resource.title}</p><p className="text-xs capitalize text-muted-foreground">{resource.resource_type}{resource.description ? ` · ${resource.description}` : ""}</p></div>
                              </div>
                              <Button variant="outline" size="sm" onClick={() => openResource(resource)} disabled={busy}><Download className="h-4 w-4" />Download</Button>
                            </div>
                          ))}
                        </TabsContent>
                      );
                    })}
                  </Tabs>
                </CardContent>
              </Card>
              <Card className="h-fit md:w-72">
                <CardHeader><CardTitle className="text-lg">Your progress</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {notice && <p role="status" className="text-sm text-highlight">{notice}</p>}
                  <Button className="w-full" variant={completed ? "outline" : "default"} onClick={markComplete} disabled={busy}>
                    <CheckCircle2 className="h-4 w-4" />{completed ? "Completed" : "Mark complete"}
                  </Button>
                  {quiz && <Button asChild variant="outline" className="w-full"><Link to={`/quiz/${quiz.id}`}>Take this week’s quiz</Link></Button>}
                </CardContent>
              </Card>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
