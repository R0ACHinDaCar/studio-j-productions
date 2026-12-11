import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { studioEmail } from "./studio";

export async function database() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try {
            values.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            /* Read-only Server Components rely on proxy.ts for refresh. */
          }
        },
      },
    },
  );
}

export async function member(admin = false, projectId?: string) {
  const db = await database();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user || (admin && user.email?.toLowerCase() !== studioEmail))
    redirect(
      admin
        ? "/admin/login" +
            (projectId ? "?project=" + encodeURIComponent(projectId) : "")
        : "/portal/login",
    );
  return { db, user };
}
