import styles from "./Icon.module.css";

/** The line icons Studio draws, from the Studio v2 boards. */
export type IconName =
  | "overview"
  | "sql"
  | "catalog"
  | "queries"
  | "access"
  | "connect"
  | "plus"
  | "search"
  | "chevron-down"
  | "chevron-right"
  | "sort-up"
  | "sort-down"
  | "table"
  | "folder"
  | "notebook"
  | "refresh"
  | "close"
  | "alert"
  | "empty"
  | "copy";

interface IconProps {
  readonly name: IconName;
  /** "small" is the 15px icon inside buttons; the default is 16px. */
  readonly size?: "small" | "default";
}

/** A decorative line icon in the current text colour. The text beside it names it. */
export function Icon({ name, size = "default" }: IconProps) {
  return (
    <svg
      className={size === "small" ? styles.small : styles.icon}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {shapes(name)}
    </svg>
  );
}

function shapes(name: IconName) {
  switch (name) {
    case "overview":
      return <path d="M3 8.5 L9 3.5 L15 8.5 V15 H11 V11 H7 V15 H3 Z" />;
    case "sql":
      return (
        <>
          <rect x="2.5" y="3" width="13" height="12" rx="2" />
          <path d="M5.5 7 L7.5 9 L5.5 11 M9 11 H12.5" />
        </>
      );
    case "catalog":
      return (
        <>
          <ellipse cx="9" cy="4.5" rx="6" ry="2.2" />
          <path d="M3 4.5 V13.5 C3 14.7 5.7 15.7 9 15.7 C12.3 15.7 15 14.7 15 13.5 V4.5 M3 9 C3 10.2 5.7 11.2 9 11.2 C12.3 11.2 15 10.2 15 9" />
        </>
      );
    case "queries":
      return <path d="M2 9.5 H5 L7 4 L10.5 14.5 L12.5 9.5 H16" />;
    case "access":
      return (
        <>
          <path d="M9 2.5 L15 4.8 V9 C15 12.3 12.4 14.8 9 15.8 C5.6 14.8 3 12.3 3 9 V4.8 Z" />
          <path d="M6.5 9 L8.3 10.8 L11.8 7.2" />
        </>
      );
    case "connect":
      return (
        <path d="M6.5 2.5 V6 M11.5 2.5 V6 M4.5 6 H13.5 V8.5 C13.5 11 11.5 13 9 13 C6.5 13 4.5 11 4.5 8.5 Z M9 13 V15.5" />
      );
    case "plus":
      return <path d="M9 3.5 V14.5 M3.5 9 H14.5" />;
    case "search":
      return (
        <>
          <circle cx="8" cy="8" r="4.8" />
          <path d="M11.6 11.6 L15 15" />
        </>
      );
    case "chevron-down":
      return <path d="M5 7 L9 11 L13 7" />;
    case "chevron-right":
      return <path d="M7 5 L11 9 L7 13" />;
    case "sort-up":
      return <path d="M9 14 V4 M5 8 L9 4 L13 8" />;
    case "sort-down":
      return <path d="M9 4 V14 M5 10 L9 14 L13 10" />;
    case "table":
      return (
        <>
          <rect x="2.5" y="3.5" width="13" height="11" rx="1" />
          <path d="M2.5 7.5 H15.5 M7 7.5 V14.5" />
        </>
      );
    case "folder":
      return <path d="M2.5 5 V14 H15.5 V6.5 H8.5 L7 4.5 H3 Z" />;
    case "notebook":
      return <path d="M4.5 2.5 H13.5 V15.5 H4.5 Z M7 6 H11 M7 9 H11" />;
    case "refresh":
      return <path d="M14.5 9 A5.5 5.5 0 1 1 12.9 5.1 M14.5 3.5 V7 H11" />;
    case "close":
      return <path d="M5 5 L13 13 M13 5 L5 13" />;
    case "alert":
      return (
        <>
          <path d="M9 2.5 L16 15 H2 Z" />
          <path d="M9 7.5 V10.5 M9 12.6 V12.8" />
        </>
      );
    case "copy":
      return (
        <>
          <rect x="6" y="6" width="9.5" height="9.5" rx="1.5" />
          <path d="M3.5 12 V4 C3.5 3.2 4.2 2.5 5 2.5 H12" />
        </>
      );
    case "empty":
      return <path d="M3 6 L9 3 L15 6 V12 L9 15 L3 12 Z M3 6 L9 9 L15 6 M9 9 V15" />;
  }
}
