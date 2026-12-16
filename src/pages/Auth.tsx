import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/auth/useAuth";
import { supabase } from "@/integrations/supabase/client";

type AuthMode = "login" | "forgot" | "recovery";

const modeTitles: Record<AuthMode, string> = {
  login: "Welcome back",
  forgot: "Reset your password",
  recovery: "Choose a new password",
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function Auth() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { session } = useAuth();
  const navigate = useNavigate();
  const requestedMode = searchParams.get("mode");
  const [mode, setMode] = useState<AuthMode>(
    requestedMode === "forgot" || requestedMode === "recovery"
      ? requestedMode
      : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [routing, setRouting] = useState(false);

  useEffect(() => {
    const requested = searchParams.get("mode");
    if (requested === "signup") {
      setMode("login");
      setMessage("Student accounts are created by the instructor. Contact the program team if you need an account.");
      setSearchParams({ mode: "login" }, { replace: true });
      return;
    }
    if (requested === "forgot" || requested === "recovery") {
      setMode(requested);
    } else if (requested === "login") {
      setMode("login");
    }
    if (searchParams.get("verified") === "1") {
      setMessage("Your email is verified. You can now sign in.");
      setSearchParams({ mode: "login" }, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!session || mode === "recovery") return;
    let active = true;
    setRouting(true);
    supabase.from("profiles").select("role").eq("id", session.user.id).single().then(({ data, error: profileError }) => {
      if (!active) return;
      if (profileError) {
        setError(`Unable to load your account profile: ${profileError.message}`);
        setRouting(false);
      } else {
        navigate(data.role === "instructor" ? "/admin" : "/dashboard", { replace: true });
      }
    });
    return () => { active = false; };
  }, [session, mode, navigate]);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setMessage("");
    setPassword("");
    setSearchParams({ mode: nextMode }, { replace: true });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        navigate("/dashboard", { replace: true });
      } else if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth?mode=recovery`,
        });
        if (resetError) throw resetError;
        setMessage("If an account exists for that email, a password reset link is on its way.");
      } else {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setMessage("Your password has been updated. You can now continue to your dashboard.");
        navigate("/dashboard", { replace: true });
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-shell flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 md:px-10">
        <Link to="/" className="font-display text-lg font-medium tracking-tight text-foreground">
          Zehni Safar
        </Link>
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to program
        </Link>
      </header>

      <section className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="auth-card w-full max-w-md rounded-2xl border border-border bg-card p-7 md:p-9">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-highlight">Student portal</p>
          <h1 className="font-display mt-3 text-3xl font-medium tracking-tight text-foreground">
            {modeTitles[mode]}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {mode === "login"
                ? "Sign in to continue to your Zehni Safar student portal."
                : mode === "forgot"
                  ? "Enter the email address linked to your account."
                  : "Set a strong password for your student account."}
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {mode !== "recovery" && (
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
            )}

            {(mode === "login" || mode === "recovery") && (
              <div className="space-y-2">
                <Label htmlFor="password">{mode === "recovery" ? "New password" : "Password"}</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
            )}

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {message && <p role="status" className="text-sm leading-relaxed text-highlight">{message}</p>}

            <Button className="w-full" type="submit" disabled={busy || routing}>
              {(busy || routing) && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {routing
                ? "Opening your portal…"
                : busy
                ? "Please wait…"
                : mode === "login"
                  ? "Sign in"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Update password"}
            </Button>
          </form>

          <div className="mt-6 flex flex-col gap-3 text-center text-sm">
            {mode === "login" && (
              <>
                <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => changeMode("forgot")}>
                  Forgot your password?
                </button>
                <p className="text-muted-foreground">Student accounts are created by the program instructor.</p>
              </>
            )}
            {(mode === "forgot" || mode === "recovery") && (
              <button type="button" className="text-highlight hover:underline" onClick={() => changeMode("login")}>
                Return to sign in
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
