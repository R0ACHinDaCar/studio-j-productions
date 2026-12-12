type Name =
  | "arrow-right"
  | "photo"
  | "play"
  | "close"
  | "user"
  | "menu"
  | "film"
  | "file"
  | "invoice"
  | "plus"
  | "check"
  | "copy"
  | "chat";
const paths: Record<Name, React.ReactNode> = {
  "arrow-right": <path d="M4 12h15m-6-6 6 6-6 6" />,
  photo: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8" cy="9" r="1" />
      <path d="m4 17 5-5 4 3 3-4 5 6" />
    </>
  ),
  play: <path d="m8 4 12 8-12 8Z" fill="currentColor" stroke="none" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
    </>
  ),
  menu: <path d="M3 8h18M3 16h18" />,
  film: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 5v14m10-14v14M3 10h4m10 0h4M3 14h4m10 0h4" />
    </>
  ),
  file: (
    <path d="M3 8V6a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
  ),
  invoice: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" />
      <path d="M9 8h6m-6 4h6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m4 12 5 5L20 6" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="13" rx="2" />
      <path d="M15 8V3H3v13h5" />
    </>
  ),
  chat: (
    <path d="M21 11c0 4.4-4 8-9 8-1.3 0-2.6-.2-3.8-.7L3 20l1.6-4A7.4 7.4 0 0 1 3 11c0-4.4 4-8 9-8s9 3.6 9 8Z" />
  ),
};
export function Icon({ name, size = 18 }: { name: Name; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
