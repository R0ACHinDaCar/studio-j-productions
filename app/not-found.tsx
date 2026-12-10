import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="auth-main">
      <div className="auth-box">
        <p className="label">404</p>
        <h1>Page not found.</h1>
        <p>This page may have moved.</p>
        <Link className="button ink" href="/">
          Return to the studio
        </Link>
      </div>
    </main>
  );
}
