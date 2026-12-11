import "server-only";
import { cookies } from "next/headers";
export type SharedProject = {
  title: string;
  status: string;
  description: string | null;
  files: string | null;
  photos: string | null;
  video: string | null;
  invoice: string | null;
  hasInvoiceFile: boolean;
  hasCover: boolean;
  legacyCover: string | null;
  amountDueCents: number | null;
  invoicePaid: boolean;
  paidOn: string | null;
  completionDate: string | null;
};
export const validShare = (token: string) => /^[a-f0-9]{48}$/.test(token);
export const guestCookie = (token: string) => "sj-view-" + token;
export async function guestRequest(body: object) {
  const response = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/project-access",
    {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    },
  );
  const data = await response.json();
  return { status: response.status, data };
}
export async function sharedProject(
  token: string,
): Promise<SharedProject | null> {
  if (!validShare(token)) return null;
  const session = (await cookies()).get(guestCookie(token))?.value;
  if (!session) return null;
  const { status, data } = await guestRequest({
    action: "read",
    token,
    session,
  });
  if (status === 403) return null;
  if (status !== 200)
    throw new Error("Project access is temporarily unavailable");
  return data.project;
}
