import { useEffect, useState } from "react";
import { updatedText } from "./overviewFormat";
import styles from "./UpdatedAgo.module.css";

interface UpdatedAgoProps {
  /** When the data arrived, in milliseconds since the epoch. */
  readonly at: number;
  readonly refresh: "ok" | "failed";
}

/** A quiet "updated 4 s ago", counting up each second, so stale data never looks live. */
export function UpdatedAgo({ at, refresh }: UpdatedAgoProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const text = updatedText(Math.max(0, now - at));
  return (
    <time className={styles.updated} dateTime={new Date(at).toISOString()}>
      {refresh === "failed" ? `${text}; the last refresh failed` : text}
    </time>
  );
}
