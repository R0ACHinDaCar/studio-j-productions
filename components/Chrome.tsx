"use client";
import Link from "@/components/RouteMotion";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { SelectionRail } from "./SelectionRail";
import { holidayReelOpen } from "@/lib/holiday-reel";

const nav = [
  ["Work", "/work"],
  ["Services", "/services"],
  ["About", "/about"],
];
function isPrivate(path: string) {
  return /^\/(portal|admin|join|auth|p)(\/|$)/.test(path);
}
function Mark() {
  return (
    <img
      className="wordmark"
      src="/media/studio-j-mark.png"
      width="724"
      height="207"
      alt="Studio J Productions"
    />
  );
}
export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setOpen(false);
  }, [path]);
  useEffect(() => {
    if (!open) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);
  const privatePage = isPrivate(path);
  const winterReel = path === "/holiday-reel" && holidayReelOpen();
  const close = () => setOpen(false);
  return (
    <header className="site-header">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="nav-shell">
        <Link
          href="/"
          aria-label="Studio J Productions home"
          className="brand"
          onClick={close}
        >
          <Mark />
        </Link>
        {privatePage ? (
          <Link className="quiet-link private-home" href="/">
            Visit homepage
          </Link>
        ) : (
          <>
            <SelectionRail
              as="nav"
              className="desktop-links"
              label="Main navigation"
              variant="underline"
              value={path}
            >
              {nav.map(([label, url]) => (
                <Link
                  key={url}
                  href={url}
                  navMotion
                  aria-current={path === url ? "page" : undefined}
                >
                  {label}
                </Link>
              ))}
            </SelectionRail>
            <div className="nav-actions">
              <Link className="portal-link" href="/portal">
                <Icon name="user" size={16} /> Client studio
              </Link>
              {winterReel ? (
                <a className="button ink small" href="#build-reel" onClick={close}>
                  Build my reel
                </a>
              ) : (
                <Link className="button ink small" href="/book" onClick={close}>
                  Start a project
                </Link>
              )}
              <button
                className="icon-button mobile-toggle"
                type="button"
                ref={trigger}
                aria-expanded={open}
                aria-controls="mobile-nav"
                aria-label={open ? "Close navigation" : "Open navigation"}
                onClick={() => setOpen(!open)}
              >
                <Icon name={open ? "close" : "menu"} />
              </button>
            </div>
            <nav
              id="mobile-nav"
              className="mobile-links"
              aria-label="Mobile navigation"
              data-open={open}
              aria-hidden={!open}
              inert={!open}
            >
              {[...nav, ["Client studio", "/portal"]].map(([l, u]) => (
                <Link
                  key={u}
                  href={u}
                  navMotion={u !== "/portal"}
                  onClick={close}
                  aria-current={path === u ? "page" : undefined}
                >
                  {l}
                </Link>
              ))}
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
export function Footer() {
  const path = usePathname();
  if (isPrivate(path)) return null;
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <Link href="/" aria-label="Studio J Productions home">
          <Mark />
        </Link>
        <span>Atlanta, Georgia</span>
        <div>
          <a
            href="https://www.instagram.com/studiojproductions"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          <Link href="/portal">Client studio</Link>
        </div>
        <small>© {new Date().getFullYear()} Studio J Productions</small>
      </div>
    </footer>
  );
}
