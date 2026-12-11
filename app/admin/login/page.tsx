import { Login } from "@/components/Auth";
import { deskProjectId } from "@/lib/studio";
export const metadata = { title: "Studio sign in" };
export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ project?: string | string[] }>;
}) {
  return (
    <Login admin projectId={deskProjectId((await searchParams).project)} />
  );
}
