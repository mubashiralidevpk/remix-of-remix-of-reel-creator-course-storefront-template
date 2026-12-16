import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";

const PROGRAM_NAME = "Zehni Safar";
const INSTRUCTOR = "Dr Shahid Ijaz";
const PROGRAM_FEE = "PKR 25,000";

const profileData = [
  { trait: "Self-Awareness", score: 62 },
  { trait: "Emotional Regulation", score: 48 },
  { trait: "Resilience", score: 71 },
  { trait: "Empathy", score: 55 },
  { trait: "Boundaries", score: 39 },
];

const howItWorks = [
  {
    icon: CalendarDays,
    title: "Live weekend classes",
    body: "One live session every weekend for six months. Miss one and the recording is waiting for you.",
  },
  {
    icon: PlayCircle,
    title: "Recorded lectures",
    body: "Every class is recorded and stays open to enrolled students for a limited window, so you watch on your own schedule.",
  },
  {
    icon: ClipboardList,
    title: "Quizzes & profiling",
    body: "Short quizzes after each module, plus personality profiling that builds up as you go through the program.",
  },
  {
    icon: BarChart3,
    title: "Your progress chart",
    body: "Quiz results and profiling scores turn into a bar chart on your dashboard, so growth is visible instead of guessed.",
  },
];

const curriculum = [
  {
    month: "Month 1",
    title: "Foundations of Mental Health",
    focus: "What mental health actually means, the mind-body connection, and unlearning the stigma we grew up with.",
  },
  {
    month: "Month 2",
    title: "Understanding Your Emotions",
    focus: "Naming emotions accurately, tracking triggers, and the difference between feeling an emotion and being run by it.",
  },
  {
    month: "Month 3",
    title: "Stress, Anxiety & the Nervous System",
    focus: "How stress works in the body, anxiety patterns, and practical regulation techniques you can use the same day.",
  },
  {
    month: "Month 4",
    title: "Relationships & Boundaries",
    focus: "Attachment patterns, communication under pressure, and setting boundaries without guilt.",
  },
  {
    month: "Month 5",
    title: "Self-Worth & Inner Criticism",
    focus: "Where the inner critic comes from, self-compassion practice, and rebuilding a steadier sense of self-worth.",
  },
  {
    month: "Month 6",
    title: "Resilience & Your Maintenance Plan",
    focus: "Bringing it together into a personal plan you keep using after the program ends.",
  },
];

const faqs = [
  {
    question: "How long is the program and how much time does it take?",
    answer:
      "Six months, with one live class each weekend. Plan for roughly three to four hours a week including the quiz and worksheet.",
  },
  {
    question: "What if I miss a weekend class?",
    answer:
      "Every session is recorded. The recording opens for enrolled students right after the live class and stays available for a limited window.",
  },
  {
    question: "Is this therapy?",
    answer:
      "No. This is an educational program about mental health. It builds understanding and practical skills, and it is not a substitute for therapy or medical care.",
  },
  {
    question: "How do the quizzes and personality profiling work?",
    answer:
      "After each module you take a short quiz. Your answers feed into a profiling profile that updates over time and shows up as a bar chart on your dashboard.",
  },
  {
    question: "Do I need any prior knowledge to join?",
    answer:
      "None at all. The program starts from the basics and builds up week by week.",
  },
  {
    question: "Is there a refund policy?",
    answer:
      "Yes — if the program is not right for you, tell us within the first 7 days and you get a full refund.",
  },
];

