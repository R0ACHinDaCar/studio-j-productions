"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, type ComponentProps } from "react";

const pages: Record<string, string> = {
  "/": "home",
  "/work": "work",
  "/services": "services",
  "/about": "about",
  "/book": "book",
  "/holiday-reel": "book",
};

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
type Handoff = {
  pathname: string;
  service: string;
  commit: () => void;
  finish: () => void;
};
let handoff: Handoff | undefined;
let pendingMenuEntrance: string | undefined;
let pendingPageEntrance: string | undefined;

export default function MotionLink({
  navMotion = false,
  ...props
}: ComponentProps<typeof Link> & { navMotion?: boolean }) {
  const router = useRouter();
  return (
    <Link
      {...props}
      onNavigate={(event) => {
        if (props.onNavigate) return props.onNavigate(event);
        pendingMenuEntrance = undefined;
        pendingPageEntrance = undefined;
        if (typeof props.href !== "string" || reducedMotion()) return;
        const target = new URL(props.href, location.href);
        if (
          target.origin !== location.origin ||
          target.pathname === location.pathname ||
          !pages[location.pathname] ||
          !pages[target.pathname]
        )
          return;

        handoff?.finish();
        if (!document.startViewTransition) {
          if (navMotion) pendingMenuEntrance = target.pathname;
          else pendingPageEntrance = target.pathname;
          return;
        }
        event.preventDefault();
        const root = document.documentElement;
        const service =
          target.pathname === "/services" ? target.hash.slice(1) : "";
        const oldTitle = service
          ? document.getElementById("service-link-" + service)
          : null;
        oldTitle?.classList.add("moving-service-title");
        root.dataset.routeMotion = pages[target.pathname];
        if (navMotion) root.dataset.navMotion = pages[target.pathname];
        let resolve!: () => void;
        const committed = new Promise<void>((done) => {
          resolve = done;
        });
        let timer: number;
        const current: Handoff = {
          pathname: target.pathname,
          service,
          commit: resolve,
          finish: () => {
            window.clearTimeout(timer);
            resolve();
            if (current !== handoff) return;
            oldTitle?.classList.remove("moving-service-title");
            document
              .querySelector(".moving-service-title")
              ?.classList.remove("moving-service-title");
            delete root.dataset.routeMotion;
            delete root.dataset.navMotion;
            handoff = undefined;
          },
        };
        handoff = current;
        const transition = document.startViewTransition(async () => {
          if (current !== handoff) return;
          router[props.replace ? "replace" : "push"](
            target.pathname + target.search + target.hash,
            { scroll: props.scroll },
          );
          // Let a slow network navigation complete normally without freezing the old page.
          timer = window.setTimeout(() => {
            if (navMotion) pendingMenuEntrance = target.pathname;
            else pendingPageEntrance = target.pathname;
            transition.skipTransition();
            resolve();
          }, 650);
          await committed;
          window.clearTimeout(timer);
        });
        transition.finished.then(current.finish, current.finish);
      }}
    />
  );
}

export function RouteMotion() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    if (pendingMenuEntrance === pathname || pendingPageEntrance === pathname) {
      const attribute =
        pendingMenuEntrance === pathname ? "navEntry" : "pageEntry";
      pendingMenuEntrance = undefined;
      pendingPageEntrance = undefined;
      const main = document.getElementById("main");
      if (main && !reducedMotion()) {
        main.dataset[attribute] = pages[pathname];
        return () => {
          delete main.dataset[attribute];
        };
      }
    }
    const current = handoff;
    if (!current || current.pathname !== pathname) return;
    const section = current.service
      ? document.getElementById(current.service)
      : null;
    if (section) {
      section.querySelector("h2")?.classList.add("moving-service-title");
      section.scrollIntoView({ block: "start", behavior: "instant" });
    }
    current.commit();
  }, [pathname]);

  useEffect(() => {
    function onHistoryNavigation() {
      if (
        pages[pathname] &&
        pages[location.pathname] &&
        pathname !== location.pathname &&
        !reducedMotion()
      ) {
        pendingMenuEntrance = undefined;
        pendingPageEntrance = location.pathname;
      }
    }
    window.addEventListener("popstate", onHistoryNavigation);
    return () => window.removeEventListener("popstate", onHistoryNavigation);
  }, [pathname]);

  useEffect(() => {
    if (
      !pages[pathname] ||
      reducedMotion() ||
      !("IntersectionObserver" in window)
    )
      return;
    // Media is fully visible without JavaScript and in reduced-motion mode.
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting }, index) => {
          if (!isIntersecting) return;
          observer.unobserve(target);
          if (reducedMotion()) return;
          target.animate(
            [
              { clipPath: "inset(0 0 8% 0 round 6px)", opacity: 0.82 },
              { clipPath: "inset(0 0 0 0 round 0px)", opacity: 1 },
            ],
            {
              duration: 520,
              delay: Math.min(index, 2) * 45,
              easing: "cubic-bezier(.2,.8,.25,1)",
              fill: "backwards",
            },
          );
        });
      },
      { threshold: 0.14 },
    );
    document
      .querySelectorAll(
        ".film-image, .studio-story .portrait-home, .service-detail > img",
      )
      .forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}
