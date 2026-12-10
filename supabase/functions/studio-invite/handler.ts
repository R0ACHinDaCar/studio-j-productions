import type { SupabaseClient, User } from "npm:@supabase/supabase-js@2.110.0";
const ownerEmail = "sjake7082@gmail.com";
type ClientRow = { id: string; auth_user_id: string | null; email: string };
const response = (status: number, body: object) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

async function existingIdentity(db: SupabaseClient, email: string) {
  let page = 1;
  for (;;) {
    const { data, error } = await db.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const match = data.users.find(
      (user) => user.email?.toLowerCase() === email,
    );
    if (match || !data.nextPage) return match;
    page = data.nextPage;
  }
}
async function connect(
  db: SupabaseClient,
  row: ClientRow | undefined,
  user: User,
  name: string,
  email: string,
) {
  if (
    user.email?.toLowerCase() !== email ||
    (row?.auth_user_id && row.auth_user_id !== user.id)
  )
    throw new Error("Mismatched account");
  if (row?.auth_user_id === user.id) return row.id;
  if (row) {
    const { error } = await db
      .from("clients")
      .update({ auth_user_id: user.id, email })
      .eq("id", row.id)
      .is("auth_user_id", null);
    if (error) throw error;
  } else {
    const { error } = await db
      .from("clients")
      .upsert(
        { auth_user_id: user.id, name, email },
        { onConflict: "auth_user_id", ignoreDuplicates: true },
      );
    if (error) throw error;
  }
  const { data, error } = await db
    .from("clients")
    .select("id")
    .eq("auth_user_id", user.id)
    .single();
  if (error || !data || (row && row.id !== data.id))
    throw new Error("Could not link workspace");
  return data.id as string;
}

export async function issueInvite(request: Request, db: SupabaseClient) {
  if (request.method !== "POST") return response(405, { error: "Use POST." });
  const authorization = request.headers.get("Authorization") ?? "";
  if (!/^Bearer \S+$/i.test(authorization))
    return response(401, { error: "Sign in to the studio." });
  try {
    const {
      data: { user: actor },
      error: authError,
    } = await db.auth.getUser(authorization.slice(7));
    if (authError || !actor)
      return response(401, { error: "Sign in to the studio." });
    if (!actor.email_confirmed_at || actor.email?.toLowerCase() !== ownerEmail)
      return response(403, { error: "Studio access is required." });
    const input = await request.json().catch(() => null);
    const email =
      typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
    const name = typeof input?.name === "string" ? input.name.trim() : "";
    const recovery = input?.mode === "recovery";
    if (
      !name ||
      name.length > 120 ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email === ownerEmail
    )
      return response(400, { error: "Enter the client’s name and email." });

    // Match the complete address. Percent and underscore can appear in valid emails.
    const pattern = email.replace(/[\\%_]/g, (character) => "\\" + character);
    const { data, error } = await db
      .from("clients")
      .select("id, auth_user_id, email")
      .ilike("email", pattern)
      .limit(2);
    if (error) throw error;
    if ((data?.length ?? 0) > 1)
      return response(409, {
        error:
          "Two client records use that address. Check the client records first.",
      });
    let row: ClientRow | undefined = data?.[0];
    if (input.clientId) {
      const selected = await db
        .from("clients")
        .select("id, auth_user_id, email")
        .eq("id", input.clientId)
        .maybeSingle();
      if (
        selected.error ||
        !selected.data ||
        (row && row.id !== selected.data.id) ||
        (selected.data.email && selected.data.email.toLowerCase() !== email)
      ) {
        return response(409, {
          error:
            "This address belongs to a different client record. Check the selected client.",
        });
      }
      row = selected.data;
    }
    if (recovery && !row?.auth_user_id)
      return response(409, {
        error: "Create a setup link for this client first.",
      });
    if (row?.auth_user_id) {
      const account = await db.auth.admin.getUserById(row.auth_user_id);
      if (account.error || account.data.user.email?.toLowerCase() !== email)
        return response(409, {
          error: "Check the email on the client’s existing account.",
        });
      if (!recovery && account.data.user.email_confirmed_at)
        return response(200, { ready: true, clientId: row.id });
    }
    const type = recovery ? "recovery" : "invite";
    const generated = await db.auth.admin.generateLink({ type, email });
    if (generated.error) {
      if (
        !recovery &&
        ["email_exists", "user_already_exists"].includes(
          generated.error.code ?? "",
        )
      ) {
        const user = await existingIdentity(db, email);
        if (user?.email_confirmed_at)
          return response(200, {
            ready: true,
            clientId: await connect(db, row, user, name, email),
          });
      }
      return response(409, {
        error:
          "A setup link couldn’t be created. Check the email and try again.",
      });
    }
    const { user, properties } = generated.data;
    const clientId = await connect(db, row, user, name, email);
    // The fragment stays in the client browser. A preview crawler cannot redeem it.
    return response(200, {
      clientId,
      path: "/join#" + type + "=" + encodeURIComponent(properties.hashed_token),
    });
  } catch {
    return response(503, {
      error: "The workspace couldn’t be prepared. It is safe to try again.",
    });
  }
}
