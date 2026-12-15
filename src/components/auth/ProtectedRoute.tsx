import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export function ProtectedRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();
  const [access, setAccess] = useState<{
    userId: string;
    status: "allowed" | "denied" | "error";
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (!session) return;
    let active = true;
    supabase
      .from("profiles")
      .select("role")
      .eq("id", session.user.id)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAccess({ userId: session.user.id, status: "error", error: error.message });
        } else {
          setAccess({ userId: session.user.id, status: data.role === "student" ? "allowed" : "denied" });
        }
      });

    return () => { active = false; };
  }, [session]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading your student portal…
      </main>
    );
  }

  if (!session) {
    return <Navigate to="/auth?mode=login" replace state={{ from: location }} />;
  }

  if (!access || access.userId !== session.user.id) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Checking your student access…
      </main>
    );
  }

  if (access.status === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <p role="alert" className="max-w-md text-sm text-destructive">
          Unable to verify your student profile: {access.error}
        </p>
      </main>
    );
  }

  if (access.status === "denied") return <Navigate to="/admin" replace />;

  return <Outlet />;
}
