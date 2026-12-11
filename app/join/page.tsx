import { Join } from "@/components/Auth";
import "@/app/client-access.css";
export const metadata = {
  title: "Open your studio",
  referrer: "no-referrer" as const,
};
export default function JoinPage() {
  return <Join />;
}
