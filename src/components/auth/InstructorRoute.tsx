import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

type Access = { userId: string; instructor: boolean; error?: string };

export function InstructorRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();
  const [access, setAccess] = useState<Access | null>(null);

  useEffect(() => {
    if (!session) return;
    let active = true;
    supabase.from("profiles").select("role").eq("id", session.user.id).single().then(({ data, error }) => {
      if (!active) return;
      setAccess({
        userId: session.user.id,
        instructor: data?.role === "instructor",
        error: error?.message,
      });
    });
    return () => { active = false; };
  }, [session]);

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Checking your account…</main>;
  }
  if (!session) return <Navigate to="/auth?mode=login" replace state={{ from: location }} />;
  if (!access || access.userId !== session.user.id) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Checking instructor access…</main>;
  }
  if (access.error) {
    return <main className="flex min-h-screen items-center justify-center px-6 text-center"><p role="alert" className="max-w-md text-sm text-destructive">Unable to verify instructor access: {access.error}</p></main>;
  }
  if (!access.instructor) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
