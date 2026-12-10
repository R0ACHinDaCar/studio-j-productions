"use client";
import { useEffect } from "react";
// Older emailed invites can return the credentials to the homepage.
export function LegacyLanding() {
  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1));
    const type = hash.get("type");
    if (
      ["invite", "recovery"].includes(type ?? "") &&
      hash.has("access_token")
    ) {
      location.replace("/auth/confirm" + location.hash);
    } else if (
      hash.has("error_code") ||
      new URLSearchParams(location.search).has("code")
    ) {
      location.replace("/auth/confirm" + location.search + location.hash);
    }
  }, []);
  return null;
}
