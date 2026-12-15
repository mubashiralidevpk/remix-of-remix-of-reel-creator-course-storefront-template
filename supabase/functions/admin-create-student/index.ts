import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse({ error: "Sign in as an instructor to create student accounts." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: "Student account creation is not configured on the server." }, 500);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) {
    return jsonResponse({ error: "Your session is invalid or expired. Sign in again." }, 401);
  }

  const { data: instructorProfile, error: profileError } = await userClient
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();
  if (profileError || instructorProfile?.role !== "instructor") {
    return jsonResponse({ error: "Instructor access is required to create student accounts." }, 403);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return jsonResponse({ error: "Request body must include student details." }, 400);
  }

  const input = payload as Record<string, unknown>;
  const fullName = typeof input.full_name === "string" ? input.full_name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (fullName.length < 2 || fullName.length > 120) {
    return jsonResponse({ error: "Enter a student name between 2 and 120 characters." }, 400);
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ error: "Enter a valid student email address." }, 400);
  }
  if (phone.length > 40) {
    return jsonResponse({ error: "Phone number must be 40 characters or fewer." }, 400);
  }
  if (password.length < 8 || password.length > 128) {
    return jsonResponse({ error: "Initial password must be between 8 and 128 characters." }, 400);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: createdUser, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone: phone || null },
  });
  if (createError || !createdUser.user) {
    return jsonResponse({ error: createError?.message ?? "Student account could not be created." }, 400);
  }

  const { data: studentProfile, error: studentProfileError } = await adminClient
    .from("profiles")
    .update({
      email,
      full_name: fullName,
      phone: phone || null,
      role: "student",
      enrollment_status: "active",
    })
    .eq("id", createdUser.user.id)
    .select("id, email, full_name, phone, role, enrollment_status")
    .single();

  if (studentProfileError || !studentProfile) {
    const { error: cleanupError } = await adminClient.auth.admin.deleteUser(createdUser.user.id);
    const cleanupMessage = cleanupError ? ` Account cleanup failed: ${cleanupError.message}` : "";
    return jsonResponse({
      error: `Student profile could not be created: ${studentProfileError?.message ?? "Profile not found."}${cleanupMessage}`,
    }, 500);
  }

  return jsonResponse({ student: studentProfile }, 201);
});
