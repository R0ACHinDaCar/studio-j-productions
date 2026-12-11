import { studioEmail } from "@/lib/studio";
import { PasswordField } from "./PasswordField";

const errors: Record<string, string> = {
  denied: "Check the link and project password with Jake.",
  limited: "Too many attempts. Please try again in ten minutes.",
  unavailable: "The project is temporarily unavailable. Try again shortly.",
};

export function PasswordGate({
  token,
  notice,
}: {
  token: string;
  notice?: string;
}) {
  const error = notice && Object.hasOwn(errors, notice) ? errors[notice] : "";
  return (
    <main id="main" className="client-entry wrap guest-entry">
      <section className="client-signin" aria-labelledby="guest-title">
        <p className="label">Private project</p>
        <h1 id="guest-title">
          Open your <em>project.</em>
        </h1>
        <p>Use the password Jake sent with your project link.</p>
        <form
          className="form-stack"
          action={"/p/" + encodeURIComponent(token) + "/access"}
          method="post"
        >
          <PasswordField
            label="Project password"
            invalid={notice === "denied"}
            descriptionId={error ? "guest-error" : undefined}
          />
          {error && (
            <p className="form-error" id="guest-error" role="alert">
              {error}
            </p>
          )}
          <button className="button ink" type="submit">
            View project <span aria-hidden="true">→</span>
          </button>
        </form>
        <div className="setup-links">
          <a className="text-link" href={"mailto:" + studioEmail}>
            Ask Jake for help
          </a>
        </div>
      </section>
      <div className="guest-sleeve" aria-hidden="true">
        <div className="guest-print">
          <img
            src="/media/sunrise-field.webp"
            alt=""
            width="1680"
            height="945"
          />
        </div>
        <div className="guest-pocket">
          <img src="/media/studio-j-mark.png" alt="" width="724" height="207" />
        </div>
      </div>
    </main>
  );
}