const Index = () => {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubmitted(true);
      setEmail("");
    }
  };

  return (
    <div className="landing-page min-h-screen bg-background">
      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 md:px-10">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-highlight text-highlight-foreground">
            <span className="font-display text-sm font-semibold">Z</span>
          </span>
          <span className="font-display text-lg font-medium tracking-tight text-foreground">
            {PROGRAM_NAME}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to="/auth?mode=login"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-highlight"
          >
            Student login
          </Link>
          <a
            href="#enroll"
            className="rounded-full border border-border/60 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-highlight/60 hover:text-highlight"
          >
            Enroll
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="landing-hero mx-auto max-w-6xl px-6 pb-20 pt-14 md:px-10 md:pb-28 md:pt-24">
        <div className="grid items-center gap-14 md:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-highlight">
              Six months · Live weekend classes
            </p>
            <h1 className="font-display mt-5 text-4xl font-medium leading-[1.1] tracking-tight text-foreground md:text-6xl">
              A calmer, <em>clearer</em> relationship with your own mind.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              {PROGRAM_NAME} is a structured online mental health program. One live
              class every weekend, recorded lectures you can revisit, and quizzes
              that show you exactly how much you have grown.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href="#enroll"
                className="landing-cta inline-flex items-center gap-2 rounded-full bg-highlight px-6 py-3 text-sm font-semibold text-highlight-foreground transition-opacity hover:opacity-90"
              >
                Join the next cohort
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#curriculum"
                className="rounded-full border border-border/60 px-6 py-3 text-sm font-medium text-foreground transition-colors hover:border-foreground/40"
              >
                See the six months
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-border/50 pt-6 text-sm text-muted-foreground">
              <span>24 live weekend sessions</span>
              <span>Lifetime access to worksheets</span>
              <span>Progress tracking built in</span>
            </div>
          </div>

          {/* Profiling preview */}
          <div className="profile-preview rounded-2xl border border-border bg-card p-6 md:p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Your profiling chart
                </p>
                <p className="font-display mt-1 text-lg font-medium text-foreground">
                  Where you stand today
                </p>
              </div>
              <BarChart3 className="h-5 w-5 text-highlight" />
            </div>

            <div className="mt-6 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={profileData}
                  margin={{ top: 4, right: 12, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fill: "hsl(var(--foreground) / 0.6)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="trait"
                    width={112}
                    tick={{ fill: "hsl(var(--foreground) / 0.8)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted) / 0.5)" }}
                    contentStyle={{
                      background: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                    labelStyle={{ color: "hsl(var(--popover-foreground))" }}
                  />
                  <Bar
                    dataKey="score"
                    fill="hsl(var(--highlight))"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              Every quiz you complete updates this chart. By month six you can see
              the shift, not just feel it.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="landing-section mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <h2 className="font-display text-2xl font-medium tracking-tight text-foreground md:text-3xl">
          How the program runs
        </h2>
        <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {howItWorks.map((item) => (
            <div key={item.title} className="bg-card p-7">
              <item.icon className="h-6 w-6 text-highlight" strokeWidth={1.6} />
              <h3 className="mt-5 text-base font-semibold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Curriculum */}
      <section id="curriculum" className="landing-section mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-medium tracking-tight text-foreground md:text-3xl">
            The six months, month by month
          </h2>
          <p className="text-sm text-muted-foreground">One theme per month, one live class per weekend.</p>
        </div>

        <ol className="mt-10 divide-y divide-border/60 border-y border-border/60">
          {curriculum.map((phase, i) => (
            <li key={phase.month} className="grid gap-2 py-7 md:grid-cols-[7rem_16rem_1fr] md:gap-8">
              <span className="text-sm font-medium text-highlight">{phase.month}</span>
              <h3 className="font-display text-lg font-medium text-foreground">{phase.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                <span className="mr-2 text-muted-foreground/50 md:hidden">{i + 1}.</span>
                {phase.focus}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Enroll */}
      <section id="enroll" className="landing-section mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <div className="rounded-2xl border border-border bg-card px-8 py-14 md:px-16 md:py-16">
          <div className="grid items-center gap-12 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="font-display text-2xl font-medium tracking-tight text-foreground md:text-3xl">
                Enroll in the full program
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground md:text-base">
                One payment covers all six months — every live class, every recording,
                every quiz, and the profiling dashboard.
              </p>

              <ul className="mt-8 space-y-3">
                {[
                  "24 live weekend classes with the instructor",
                  "Recorded lectures, open to enrolled students",
                  "Quizzes and personality profiling after every module",
                  "Downloadable worksheets and reading material",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-highlight" strokeWidth={1.8} />
                    <span className="text-sm text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col items-center gap-5 border-t border-border/60 pt-10 md:border-l md:border-t-0 md:pl-14 md:pt-0">
              <div className="text-center">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Full program</p>
                <p className="font-display mt-2 text-4xl font-medium text-foreground">{PROGRAM_FEE}</p>
                <p className="mt-1 text-xs text-muted-foreground">One time payment</p>
              </div>
              <p className="max-w-xs text-center text-sm leading-relaxed text-muted-foreground">
                Student accounts are created by the instructor after enrollment is confirmed.
              </p>
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4" />
                7-day money-back guarantee
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Instructor */}
      <section className="landing-section mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <div className="grid gap-8 md:grid-cols-[auto_1fr] md:gap-12">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-border bg-card">
            <span className="font-display text-2xl font-medium text-highlight">
              {INSTRUCTOR.charAt(0)}
            </span>
          </div>
          <div>
            <h2 className="font-display text-xl font-medium tracking-tight text-foreground md:text-2xl">
              About {INSTRUCTOR}
            </h2>
            <div className="mt-4 space-y-3">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {INSTRUCTOR} runs {PROGRAM_NAME}, a program built for people who want to
                understand their own minds properly — not through slogans, but through
                structured learning, honest conversation, and steady practice.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                The teaching style is practical and direct. Every module gives you
                something you can actually use that week, and every quiz tells you
                where you still have work to do.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="landing-section mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <h2 className="font-display text-2xl font-medium tracking-tight text-foreground md:text-3xl">
          Frequently asked questions
        </h2>
        <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {faqs.map((faq) => (
            <div key={faq.question} className="space-y-2">
              <h3 className="text-sm font-medium text-foreground md:text-base">{faq.question}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Email capture */}
      <section className="mx-auto max-w-6xl px-6 pb-20 md:px-10">
        <div className="rounded-2xl border border-border/60 px-8 py-12 text-center md:px-16">
          <h2 className="font-display text-xl font-medium tracking-tight text-foreground md:text-2xl">
            Not ready to enroll yet?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
            Leave your email and get a free introductory lesson before the next cohort opens.
          </p>
          <form onSubmit={handleSubmit} className="mt-6 flex flex-wrap justify-center gap-2">
            {submitted ? (
              <p className="rounded-full border border-border/60 px-5 py-2 text-sm font-medium text-foreground">
                Check your inbox for your free lesson.
              </p>
            ) : (
              <>
                <input
                  type="email"
                  required
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-60 rounded-full border border-border/60 bg-transparent px-5 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-highlight/60"
                />
                <button
                  type="submit"
                  className="rounded-full bg-highlight px-5 py-2 text-sm font-semibold text-highlight-foreground transition-opacity hover:opacity-90"
                >
                  Send me the lesson
                </button>
              </>
            )}
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 px-6 py-12 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 text-center">
          <p className="font-display text-base font-medium text-foreground">{PROGRAM_NAME}</p>
          <p className="text-xs text-muted-foreground/60">
            An educational program by {INSTRUCTOR}. Not a substitute for therapy or medical care.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
