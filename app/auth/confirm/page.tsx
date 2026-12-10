import { Join } from "@/components/Auth";
export const metadata = {
  title: "Set your password",
  referrer: "no-referrer" as const,
};
export default function Confirm() {
  return <Join legacy />;
}
