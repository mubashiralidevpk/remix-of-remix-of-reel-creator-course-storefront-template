import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/useAuth";
import type { Json, Tables } from "@/integrations/supabase/types";

type Trait = Tables<"profile_questions">["trait"];
type Question = Tables<"profile_questions">;
type Assessment = Tables<"profile_assessments">;

const traitLabels: Record<Trait, string> = {
  self_awareness: "Self-awareness",
  emotional_regulation: "Emotional regulation",
  resilience: "Resilience",
  empathy: "Empathy",
  boundaries: "Boundaries",
};

const traitColors: Record<Trait, string> = {
  self_awareness: "#8bd8c7",
  emotional_regulation: "#92b8ef",
  resilience: "#f2c879",
  empathy: "#d3a3ec",
  boundaries: "#ef9f9f",
};

function getWeekLabel(date: Date) {
  const monday = new Date(date);
  const day = monday.getUTCDay();
  monday.setUTCDate(monday.getUTCDate() - ((day + 6) % 7));
  return `Week of ${monday.getUTCFullYear()}-${String(monday.getUTCMonth() + 1).padStart(2, "0")}-${String(monday.getUTCDate()).padStart(2, "0")}`;
}

function readScores(value: Json): Partial<Record<Trait, number>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const scores: Partial<Record<Trait, number>> = {};
  for (const trait of Object.keys(traitLabels) as Trait[]) {
    const score = value[trait];
    if (typeof score === "number") scores[trait] = score;
  }
  return scores;
}

function isProfileResult(value: Json | null): value is { scores: Json } {
  return Boolean(value && typeof value === "object" && !Array.isArray(value) && "scores" in value);
}

export default function ProfileAssessment() {
  const { session } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [history, setHistory] = useState<Assessment[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const weekLabel = getWeekLabel(new Date());
  const alreadySubmitted = history.some((assessment) => assessment.period_label === weekLabel);

  useEffect(() => {
    if (!session) return;
    let active = true;
    const loadProfileData = async () => {
      const [questionResult, historyResult] = await Promise.all([
        supabase.from("profile_questions").select("*").eq("published", true).order("sort_order"),
        supabase.from("profile_assessments").select("*").eq("student_id", session.user.id).order("submitted_at"),
      ]);
      if (!active) return;
      const failure = questionResult.error ?? historyResult.error;
      if (failure) setError(`Unable to load profiling data: ${failure.message}`);
      else {
        setQuestions(questionResult.data);
        setHistory(historyResult.data);
      }
      setLoading(false);
    };
    loadProfileData();
    return () => { active = false; };
  }, [session]);

  const chartData = useMemo(() => history.map((assessment) => ({
    period: assessment.period_label,
    ...readScores(assessment.scores),
  })), [history]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (questions.length === 0 || !session) return;
    if (questions.some((question) => answers[question.id] === undefined)) {
      setError("Answer every question before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    const { data, error: submissionError } = await supabase.rpc("submit_profile_assessment", {
      p_period_label: weekLabel,
      p_responses: answers as Json,
    });
    if (submissionError) setError(`Unable to save your profile assessment: ${submissionError.message}`);
    else if (isProfileResult(data)) {
      const newAssessment: Assessment = {
        id: crypto.randomUUID(),
        student_id: session.user.id,
        period_label: weekLabel,
        scores: data.scores,
        submitted_at: new Date().toISOString(),
      };
      setHistory((previous) => [...previous, newAssessment]);
      setNotice("Your reflection has been saved. Your scores are educational indicators, not a diagnosis.");
    } else {
      setError("Your responses were submitted, but the result could not be read. Contact the instructor.");
    }
    setBusy(false);
  };

  if (loading) return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading your assessment…</main>;

  return (
    <main className="portal-shell min-h-screen bg-background">
      <header className="border-b border-border/60"><div className="mx-auto max-w-5xl px-6 py-5"><Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Student dashboard</Link></div></header>
      <div className="mx-auto max-w-5xl px-6 py-10 md:py-14">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-highlight">Personal growth</p>
        <h1 className="font-display mt-3 text-3xl font-medium md:text-4xl">Your personality profile</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          A guided self-reflection tool to notice changes over time. Scores are educational, are not a clinical assessment or diagnosis, and should not replace professional support.
        </p>
        {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/40 p-4 text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="mt-6 rounded-lg border border-highlight/40 p-4 text-sm text-highlight">{notice}</p>}

        {history.length > 0 && (
          <Card className="mt-8">
            <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-highlight" />Progress over time</CardTitle><CardDescription>Scores are scaled from 0 to 100 and are best understood as reflection prompts.</CardDescription></CardHeader>
            <CardContent>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="period" tick={{ fill: "#aaa", fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#aaa", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#111", border: "1px solid #333" }} />
                    <Legend />
                    {(Object.keys(traitLabels) as Trait[]).map((trait) => (
                      <Bar key={trait} dataKey={trait} name={traitLabels[trait]} fill={traitColors[trait]} radius={[3, 3, 0, 0]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-xl">Weekly self-reflection</CardTitle>
            <CardDescription>{weekLabel} · Choose the response that best describes your recent experience.</CardDescription>
          </CardHeader>
          <CardContent>
            {alreadySubmitted
              ? <p role="status" className="text-sm text-muted-foreground">You’ve completed this week’s reflection. You can return next week to check in again.</p>
              : questions.length === 0
                ? <p className="text-sm text-muted-foreground">The instructor has not published reflection questions yet.</p>
                : (
                  <form onSubmit={submit} className="space-y-7">
                    {questions.map((question, index) => (
                      <fieldset key={question.id}>
                        <legend className="text-sm font-medium">{index + 1}. {question.prompt}</legend>
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
                          {["Strongly disagree", "Disagree", "Not sure", "Agree", "Strongly agree"].map((label, labelIndex) => {
                            const value = labelIndex + 1;
                            return (
                              <label key={label} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 text-xs hover:border-highlight/60 sm:flex-col sm:items-start">
                                <input
                                  type="radio"
                                  name={question.id}
                                  value={value}
                                  checked={answers[question.id] === value}
                                  onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: value }))}
                                />
                                {label}
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    ))}
                    <Button type="submit" disabled={busy}>{busy ? "Saving reflection…" : "Save weekly reflection"}</Button>
                  </form>
                )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
