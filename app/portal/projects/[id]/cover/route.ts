import { member } from "@/lib/session";
import { coverPathPattern, coverBucket } from "@/lib/cover";
import { coverError, privateCover } from "@/lib/cover-response";
import { projectIdPattern } from "@/lib/invoice-response";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { db } = await member();
  const { id } = await params;
  if (!projectIdPattern.test(id)) return coverError(404);
  const { data, error } = await db
    .from("projects")
    .select("cover_path")
    .eq("id", id)
    .maybeSingle();
  if (error) return coverError(503);
  const path = data?.cover_path;
  if (
    !path ||
    !coverPathPattern.test(path) ||
    !path.startsWith(id.toLowerCase() + "/")
  )
    return coverError(404);
  const file = await db.storage.from(coverBucket).download(path);
  return file.data ? privateCover(file.data) : coverError(503);
}
