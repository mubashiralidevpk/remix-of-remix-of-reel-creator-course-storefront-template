import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/useAuth";
import type { Json, Tables } from "@/integrations/supabase/types";

type Question = Tables<"quiz_questions">;
type QuizRow = Tables<"quizzes">;

function isScore(value: Json | null): value is { score: number; total: number } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return typeof value.score === "number" && typeof value.total === "number";
}

function readOptions(value: Json): string[] {
  return Array.isArray(value) ? value.filter((option): option is string => typeof option === "string") : [];
}

export default function Quiz() {
  const { quizId } = useParams();
  const { session } = useAuth();
  const [quiz, setQuiz] = useState<QuizRow | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!quizId || !session) return;
    let active = true;
    const loadQuiz = async () => {
      const [quizResult, questionResult, submissionResult] = await Promise.all([
        supabase.from("quizzes").select("*").eq("id", quizId).eq("published", true).single(),
        supabase.from("quiz_questions").select("*").eq("quiz_id", quizId).order("sort_order"),
        supabase.from("quiz_submissions").select("score, question_count").eq("quiz_id", quizId).eq("student_id", session.user.id).maybeSingle(),
      ]);
      if (!active) return;
      const failure = quizResult.error ?? questionResult.error ?? submissionResult.error;
      if (failure) setError(`Unable to load quiz: ${failure.message}`);
      else {
        setQuiz(quizResult.data);
        setQuestions(questionResult.data);
        if (submissionResult.data) setResult({ score: submissionResult.data.score, total: submissionResult.data.question_count });
      }
      setLoading(false);
    };
    loadQuiz();
    return () => { active = false; };
  }, [quizId, session]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!quiz || questions.length === 0 || !session) return;
    if (questions.some((question) => answers[question.id] === undefined)) {
      setError("Answer every question before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    const { data, error: submissionError } = await supabase.rpc("submit_course_quiz", {
      p_quiz_id: quiz.id,
      p_answers: answers as Json,
    });
    if (submissionError) setError(`Unable to submit quiz: ${submissionError.message}`);
    else if (isScore(data)) setResult(data);
    else setError("The quiz was submitted, but a score could not be read. Contact the instructor.");
    setBusy(false);
  };

  if (loading) return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading quiz…</main>;

  return (
    <main className="portal-shell min-h-screen bg-background">
      <header className="border-b border-border/60"><div className="mx-auto max-w-3xl px-6 py-5"><Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Student dashboard</Link></div></header>
      <div className="mx-auto max-w-3xl px-6 py-10 md:py-14">
        {error && <p role="alert" className="mb-6 rounded-lg border border-destructive/40 p-4 text-sm text-destructive">{error}</p>}
        {!quiz ? <p>This quiz is unavailable.</p> : (
          <>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-highlight">Weekly assessment</p>
            <h1 className="font-display mt-3 text-3xl font-medium md:text-4xl">{quiz.title}</h1>
            {quiz.due_at && <p className="mt-3 text-sm text-muted-foreground">Suggested deadline: {new Date(quiz.due_at).toLocaleString()}</p>}
            {result ? (
              <Card className="mt-8">
                <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardCheck className="h-5 w-5 text-highlight" />Assessment complete</CardTitle><CardDescription>Your score is saved to your student record.</CardDescription></CardHeader>
                <CardContent><p className="font-display text-4xl">{result.score} <span className="text-xl text-muted-foreground">/ {result.total}</span></p><p className="mt-3 text-sm text-muted-foreground">Review the lesson materials and discuss any questions with your instructor.</p></CardContent>
              </Card>
            ) : questions.length === 0 ? (
              <p className="mt-8 rounded-xl border border-border p-6 text-sm text-muted-foreground">This quiz has no questions yet. Please check back later.</p>
            ) : (
              <form onSubmit={submit} className="quiz-form mt-8 space-y-5">
                {questions.map((question, index) => (
                  <Card key={question.id}>
                    <CardHeader><CardTitle className="text-base">Question {index + 1}</CardTitle><CardDescription>{question.prompt}</CardDescription></CardHeader>
                    <CardContent className="space-y-2">
                      {readOptions(question.options).map((option, optionIndex) => (
                        <label key={`${question.id}-${optionIndex}`} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 text-sm hover:border-highlight/60">
                          <input
                            type="radio"
                            name={question.id}
                            value={optionIndex}
                            checked={answers[question.id] === optionIndex}
                            onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: optionIndex }))}
                          />
                          {option}
                        </label>
                      ))}
                    </CardContent>
                  </Card>
                ))}
                <Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit assessment"}</Button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
