"use client";
import { studioEmail } from "@/lib/studio";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main id="main" className="auth-main">
      <div className="auth-box">
        <h1>Couldn’t load this page.</h1>
        <p>
          Please try again in a moment, or{" "}
          <a href={"mailto:" + studioEmail}>contact Jake</a>.
        </p>
        <button className="button ink" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
