import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, BarChart3, BookOpen, CalendarDays, Check, Clock3, FileText, LogOut, Plus, RefreshCw, Search, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";

type Student = Pick<Tables<"profiles">, "id" | "email" | "full_name" | "phone" | "enrollment_status" | "created_at">;
type CreatedStudent = Pick<Tables<"profiles">, "id" | "email" | "full_name" | "phone" | "enrollment_status" | "role">;
type Trait = Tables<"profile_questions">["trait"];

function readAnswerMap(value: Json): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, number] => typeof entry[1] === "number"),
  );
}

const traits: { key: Trait; label: string; color: string }[] = [
  { key: "self_awareness", label: "Self-awareness", color: "#8bd8c7" },
  { key: "emotional_regulation", label: "Emotional regulation", color: "#92b8ef" },
  { key: "resilience", label: "Resilience", color: "#f2c879" },
  { key: "empathy", label: "Empathy", color: "#d3a3ec" },
  { key: "boundaries", label: "Boundaries", color: "#ef9f9f" },
];

function readTraitScores(value: Json): Partial<Record<Trait, number>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Partial<Record<Trait, number>> = {};
  for (const trait of traits) {
    const score = value[trait.key];
    if (typeof score === "number") result[trait.key] = score;
  }
  return result;
}

function safeFileName(fileName: string) {
  return fileName.split(/[\\/]/).pop()?.replace(/[^a-zA-Z0-9._-]/g, "_") || "upload";
}

function toLocalDateTimeInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function Admin() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [modules, setModules] = useState<Tables<"modules">[]>([]);
  const [lessons, setLessons] = useState<Tables<"lessons">[]>([]);
  const [resources, setResources] = useState<Tables<"course_resources">[]>([]);
  const [lessonProgress, setLessonProgress] = useState<Tables<"lesson_progress">[]>([]);
  const [quizzes, setQuizzes] = useState<Tables<"quizzes">[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<Tables<"quiz_questions">[]>([]);
  const [answerKeys, setAnswerKeys] = useState<Tables<"quiz_answer_keys">[]>([]);
  const [profileQuestions, setProfileQuestions] = useState<Tables<"profile_questions">[]>([]);
  const [submissions, setSubmissions] = useState<Tables<"quiz_submissions">[]>([]);
  const [profileAssessments, setProfileAssessments] = useState<Tables<"profile_assessments">[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [activeQuizId, setActiveQuizId] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentStatus, setStudentStatus] = useState<"all" | Student["enrollment_status"]>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError("");
    const [
      studentResult,
      moduleResult,
      lessonResult,
      resourceResult,
      progressResult,
      quizResult,
      quizQuestionResult,
      answerKeyResult,
      profileQuestionResult,
      submissionResult,
      profileAssessmentResult,
    ] = await Promise.all([
      supabase.from("profiles").select("id, email, full_name, phone, enrollment_status, created_at").eq("role", "student").order("created_at"),
      supabase.from("modules").select("*").order("month_number"),
      supabase.from("lessons").select("*").order("sort_order"),
      supabase.from("course_resources").select("*").order("created_at", { ascending: false }),
      supabase.from("lesson_progress").select("*"),
      supabase.from("quizzes").select("*").order("created_at"),
      supabase.from("quiz_questions").select("*").order("sort_order"),
      supabase.from("quiz_answer_keys").select("*"),
      supabase.from("profile_questions").select("*").order("sort_order"),
      supabase.from("quiz_submissions").select("*").order("submitted_at", { ascending: false }),
      supabase.from("profile_assessments").select("*").order("submitted_at", { ascending: false }),
    ]);
    const failure = studentResult.error ?? moduleResult.error ?? lessonResult.error ?? resourceResult.error ?? progressResult.error ?? quizResult.error ??
      quizQuestionResult.error ?? answerKeyResult.error ?? profileQuestionResult.error ?? submissionResult.error ?? profileAssessmentResult.error;
    if (failure) setError(`Unable to load instructor workspace: ${failure.message}`);
    else {
      setStudents(studentResult.data);
      setModules(moduleResult.data);
      setLessons(lessonResult.data);
      setResources(resourceResult.data);
      setLessonProgress(progressResult.data);
      setQuizzes(quizResult.data);
      setQuizQuestions(quizQuestionResult.data);
      setAnswerKeys(answerKeyResult.data);
      setProfileQuestions(profileQuestionResult.data);
      setSubmissions(submissionResult.data);
      setProfileAssessments(profileAssessmentResult.data);
      if (quizResult.data.length) setActiveQuizId((current) => current || quizResult.data[0].id);
      if (studentResult.data.length) setSelectedStudentId((current) => current || studentResult.data[0].id);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const selectedStudent = students.find((student) => student.id === selectedStudentId);
  const selectedStudentAssessments = profileAssessments.filter((item) => item.student_id === selectedStudentId);
  const selectedStudentSubmissions = submissions.filter((item) => item.student_id === selectedStudentId);
  const selectedQuiz = quizzes.find((quiz) => quiz.id === activeQuizId);
  const activeQuizQuestions = quizQuestions.filter((question) => question.quiz_id === activeQuizId);
  const filteredStudents = students.filter((student) => {
    const matchesStatus = studentStatus === "all" || student.enrollment_status === studentStatus;
    const query = studentSearch.trim().toLowerCase();
    const matchesQuery = !query || [student.full_name, student.email, student.phone]
      .some((value) => value?.toLowerCase().includes(query));
    return matchesStatus && matchesQuery;
  });
  const pendingStudents = students.filter((student) => student.enrollment_status === "pending").length;
  const activeStudents = students.filter((student) => student.enrollment_status === "active").length;
  const upcomingLessons = lessons
    .filter((lesson) => lesson.scheduled_at && new Date(lesson.scheduled_at).getTime() >= Date.now())
    .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime())
    .slice(0, 4);
  const selectedStudentCompletedLessons = lessonProgress.filter((item) => item.student_id === selectedStudentId).length;

  const cohortData = useMemo(() => {
    const traitTotals: Partial<Record<Trait, { total: number; count: number }>> = {};
    for (const assessment of profileAssessments) {
      for (const [trait, score] of Object.entries(readTraitScores(assessment.scores)) as [Trait, number][]) {
        const total = traitTotals[trait] ?? { total: 0, count: 0 };
        total.total += score;
        total.count += 1;
        traitTotals[trait] = total;
      }
    }
    const traitRow = Object.fromEntries(traits.map((trait) => [
      trait.key,
      traitTotals[trait.key]?.count ? Math.round(traitTotals[trait.key]!.total / traitTotals[trait.key]!.count) : 0,
    ]));
    const quizAverage = submissions.length
      ? Math.round(submissions.reduce((sum, item) => sum + (item.question_count ? item.score / item.question_count * 100 : 0), 0) / submissions.length)
      : 0;
    return [{ period: "Cohort average", ...traitRow, quiz_average: quizAverage }];
  }, [profileAssessments, submissions]);

  const studentProfileChart = selectedStudentAssessments.map((assessment) => ({
    period: assessment.period_label,
    ...readTraitScores(assessment.scores),
  }));

  const updateEnrollment = async (studentId: string, status: "pending" | "active" | "rejected") => {
    setBusy(true);
    setError("");
    setNotice("");
    const { error: updateError } = await supabase.rpc("admin_set_enrollment_status", {
      p_student_id: studentId,
      p_status: status,
    });
    if (updateError) setError(`Unable to update enrollment: ${updateError.message}`);
    else {
      setNotice("Enrollment status updated.");
      await refresh();
    }
    setBusy(false);
  };

  const signOut = async () => {
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(`Unable to sign out: ${signOutError.message}`);
      return;
    }
    navigate("/", { replace: true });
  };

  if (loading) return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading instructor workspace…</main>;

  return (
    <main className="portal-shell min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Program landing</Link>
          <div className="flex items-center gap-3">
            <p className="hidden font-display font-medium sm:block">Zehni Safar · Instructor</p>
            <Button variant="ghost" size="sm" onClick={refresh} disabled={refreshing} aria-label="Refresh instructor data"><RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />Refresh</Button>
            <Button variant="outline" size="sm" onClick={signOut}><LogOut className="h-4 w-4" />Sign out</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-6 py-8 md:py-12">
        <section className="portal-intro">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-highlight">Instructor suite</p>
          <h1 className="font-display mt-3 text-3xl font-medium md:text-4xl">Manage your program</h1>
          <p className="mt-2 text-sm text-muted-foreground">Students, weekly lessons, quizzes, and educational self-reflection tools.</p>
        </section>
        {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/40 p-4 text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="mt-6 rounded-lg border border-highlight/40 p-4 text-sm text-highlight">{notice}</p>}

        <Tabs defaultValue="overview" className="mt-8">
          <TabsList className="portal-tabs h-auto flex-wrap justify-start gap-1">
            <TabsTrigger value="overview"><BarChart3 className="mr-2 h-4 w-4" />Overview</TabsTrigger>
            <TabsTrigger value="students"><Users className="mr-2 h-4 w-4" />Students</TabsTrigger>
            <TabsTrigger value="curriculum"><BookOpen className="mr-2 h-4 w-4" />Curriculum</TabsTrigger>
            <TabsTrigger value="quizzes"><Check className="mr-2 h-4 w-4" />Quizzes</TabsTrigger>
            <TabsTrigger value="profiling"><BarChart3 className="mr-2 h-4 w-4" />Profiling</TabsTrigger>
            <TabsTrigger value="analytics"><ShieldCheck className="mr-2 h-4 w-4" />Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-6">
            <section aria-label="Program statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard icon={<Users className="h-5 w-5 text-highlight" />} label="Total students" value={students.length} detail={`${activeStudents} active`} />
              <StatCard icon={<Clock3 className="h-5 w-5 text-highlight" />} label="Awaiting approval" value={pendingStudents} detail="Enrollment requests" />
              <StatCard icon={<BookOpen className="h-5 w-5 text-highlight" />} label="Lessons scheduled" value={lessons.length} detail={`${resources.length} learning resources`} />
              <StatCard icon={<Check className="h-5 w-5 text-highlight" />} label="Published quizzes" value={quizzes.filter((quiz) => quiz.published).length} detail={`${submissions.length} submissions received`} />
            </section>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle>Enrollment requests</CardTitle><CardDescription>Review pending student access requests.</CardDescription></CardHeader>
                <CardContent className="space-y-3">
                  {pendingStudents === 0 && <p className="text-sm text-muted-foreground">No pending requests.</p>}
                  {students.filter((student) => student.enrollment_status === "pending").slice(0, 5).map((student) => (
                    <div key={student.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
                      <div><p className="text-sm font-medium">{student.full_name || "Unnamed student"}</p><p className="text-xs text-muted-foreground">{student.email}</p></div>
                      <Button size="sm" disabled={busy} onClick={() => updateEnrollment(student.id, "active")}>Approve</Button>
                    </div>
                  ))}
                  {pendingStudents > 5 && <p className="text-xs text-muted-foreground">{pendingStudents - 5} more requests</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Upcoming weekend classes</CardTitle><CardDescription>Next scheduled sessions across the curriculum.</CardDescription></CardHeader>
                <CardContent className="space-y-3">
                  {upcomingLessons.length === 0 && <p className="text-sm text-muted-foreground">No upcoming classes scheduled.</p>}
                  {upcomingLessons.map((lesson) => (
                    <div key={lesson.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                      <CalendarDays className="mt-0.5 h-4 w-4 text-highlight" />
                      <div><p className="text-sm font-medium">{lesson.title}</p><p className="text-xs text-muted-foreground">{modules.find((module) => module.id === lesson.module_id)?.title} · {new Date(lesson.scheduled_at!).toLocaleString()}</p></div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="students" className="mt-6">
            <div className="space-y-6">
              <CreateStudentForm onCreated={refresh} setError={setError} setNotice={setNotice} />
              <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              <Card>
                <CardHeader><CardTitle>Student roster</CardTitle><CardDescription>{students.length} student account{students.length === 1 ? "" : "s"} · Enrollment is approved manually.</CardDescription></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input aria-label="Search students" className="pl-9" placeholder="Search name, email, or phone" value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} />
                    </div>
                    <select aria-label="Filter enrollment status" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={studentStatus} onChange={(event) => setStudentStatus(event.target.value as "all" | Student["enrollment_status"])}>
                      <option value="all">All statuses</option>
                      <option value="pending">Pending</option>
                      <option value="active">Active</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  {students.length === 0 && <p className="text-sm text-muted-foreground">No student accounts yet.</p>}
                  {students.length > 0 && filteredStudents.length === 0 && <p className="text-sm text-muted-foreground">No students match those filters.</p>}
                  {filteredStudents.map((student) => (
                    <div key={student.id} className={`rounded-lg border p-4 ${selectedStudentId === student.id ? "border-highlight/70" : "border-border"}`}>
                      <button type="button" className="w-full text-left" onClick={() => setSelectedStudentId(student.id)}>
                        <span className="font-medium">{student.full_name || "Unnamed student"}</span>
                        <span className="mt-1 block text-sm text-muted-foreground">{student.email || "Email unavailable"}{student.phone ? ` · ${student.phone}` : ""}</span>
                        <span className="mt-2 inline-flex rounded-full border border-border px-2.5 py-1 text-xs capitalize text-muted-foreground">{student.enrollment_status}</span>
                      </button>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => updateEnrollment(student.id, "active")} disabled={busy || student.enrollment_status === "active"}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => updateEnrollment(student.id, "pending")} disabled={busy || student.enrollment_status === "pending"}>Set pending</Button>
                        <Button size="sm" variant="outline" onClick={() => updateEnrollment(student.id, "rejected")} disabled={busy || student.enrollment_status === "rejected"}>Reject</Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Individual progress</CardTitle><CardDescription>Private assessment and quiz history for the selected student.</CardDescription></CardHeader>
                <CardContent>
                  {!selectedStudent
                    ? <p className="text-sm text-muted-foreground">Select a student to review their progress.</p>
                    : (
                      <div className="space-y-5">
                        <div>
                          <p className="font-medium">{selectedStudent.full_name || "Unnamed student"}</p>
                          <p className="text-sm text-muted-foreground">{selectedStudent.email}</p>
                          <p className="mt-1 text-xs text-muted-foreground">Lessons completed: {selectedStudentCompletedLessons} / {lessons.length}</p>
                        </div>
                        <div>
                          <h3 className="text-sm font-medium">Quiz submissions</h3>
                          {selectedStudentSubmissions.length === 0
                            ? <p className="mt-2 text-sm text-muted-foreground">No quiz submissions yet.</p>
                            : <div className="mt-2 space-y-2">{selectedStudentSubmissions.map((item) => {
                              const answerMap = readAnswerMap(item.answers);
                              const submittedQuestions = quizQuestions.filter((question) => question.quiz_id === item.quiz_id);
                              return (
                                <details key={item.id} className="rounded border border-border p-3">
                                  <summary className="flex cursor-pointer justify-between gap-3 text-sm">
                                    <span>{quizzes.find((quiz) => quiz.id === item.quiz_id)?.title ?? "Quiz"}</span>
                                    <span>{item.score}/{item.question_count}</span>
                                  </summary>
                                  <div className="mt-3 space-y-3">
                                    {submittedQuestions.map((question) => {
                                      const optionList = Array.isArray(question.options)
                                        ? question.options.filter((option): option is string => typeof option === "string")
                                        : [];
                                      const selectedIndex = answerMap[question.id];
                                      const key = answerKeys.find((answerKey) => answerKey.question_id === question.id);
                                      return (
                                        <div key={question.id} className="border-t border-border pt-3 text-xs">
                                          <p className="font-medium">{question.prompt}</p>
                                          <p className="mt-1 text-muted-foreground">Student answer: {optionList[selectedIndex] ?? "No answer"}</p>
                                          <p className="text-highlight">Correct answer: {key ? optionList[key.correct_option] ?? "Answer key unavailable" : "Answer key unavailable"}</p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </details>
                              );
                            })}</div>}
                        </div>
                        <div>
                          <h3 className="text-sm font-medium">Profile history</h3>
                          {selectedStudentAssessments.length === 0
                            ? <p className="mt-2 text-sm text-muted-foreground">No profile reflections yet.</p>
                            : <>
                              <ul className="mt-2 space-y-2">{selectedStudentAssessments.map((item) => <li key={item.id} className="flex justify-between gap-3 text-sm"><span>{item.period_label}</span><span>{new Date(item.submitted_at).toLocaleDateString()}</span></li>)}</ul>
                              <div className="mt-4 h-56">
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={studentProfileChart}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                    <XAxis dataKey="period" tick={{ fill: "#aaa", fontSize: 10 }} />
                                    <YAxis domain={[0, 100]} tick={{ fill: "#aaa", fontSize: 10 }} />
                                    <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} />
                                    {traits.map((trait) => <Bar key={trait.key} dataKey={trait.key} name={trait.label} fill={trait.color} />)}
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>
                            </>}
                        </div>
                      </div>
                    )}
                </CardContent>
              </Card>
            </div>
            </div>
          </TabsContent>

          <TabsContent value="curriculum" className="mt-6">
            <CurriculumManager modules={modules} lessons={lessons} resources={resources} onSaved={refresh} setError={setError} setNotice={setNotice} />
          </TabsContent>

          <TabsContent value="quizzes" className="mt-6">
            <QuizManager lessons={lessons} quizzes={quizzes} questions={quizQuestions} activeQuizId={activeQuizId} setActiveQuizId={setActiveQuizId} onSaved={refresh} setError={setError} setNotice={setNotice} />
          </TabsContent>

          <TabsContent value="profiling" className="mt-6">
            <ProfileQuestionManager questions={profileQuestions} onSaved={refresh} setError={setError} setNotice={setNotice} />
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <Card>
              <CardHeader><CardTitle>Cohort overview</CardTitle><CardDescription>Average reflection scores and quiz result percentages. These educational measures are not clinical assessments.</CardDescription></CardHeader>
              <CardContent>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cohortData} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                      <XAxis dataKey="period" tick={{ fill: "#aaa", fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: "#aaa", fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} />
                      <Legend />
                      {traits.map((trait) => <Bar key={trait.key} dataKey={trait.key} name={trait.label} fill={trait.color} />)}
                      <Bar dataKey="quiz_average" name="Quiz average (%)" fill="#ffffff" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{profileAssessments.length} reflections · {submissions.length} quiz submissions</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function CreateStudentForm({
  onCreated, setError, setNotice,
}: {
  onCreated: () => Promise<void>;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const createStudent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const { data, error } = await supabase.functions.invoke<{ student: CreatedStudent }>("admin-create-student", {
      body: { full_name: fullName.trim(), email: email.trim(), phone: phone.trim(), password },
    });
    if (error) {
      setError(`Unable to create student account: ${error.message}`);
    } else if (!data?.student) {
      setError("The account service returned no student profile. Check the Edge Function deployment.");
    } else {
      setNotice(`Account created for ${data.student.full_name} (${data.student.email}) and activated. Share the initial password with the student through a secure channel.`);
      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      await onCreated();
    }
    setBusy(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-highlight" />Create student account</CardTitle>
        <CardDescription>Create an active student login. The initial password is sent securely to the server and is not stored in the profile.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={createStudent} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-2"><Label htmlFor="new-student-name">Student name</Label><Input id="new-student-name" autoComplete="name" minLength={2} maxLength={120} required value={fullName} onChange={(event) => setFullName(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="new-student-email">Email</Label><Input id="new-student-email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="new-student-phone">Phone <span className="text-muted-foreground">(optional)</span></Label><Input id="new-student-phone" type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="new-student-password">Initial password</Label><Input id="new-student-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
          <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-4">
            <Button type="submit" disabled={busy}>{busy ? "Creating account…" : <><UserPlus className="h-4 w-4" />Create active student</>}</Button>
            <p className="text-xs text-muted-foreground">The student will sign in at <Link to="/auth?mode=login" className="text-highlight hover:underline">the student portal</Link>. Share the initial password privately.</p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function StatCard({ icon, label, value, detail }: { icon: ReactNode; label: string; value: number; detail: string }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardDescription>{label}</CardDescription>
        {icon}
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function CurriculumManager({
  modules, lessons, resources, onSaved, setError, setNotice,
}: {
  modules: Tables<"modules">[];
  lessons: Tables<"lessons">[];
  resources: Tables<"course_resources">[];
  onSaved: () => Promise<void>;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
}) {
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "");
  const [moduleTitle, setModuleTitle] = useState(modules[0]?.title ?? "");
  const [moduleDescription, setModuleDescription] = useState(modules[0]?.description ?? "");
  const [weekendNumber, setWeekendNumber] = useState(1);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonDescription, setLessonDescription] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [expiryHours, setExpiryHours] = useState(72);
  const [resourceLessonId, setResourceLessonId] = useState(lessons[0]?.id ?? "");
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceType, setResourceType] = useState<"reading" | "worksheet">("reading");
  const [resourceDescription, setResourceDescription] = useState("");
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [recordingFiles, setRecordingFiles] = useState<Record<string, File | null>>({});
  const [editingLesson, setEditingLesson] = useState<Tables<"lessons"> | null>(null);
  const [editScheduledAt, setEditScheduledAt] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const selected = modules.find((module) => module.id === moduleId) ?? modules[0];
    if (selected) {
      setModuleId(selected.id);
      setModuleTitle(selected.title);
      setModuleDescription(selected.description);
    }
  }, [moduleId, modules]);

  useEffect(() => {
    if (!resourceLessonId && lessons.length) setResourceLessonId(lessons[0].id);
  }, [lessons, resourceLessonId]);

  const saveModule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!moduleId) return;
    setBusy(true);
    setError("");
    const { error } = await supabase.from("modules").update({ title: moduleTitle.trim(), description: moduleDescription.trim() }).eq("id", moduleId);
    if (error) setError(`Unable to update module: ${error.message}`);
    else {
      setNotice("Module details updated.");
      await onSaved();
    }
    setBusy(false);
  };

  const createLesson = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!moduleId) return;
    setBusy(true);
    setError("");
    setNotice("");
    const { error } = await supabase.from("lessons").insert({
      module_id: moduleId,
      weekend_number: weekendNumber,
      title: lessonTitle.trim(),
      description: lessonDescription.trim(),
      scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
    });
    if (error) setError(`Unable to create lesson: ${error.message}`);
    else {
      setNotice("Weekend lesson created.");
      setLessonTitle("");
      setLessonDescription("");
      setScheduledAt("");
      await onSaved();
    }
    setBusy(false);
  };

  const saveLessonDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingLesson) return;
    setBusy(true);
    setError("");
    setNotice("");
    const newScheduledAt = editScheduledAt ? new Date(editScheduledAt) : null;
    let newAvailableUntil: string | null = null;
    if (editingLesson.video_path) {
      if (!newScheduledAt || !editingLesson.scheduled_at || !editingLesson.available_until) {
        setError("A recording needs a scheduled class time and access expiry.");
        setBusy(false);
        return;
      }
      const duration = new Date(editingLesson.available_until).getTime() - new Date(editingLesson.scheduled_at).getTime();
      if (duration < 60 * 60 * 1000 || duration > 720 * 60 * 60 * 1000) {
        setError("The recording access window must be between 1 and 720 hours.");
        setBusy(false);
        return;
      }
      newAvailableUntil = new Date(newScheduledAt.getTime() + duration).toISOString();
    }
    const { error } = await supabase.from("lessons").update({
      scheduled_at: newScheduledAt?.toISOString() ?? null,
      available_until: newAvailableUntil,
    }).eq("id", editingLesson.id);
    if (error) setError(`Unable to update class schedule: ${error.message}`);
    else {
      setNotice("Class schedule updated.");
      setEditingLesson(null);
      setEditScheduledAt("");
      await onSaved();
    }
    setBusy(false);
  };

  const uploadRecording = async (lesson: Tables<"lessons">) => {
    const file = recordingFiles[lesson.id];
    if (!file) return;
    if (!lesson.scheduled_at) {
      setError("Set the class date and time before adding its recording.");
      return;
    }
    const expiry = Number(expiryHours);
    if (!Number.isFinite(expiry) || expiry < 1 || expiry > 720) {
      setError("Recording access must be between 1 and 720 hours.");
      return;
    }
    setBusy(true);
    setError("");
    const path = `${lesson.module_id}/${lesson.id}/${Date.now()}-${safeFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage.from("course-videos").upload(path, file, { contentType: file.type || "video/mp4", upsert: false });
    if (uploadError) {
      setError(`Unable to upload recording: ${uploadError.message}`);
      setBusy(false);
      return;
    }
    const expiresAt = new Date(new Date(lesson.scheduled_at).getTime() + expiry * 60 * 60 * 1000).toISOString();
    const { error: updateError } = await supabase.from("lessons").update({ video_path: path, available_until: expiresAt }).eq("id", lesson.id);
    if (updateError) {
      const { error: cleanupError } = await supabase.storage.from("course-videos").remove([path]);
      setError(`Recording uploaded but could not be linked to the lesson: ${updateError.message}${cleanupError ? ` Cleanup also failed: ${cleanupError.message}` : ""}`);
    } else {
      let cleanupMessage = "";
      if (lesson.video_path) {
        const { error: oldFileError } = await supabase.storage.from("course-videos").remove([lesson.video_path]);
        if (oldFileError) cleanupMessage = ` Previous recording cleanup failed: ${oldFileError.message}`;
      }
      setNotice(`Recording uploaded. Student access begins at the scheduled class time.${cleanupMessage}`);
      setRecordingFiles((previous) => ({ ...previous, [lesson.id]: null }));
      await onSaved();
    }
    setBusy(false);
  };

  const removeRecording = async (lesson: Tables<"lessons">) => {
    if (!lesson.video_path || !window.confirm(`Remove the recording for "${lesson.title}"? Students will no longer be able to access it.`)) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase.from("lessons").update({ video_path: null, available_until: null }).eq("id", lesson.id);
    if (updateError) {
      setError(`Unable to remove the recording from this class: ${updateError.message}`);
      setBusy(false);
      return;
    }
    const { error: fileError } = await supabase.storage.from("course-videos").remove([lesson.video_path]);
    if (fileError) setError(`Recording access was removed, but the stored file could not be deleted: ${fileError.message}`);
    else setNotice("Recording removed.");
    await onSaved();
    setBusy(false);
  };

  const uploadResource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!resourceLessonId || !resourceFile) return;
    setBusy(true);
    setError("");
    setNotice("");
    const path = `${resourceLessonId}/${Date.now()}-${safeFileName(resourceFile.name)}`;
    const { error: uploadError } = await supabase.storage.from("course-resources").upload(path, resourceFile, { contentType: resourceFile.type || "application/octet-stream", upsert: false });
    if (uploadError) {
      setError(`Unable to upload resource: ${uploadError.message}`);
      setBusy(false);
      return;
    }
    const { error: insertError } = await supabase.from("course_resources").insert({
      lesson_id: resourceLessonId,
      title: resourceTitle.trim(),
      description: resourceDescription.trim(),
      resource_type: resourceType,
      storage_path: path,
    });
    if (insertError) {
      const { error: cleanupError } = await supabase.storage.from("course-resources").remove([path]);
      setError(`Resource uploaded but could not be saved: ${insertError.message}${cleanupError ? ` Cleanup also failed: ${cleanupError.message}` : ""}`);
    } else {
      setNotice("Resource uploaded and added to the lesson.");
      setResourceTitle("");
      setResourceDescription("");
      setResourceFile(null);
      await onSaved();
    }
    setBusy(false);
  };

  const deleteResource = async (resource: Tables<"course_resources">) => {
    if (!window.confirm(`Delete "${resource.title}" from this lesson?`)) return;
    setBusy(true);
    setError("");
    const { error: deleteError } = await supabase.from("course_resources").delete().eq("id", resource.id);
    if (deleteError) {
      setError(`Unable to remove resource: ${deleteError.message}`);
      setBusy(false);
      return;
    }
    const { error: fileError } = await supabase.storage.from("course-resources").remove([resource.storage_path]);
    if (fileError) setError(`Resource was removed from the lesson, but its stored file could not be deleted: ${fileError.message}`);
    else setNotice("Resource deleted.");
    await onSaved();
    setBusy(false);
  };

  const onLessonChange = (nextModuleId: string) => {
    setModuleId(nextModuleId);
    const nextModule = modules.find((module) => module.id === nextModuleId);
    if (nextModule) {
      setModuleTitle(nextModule.title);
      setModuleDescription(nextModule.description);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Module details</CardTitle><CardDescription>Update the six-month curriculum framework.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={saveModule} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="module-select">Module</Label><select id="module-select" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={moduleId} onChange={(event) => onLessonChange(event.target.value)}>{modules.map((module) => <option key={module.id} value={module.id}>Month {module.month_number} · {module.title}</option>)}</select></div>
            <div className="space-y-2"><Label htmlFor="module-title">Title</Label><Input id="module-title" required value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="module-description">Description</Label><textarea id="module-description" className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={moduleDescription} onChange={(event) => setModuleDescription(event.target.value)} /></div>
            <Button type="submit" disabled={busy || !moduleId}>Save module</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Add weekend class</CardTitle><CardDescription>Create a scheduled session. Recordings must be uploaded to the private course bucket.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={createLesson} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="lesson-module">Module</Label><select id="lesson-module" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={moduleId} onChange={(event) => onLessonChange(event.target.value)}>{modules.map((module) => <option key={module.id} value={module.id}>Month {module.month_number} · {module.title}</option>)}</select></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="weekend">Weekend number</Label><select id="weekend" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={weekendNumber} onChange={(event) => setWeekendNumber(Number(event.target.value))}>{[1, 2, 3, 4, 5].map((number) => <option key={number} value={number}>Weekend {number}</option>)}</select></div>
              <div className="space-y-2"><Label htmlFor="scheduled-at">Class date and time</Label><Input id="scheduled-at" type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="lesson-title">Session title</Label><Input id="lesson-title" required value={lessonTitle} onChange={(event) => setLessonTitle(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="lesson-description">Description</Label><textarea id="lesson-description" className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={lessonDescription} onChange={(event) => setLessonDescription(event.target.value)} /></div>
            <Button type="submit" disabled={busy || !moduleId}><Plus className="h-4 w-4" />Create class</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader><CardTitle>Class recordings</CardTitle><CardDescription>Private videos become available at the scheduled time and expire after the selected number of hours.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          {lessons.length === 0 && <p className="text-sm text-muted-foreground">Create a class to add a recording.</p>}
          {lessons.map((lesson) => (
            <div key={lesson.id} className="rounded-lg border border-border p-4">
              <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto] lg:items-center">
                <div><p className="font-medium">{lesson.title}</p><p className="text-sm text-muted-foreground">{modules.find((module) => module.id === lesson.module_id)?.title} · Weekend {lesson.weekend_number}{lesson.scheduled_at ? ` · ${new Date(lesson.scheduled_at).toLocaleString()}` : " · Not scheduled"}</p></div>
                <p className="text-xs text-muted-foreground">{lesson.video_path ? `Access until ${lesson.available_until ? new Date(lesson.available_until).toLocaleString() : "not set"}` : "No recording yet"}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Input type="file" accept="video/*" aria-label={`Recording for ${lesson.title}`} onChange={(event) => setRecordingFiles((previous) => ({ ...previous, [lesson.id]: event.target.files?.[0] ?? null }))} />
                  <label className="flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="h-4 w-4" /><Input className="w-20" type="number" min={1} max={720} value={expiryHours} onChange={(event) => setExpiryHours(Number(event.target.value))} aria-label={`Recording access duration in hours for ${lesson.title}`} />hours</label>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setEditingLesson(lesson); setEditScheduledAt(toLocalDateTimeInput(lesson.scheduled_at)); }}>Edit class</Button>
                  <Button size="sm" onClick={() => uploadRecording(lesson)} disabled={busy || !recordingFiles[lesson.id]}><Plus className="h-4 w-4" />Upload</Button>
                  {lesson.video_path && <Button size="sm" variant="destructive" aria-label={`Remove recording for ${lesson.title}`} onClick={() => removeRecording(lesson)} disabled={busy}><Trash2 className="h-4 w-4" /></Button>}
                </div>
              </div>
              {editingLesson?.id === lesson.id && (
                <form onSubmit={saveLessonDetails} className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                  <div className="space-y-2"><Label htmlFor={`lesson-schedule-${lesson.id}`}>Class date and time</Label><Input id={`lesson-schedule-${lesson.id}`} type="datetime-local" value={editScheduledAt} onChange={(event) => setEditScheduledAt(event.target.value)} /></div>
                  <Button type="submit" disabled={busy}>Save schedule</Button>
                  <Button type="button" variant="outline" onClick={() => setEditingLesson(null)}>Cancel</Button>
                  {lesson.video_path && <p className="text-xs text-muted-foreground sm:col-span-3">Changing the class time also moves this recording’s expiry by the same amount, preserving its access duration.</p>}
                </form>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader><CardTitle>Upload reading or worksheet</CardTitle><CardDescription>Files are stored privately and are only accessible to active students.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={uploadResource} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="resource-lesson">Lesson</Label><select id="resource-lesson" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required value={resourceLessonId} onChange={(event) => setResourceLessonId(event.target.value)}><option value="" disabled>Select a class</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div>
            <div className="space-y-2"><Label htmlFor="resource-type">Resource type</Label><select id="resource-type" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={resourceType} onChange={(event) => setResourceType(event.target.value as "reading" | "worksheet")}><option value="reading">Reading</option><option value="worksheet">Worksheet</option></select></div>
            <div className="space-y-2"><Label htmlFor="resource-title">Title</Label><Input id="resource-title" required value={resourceTitle} onChange={(event) => setResourceTitle(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="resource-file">File</Label><Input id="resource-file" type="file" required onChange={(event) => setResourceFile(event.target.files?.[0] ?? null)} /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="resource-description">Description</Label><Input id="resource-description" value={resourceDescription} onChange={(event) => setResourceDescription(event.target.value)} /></div>
            <div className="md:col-span-2"><Button type="submit" disabled={busy || !resourceLessonId || !resourceFile}><FileText className="h-4 w-4" />Upload resource</Button></div>
          </form>
          <div className="mt-6 space-y-3 border-t border-border pt-5">
            <h3 className="text-sm font-medium">Uploaded materials</h3>
            {resources.length === 0 && <p className="text-sm text-muted-foreground">No readings or worksheets uploaded yet.</p>}
            {resources.map((resource) => (
              <div key={resource.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{resource.title}</p>
                  <p className="text-xs capitalize text-muted-foreground">{resource.resource_type} · {lessons.find((lesson) => lesson.id === resource.lesson_id)?.title ?? "Lesson removed"}</p>
                </div>
                <Button size="sm" variant="destructive" onClick={() => deleteResource(resource)} disabled={busy}><Trash2 className="h-4 w-4" />Delete</Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function QuizManager({
  lessons, quizzes, questions, activeQuizId, setActiveQuizId, onSaved, setError, setNotice,
}: {
  lessons: Tables<"lessons">[];
  quizzes: Tables<"quizzes">[];
  questions: Tables<"quiz_questions">[];
  activeQuizId: string;
  setActiveQuizId: (id: string) => void;
  onSaved: () => Promise<void>;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
}) {
  const [lessonId, setLessonId] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [prompt, setPrompt] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [correctOption, setCorrectOption] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [editingQuestionId, setEditingQuestionId] = useState("");
  const [editQuizTitle, setEditQuizTitle] = useState("");
  const [editQuizDueAt, setEditQuizDueAt] = useState("");
  const [busy, setBusy] = useState(false);
  const activeQuestions = questions.filter((question) => question.quiz_id === activeQuizId);
  const selectedQuiz = quizzes.find((quiz) => quiz.id === activeQuizId);
  const options = optionsText.split("\n").map((option) => option.trim()).filter(Boolean);

  useEffect(() => {
    setEditingQuestionId("");
    setPrompt("");
    setOptionsText("");
    setCorrectOption(0);
    setExplanation("");
    setEditQuizTitle(selectedQuiz?.title ?? "");
    setEditQuizDueAt(toLocalDateTimeInput(selectedQuiz?.due_at ?? null));
  }, [activeQuizId, selectedQuiz?.due_at, selectedQuiz?.title]);

  const saveQuizDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedQuiz) return;
    setBusy(true);
    setError("");
    const { error } = await supabase.from("quizzes").update({
      title: editQuizTitle.trim(),
      due_at: editQuizDueAt ? new Date(editQuizDueAt).toISOString() : null,
    }).eq("id", selectedQuiz.id);
    if (error) setError(`Unable to update quiz: ${error.message}`);
    else {
      setNotice("Quiz details updated.");
      await onSaved();
    }
    setBusy(false);
  };

  const createQuiz = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lessonId) return;
    setBusy(true);
    setError("");
    const { data, error } = await supabase.from("quizzes").insert({
      lesson_id: lessonId,
      title: quizTitle.trim(),
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
    }).select("id").single();
    if (error) setError(`Unable to create quiz: ${error.message}`);
    else {
      setActiveQuizId(data.id);
      setQuizTitle("");
      setDueAt("");
      setNotice("Quiz created. Add questions before publishing.");
      await onSaved();
    }
    setBusy(false);
  };

  const createQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeQuizId || options.length < 2 || correctOption >= options.length) {
      setError("Add at least two answer options and select a valid correct answer.");
      return;
    }
    if (selectedQuiz?.published) {
      setError("Unpublish the quiz before editing its questions.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: questionError } = await supabase.rpc("admin_save_quiz_question", {
      p_question_id: editingQuestionId || null,
      p_quiz_id: activeQuizId,
      p_prompt: prompt.trim(),
      p_options: options as Json,
      p_correct_option: correctOption,
      p_explanation: explanation.trim(),
      p_sort_order: editingQuestionId
        ? activeQuestions.findIndex((question) => question.id === editingQuestionId) + 1
        : activeQuestions.length + 1,
    });
    if (questionError) setError(`Unable to save question: ${questionError.message}`);
    else {
      setPrompt("");
      setOptionsText("");
      setCorrectOption(0);
      setExplanation("");
      setNotice(editingQuestionId ? "Quiz question updated." : "Quiz question added.");
      setEditingQuestionId("");
      await onSaved();
    }
    setBusy(false);
  };

  const editQuestion = async (question: Tables<"quiz_questions">) => {
    setError("");
    const { data, error } = await supabase.from("quiz_answer_keys")
      .select("correct_option, explanation")
      .eq("question_id", question.id)
      .single();
    if (error) {
      setError(`Unable to load the answer key for editing: ${error.message}`);
      return;
    }
    setEditingQuestionId(question.id);
    setPrompt(question.prompt);
    setOptionsText(Array.isArray(question.options) ? question.options.filter((option): option is string => typeof option === "string").join("\n") : "");
    setCorrectOption(data.correct_option);
    setExplanation(data.explanation);
  };

  const cancelQuestionEdit = () => {
    setEditingQuestionId("");
    setPrompt("");
    setOptionsText("");
    setCorrectOption(0);
    setExplanation("");
  };

  const deleteQuestion = async (question: Tables<"quiz_questions">) => {
    if (selectedQuiz?.published) {
      setError("Unpublish the quiz before removing a question.");
      return;
    }
    if (!window.confirm(`Delete the question "${question.prompt}"? Its answer key will also be removed.`)) return;
    setBusy(true);
    setError("");
    const { error } = await supabase.from("quiz_questions").delete().eq("id", question.id);
    if (error) setError(`Unable to delete question: ${error.message}`);
    else {
      if (editingQuestionId === question.id) cancelQuestionEdit();
      setNotice("Question deleted.");
      await onSaved();
    }
    setBusy(false);
  };

  const setPublished = async (published: boolean) => {
    if (!activeQuizId) return;
    setBusy(true);
    setError("");
    if (published) {
      const { count, error: keyError } = await supabase.from("quiz_answer_keys").select("question_id", { count: "exact", head: true }).in("question_id", activeQuestions.map((question) => question.id));
      if (keyError) {
        setError(`Unable to verify answer keys: ${keyError.message}`);
        setBusy(false);
        return;
      }
      if (!activeQuestions.length || count !== activeQuestions.length) {
        setError("Add an answer key for every quiz question before publishing.");
        setBusy(false);
        return;
      }
    }
    const { error } = await supabase.from("quizzes").update({ published }).eq("id", activeQuizId);
    if (error) setError(`Unable to update quiz: ${error.message}`);
    else {
      setNotice(published ? "Quiz published to active students." : "Quiz unpublished.");
      await onSaved();
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Create quiz</CardTitle><CardDescription>Attach a quiz to one weekend lesson.</CardDescription></CardHeader>
        <CardContent><form onSubmit={createQuiz} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="quiz-lesson">Lesson</Label><select id="quiz-lesson" required className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={lessonId} onChange={(event) => setLessonId(event.target.value)}><option value="">Select a lesson</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></div>
          <div className="space-y-2"><Label htmlFor="quiz-title">Quiz title</Label><Input id="quiz-title" required value={quizTitle} onChange={(event) => setQuizTitle(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="quiz-due">Suggested deadline</Label><Input id="quiz-due" type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></div>
          <Button type="submit" disabled={busy || !lessonId}><Plus className="h-4 w-4" />Create quiz</Button>
        </form></CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Quiz builder</CardTitle><CardDescription>Correct answers are stored separately and never returned to student quiz pages.</CardDescription></CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2"><Label htmlFor="active-quiz">Quiz</Label><select id="active-quiz" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={activeQuizId} onChange={(event) => setActiveQuizId(event.target.value)}><option value="">Select a quiz</option>{quizzes.map((quiz) => <option key={quiz.id} value={quiz.id}>{quiz.title}{quiz.published ? " · Published" : " · Draft"}</option>)}</select></div>
          {selectedQuiz && <form onSubmit={saveQuizDetails} className="grid gap-3 border-b border-border pb-5 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="edit-quiz-title">Quiz title</Label><Input id="edit-quiz-title" required value={editQuizTitle} onChange={(event) => setEditQuizTitle(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="edit-quiz-due">Suggested deadline</Label><Input id="edit-quiz-due" type="datetime-local" value={editQuizDueAt} onChange={(event) => setEditQuizDueAt(event.target.value)} /></div>
            <Button className="sm:col-span-2 sm:w-fit" type="submit" disabled={busy}>Save quiz details</Button>
          </form>}
          {activeQuizId && <form onSubmit={createQuestion} className="space-y-4 border-t border-border pt-5">
            <div className="space-y-2"><Label htmlFor="question-prompt">Question</Label><textarea id="question-prompt" required className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={prompt} onChange={(event) => setPrompt(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="question-options">Answer options (one per line)</Label><textarea id="question-options" required className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={optionsText} onChange={(event) => setOptionsText(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="correct-option">Correct option</Label><select id="correct-option" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={correctOption} onChange={(event) => setCorrectOption(Number(event.target.value))}>{options.map((option, index) => <option key={`${index}-${option}`} value={index}>{index + 1}. {option}</option>)}</select></div>
            <div className="space-y-2"><Label htmlFor="answer-explanation">Explanation (instructor reference)</Label><Input id="answer-explanation" value={explanation} onChange={(event) => setExplanation(event.target.value)} /></div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || Boolean(selectedQuiz?.published)}>{editingQuestionId ? "Save question changes" : <><Plus className="h-4 w-4" />Add question</>}</Button>
              {editingQuestionId && <Button type="button" variant="outline" onClick={cancelQuestionEdit}>Cancel edit</Button>}
            </div>
          </form>}
          {activeQuizId && <div className="space-y-3">
            <h3 className="text-sm font-medium">Questions ({activeQuestions.length})</h3>
            {activeQuestions.map((question, index) => (
              <div key={question.id} className="flex items-center justify-between gap-3 rounded border border-border p-3">
                <p className="text-sm">{index + 1}. {question.prompt}</p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={busy || Boolean(selectedQuiz?.published)} onClick={() => editQuestion(question)}>Edit</Button>
                  <Button type="button" size="sm" variant="destructive" aria-label={`Delete question ${index + 1}`} disabled={busy || Boolean(selectedQuiz?.published)} onClick={() => deleteQuestion(question)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              {selectedQuiz?.published
                ? <Button variant="outline" onClick={() => setPublished(false)} disabled={busy}>Unpublish quiz</Button>
                : <Button onClick={() => setPublished(true)} disabled={busy || !activeQuestions.length}><Check className="h-4 w-4" />Publish quiz</Button>}
            </div>
          </div>}
        </CardContent>
      </Card>
    </div>
  );
}

function ProfileQuestionManager({
  questions, onSaved, setError, setNotice,
}: {
  questions: Tables<"profile_questions">[];
  onSaved: () => Promise<void>;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [trait, setTrait] = useState<Trait>("self_awareness");
  const [reverseScored, setReverseScored] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [busy, setBusy] = useState(false);

  const addQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const request = editingId
      ? supabase.from("profile_questions").update({ prompt: prompt.trim(), trait, reverse_scored: reverseScored }).eq("id", editingId)
      : supabase.from("profile_questions").insert({
        prompt: prompt.trim(),
        trait,
        reverse_scored: reverseScored,
        sort_order: questions.length + 1,
      });
    const { error } = await request;
    if (error) setError(`Unable to save profiling question: ${error.message}`);
    else {
      setPrompt("");
      setReverseScored(false);
      setNotice(editingId ? "Profiling question updated." : "Profiling question saved as a draft.");
      setEditingId("");
      await onSaved();
    }
    setBusy(false);
  };

  const togglePublished = async (question: Tables<"profile_questions">) => {
    setBusy(true);
    setError("");
    const { error } = await supabase.from("profile_questions").update({ published: !question.published }).eq("id", question.id);
    if (error) setError(`Unable to update profiling question: ${error.message}`);
    else {
      setNotice(question.published ? "Question unpublished." : "Question published for the weekly reflection.");
      await onSaved();
    }
    setBusy(false);
  };

  const deleteQuestion = async (question: Tables<"profile_questions">) => {
    if (question.published) {
      setError("Unpublish the question before deleting it.");
      return;
    }
    if (!window.confirm(`Delete the reflection question "${question.prompt}"?`)) return;
    setBusy(true);
    setError("");
    const { error } = await supabase.from("profile_questions").delete().eq("id", question.id);
    if (error) setError(`Unable to delete reflection question: ${error.message}`);
    else {
      if (editingId === question.id) cancelEdit();
      setNotice("Reflection question deleted.");
      await onSaved();
    }
    setBusy(false);
  };

  const editQuestion = (question: Tables<"profile_questions">) => {
    setEditingId(question.id);
    setPrompt(question.prompt);
    setTrait(question.trait);
    setReverseScored(question.reverse_scored);
  };

  const cancelEdit = () => {
    setEditingId("");
    setPrompt("");
    setTrait("self_awareness");
    setReverseScored(false);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <Card>
        <CardHeader><CardTitle>Build reflection questionnaire</CardTitle><CardDescription>Use neutral, educational language. Scores are reflection prompts, not clinical evaluations.</CardDescription></CardHeader>
        <CardContent><form onSubmit={addQuestion} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="profile-question">Question statement</Label><textarea id="profile-question" required className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={prompt} onChange={(event) => setPrompt(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="profile-trait">Growth area</Label><select id="profile-trait" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={trait} onChange={(event) => setTrait(event.target.value as Trait)}>{traits.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={reverseScored} onChange={(event) => setReverseScored(event.target.checked)} />Reverse-score this item</label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>{editingId ? "Save changes" : <><Plus className="h-4 w-4" />Save draft question</>}</Button>
            {editingId && <Button type="button" variant="outline" onClick={cancelEdit}>Cancel edit</Button>}
          </div>
        </form></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Question library</CardTitle><CardDescription>Published items appear in the weekly student self-reflection.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          {questions.length === 0 && <p className="text-sm text-muted-foreground">No reflection questions yet.</p>}
          {questions.map((question) => (
            <div key={question.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4">
              <div className="min-w-0 flex-1"><p className="text-sm">{question.prompt}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{question.trait.replace("_", " ")}{question.reverse_scored ? " · reverse-scored" : ""}</p></div>
              <div className="flex gap-2">
                {!question.published && <>
                  <Button size="sm" variant="outline" onClick={() => editQuestion(question)} disabled={busy}>Edit</Button>
                  <Button size="sm" variant="destructive" aria-label="Delete reflection question" onClick={() => deleteQuestion(question)} disabled={busy}><Trash2 className="h-4 w-4" /></Button>
                </>}
                <Button size="sm" variant={question.published ? "outline" : "default"} onClick={() => togglePublished(question)} disabled={busy}>{question.published ? "Unpublish" : "Publish"}</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
